// Cloud sync for the whole app: who is signed in, and syncing by itself after
// changes, on start and when the tab is opened again. Setting's SyncPanel shows
// it and offers "Sync now".
import { DownloadOutlined } from "@ant-design/icons";
import {
  Button,
  Modal,
  Space,
  Typography,
  message,
  notification,
} from "antd";
import {
  ReactNode,
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useStore } from "react-redux";
import { useAppDispatch, useAppSelector } from "../hooks";
import type { RootState } from "../store";
import { BACKUP_KEYS, downloadBackup } from "../utils/backup.util";
import { LOCAL_CHANGE } from "../utils/storageEvents.util";
import { applyStoredKeys } from "../utils/storedState.util";
import { ConflictChoice, describeKeys, syncNow } from "../utils/sync.util";
import {
  SyncError,
  SyncErrorCode,
  SyncUser,
  syncClient,
} from "../utils/syncClient.util";
import { getChangedKeys, loadSyncState } from "../utils/syncState.util";
import { trackEvent } from "../utils/trackEvent.util";
const { Text, Paragraph } = Typography;

// What started a sync. Later ones include what earlier ones do.
type Trigger = "change" | "focus" | "start" | "manual";
const RANK: Record<Trigger, number> = { change: 0, focus: 1, start: 2, manual: 3 };

// Requests are the main cost on the free plan. Tests shorten these.
export const SYNC_TIMING = {
  // Waits for the user to stop changing things before uploading.
  uploadDelayMs: 3000,
  // At most one download check this often when the tab is opened again. A
  // check that finds nothing is small and doesn't count toward the limit.
  focusGapMs: 30 * 1000,
  // "Syncing…" only shows for syncs that take longer than this.
  progressDelayMs: 300,
};

// Only one tab syncs at a time; the next one then finds nothing left to do.
const withLock = <T,>(task: () => Promise<T>): Promise<T> =>
  navigator.locks
    ? (navigator.locks.request("dn-overview-sync", task) as Promise<T>)
    : task();

const toErrorCode = (error: unknown): SyncErrorCode =>
  error instanceof SyncError ? error.code : "unavailable";

interface CloudSyncValue {
  isConfigured: boolean;
  isLoading: boolean;
  isBusy: boolean;
  user: SyncUser | null;
  error?: SyncErrorCode;
  // Too large to upload.
  refused: string[];
  // Changed here and on another device, waiting for the user to choose.
  pending: string[];
  // Changes whenever a sync ends, for screens showing what is not synced.
  revision: number;
  syncNow: () => void;
  signInWithTestEmail: (email: string) => Promise<void>;
  signOut: () => Promise<void>;
  // Shows an error from the panel's own actions (signing in).
  fail: (reason: unknown) => void;
  clearError: () => void;
}

const noop = async () => {};
const CloudSyncContext = createContext<CloudSyncValue>({
  isConfigured: false,
  isLoading: false,
  isBusy: false,
  user: null,
  refused: [],
  pending: [],
  revision: 0,
  syncNow: noop,
  signInWithTestEmail: noop,
  signOut: noop,
  fail: noop,
  clearError: noop,
});

export const useCloudSync = () => useContext(CloudSyncContext);

interface Conflict {
  keys: string[];
  answer: (choice: ConflictChoice) => void;
}

const CONFLICT_NOTICE = "sync-conflict";
const PROGRESS = "sync-progress";

export const CloudSyncProvider = ({ children }: { children: ReactNode }) => {
  const isConfigured = syncClient.isConfigured();
  const dispatch = useAppDispatch();
  const store = useStore<RootState>();
  const [notice, noticeHolder] = notification.useNotification();
  const [toast, toastHolder] = message.useMessage();
  const [isLoading, setIsLoading] = useState(
    () => isConfigured && syncClient.mayBeSignedIn(),
  );
  const [user, setUser] = useState<SyncUser | null>(null);
  const [isBusy, setIsBusy] = useState(false);
  const [error, setError] = useState<SyncErrorCode>();
  const [refused, setRefused] = useState<string[]>([]);
  const [pending, setPending] = useState<string[]>([]);
  const [conflict, setConflict] = useState<Conflict>();
  const [revision, setRevision] = useState(0);
  const hasUnsavedChanges = useAppSelector(
    (state) => state.UIState.hasUnsavedChanges,
  );

  // Read by the sync itself, which outlives renders.
  const userRef = useRef(user);
  userRef.current = user;
  const isRunning = useRef(false);
  const queued = useRef<Trigger>();
  // Blocked or over the limit: only "Sync now" tries again.
  const isStopped = useRef(false);
  const lastPullAt = useRef(0);
  // A download waited for the user to finish editing.
  const isHeldBack = useRef(false);
  const leftAlone = useRef<string[]>([]);
  leftAlone.current = [...pending, ...refused];
  const hasStarted = useRef(false);

  const fail = useCallback((reason: unknown) => {
    const code = toErrorCode(reason);
    setError(code);
    if (code === "signed_out") setUser(null);
    trackEvent("sync_error", { code });
  }, []);

  const askUser = useCallback(
    (keys: string[]) =>
      new Promise<ConflictChoice>((resolve) =>
        setConflict({
          keys,
          answer: (choice) => {
            trackEvent("sync_conflict", { choice });
            setConflict(undefined);
            resolve(choice);
          },
        }),
      ),
    [],
  );

  const run = useRef<(trigger: Trigger) => Promise<void>>(async () => {});
  run.current = async (trigger: Trigger) => {
    const current = userRef.current;
    if (!current) return;
    const isManual = trigger === "manual";
    if (isStopped.current && !isManual) return;
    if (isRunning.current) {
      if (!queued.current || RANK[trigger] > RANK[queued.current]) {
        queued.current = trigger;
      }
      return;
    }
    isRunning.current = true;
    setIsBusy(true);
    if (isManual) {
      isStopped.current = false;
      setError(undefined);
    }
    const isFirst = !loadSyncState(current.id).lastSyncedAt;
    const pull = trigger !== "change";
    // Shown at the top without blocking anything; quick checks don't flash it.
    const progress = setTimeout(
      () =>
        toast.open({
          key: PROGRESS,
          type: "loading",
          content: "Syncing with the cloud…",
          duration: 0,
        }),
      SYNC_TIMING.progressDelayMs,
    );
    try {
      const result = await withLock(() =>
        syncNow({
          userId: current.id,
          pull,
          canApply: () => !store.getState().UIState.hasUnsavedChanges,
          // Only "Sync now" interrupts; otherwise the notice asks.
          askConflict: isManual ? askUser : async () => "later",
        }),
      );
      if (pull) lastPullAt.current = Date.now();
      isHeldBack.current = result.cancelled;
      setError(undefined);
      setRefused(result.refused);
      setPending(result.skipped);
      applyStoredKeys(dispatch, result.downloaded);
      clearTimeout(progress);
      if (result.downloaded.length) {
        toast.open({
          key: PROGRESS,
          type: "success",
          content: `Updated from the cloud: ${describeKeys(result.downloaded)}`,
          duration: 3,
        });
      } else if (result.uploaded.length) {
        toast.open({
          key: PROGRESS,
          type: "success",
          content: "Saved to the cloud",
          duration: 2,
        });
      } else {
        toast.destroy(PROGRESS);
      }

      const toKb = (size: number) => Math.ceil(size / 1024);
      if (result.uploaded.length) {
        trackEvent("sync_upload", {
          trigger: isManual ? "manual" : "auto",
          size_kb: toKb(result.uploadedSize),
        });
      }
      if (result.downloaded.length) {
        trackEvent("sync_download", {
          reason: isFirst ? "first_device" : trigger,
          size_kb: toKb(result.downloadedSize),
        });
      }
    } catch (reason) {
      clearTimeout(progress);
      toast.destroy(PROGRESS);
      const code = toErrorCode(reason);
      if (code === "blocked" || code === "limit") isStopped.current = true;
      // Offline or a server hiccup: the next change or visit tries again.
      if (isManual || (code !== "offline" && code !== "unavailable")) {
        fail(reason);
      }
    } finally {
      isRunning.current = false;
      setIsBusy(false);
      setRevision((value) => value + 1);
      const next = queued.current;
      queued.current = undefined;
      if (next) void run.current(next);
    }
  };

  // Finds the signed-in user, then syncs.
  const connect = useCallback(
    async (isNewSignIn: boolean) => {
      setIsLoading(true);
      try {
        const found = await syncClient.getUser();
        setUser(found);
        userRef.current = found;
        if (!found) return;
        if (isNewSignIn) trackEvent("login", { method: found.provider });
        void run.current("start");
      } catch (reason) {
        fail(reason);
      } finally {
        setIsLoading(false);
      }
    },
    [fail],
  );

  // StrictMode mounts twice: look for the user once.
  useEffect(() => {
    if (!hasStarted.current && isConfigured && syncClient.mayBeSignedIn()) {
      hasStarted.current = true;
      void connect(syncClient.isSignInReturn());
    }
  }, [connect, isConfigured]);

  // Uploads a few seconds after the last change, in one request.
  useEffect(() => {
    if (!user) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const check = () => {
      const changed = getChangedKeys(loadSyncState(user.id)).filter(
        (key) => !leftAlone.current.includes(key),
      );
      if (changed.length) void run.current("change");
    };
    const schedule = () => {
      clearTimeout(timer);
      timer = setTimeout(() => {
        timer = undefined;
        check();
      }, SYNC_TIMING.uploadDelayMs);
    };
    // Leaving the tab (or closing it): don't wait.
    const onHide = () => {
      if (document.visibilityState !== "hidden" || !timer) return;
      clearTimeout(timer);
      timer = undefined;
      check();
    };
    const unsubscribe = store.subscribe(schedule);
    window.addEventListener(LOCAL_CHANGE, schedule);
    document.addEventListener("visibilitychange", onHide);
    return () => {
      clearTimeout(timer);
      unsubscribe();
      window.removeEventListener(LOCAL_CHANGE, schedule);
      document.removeEventListener("visibilitychange", onHide);
    };
  }, [user, store]);

  // Looks for changes from other devices when the tab is opened again, and
  // when the connection is back.
  useEffect(() => {
    if (!user) return;
    const onVisible = () => {
      if (
        document.visibilityState === "visible" &&
        Date.now() - lastPullAt.current >= SYNC_TIMING.focusGapMs
      ) {
        void run.current("focus");
      }
    };
    const onOnline = () => void run.current("focus");
    window.addEventListener("focus", onVisible);
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("online", onOnline);
    return () => {
      window.removeEventListener("focus", onVisible);
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("online", onOnline);
    };
  }, [user]);

  // A download that waited for the user to finish editing.
  useEffect(() => {
    if (!hasUnsavedChanges && isHeldBack.current) void run.current("focus");
  }, [hasUnsavedChanges]);

  // Another tab saved: show it here too, so this tab never saves its older
  // copy over it.
  useEffect(() => {
    const onStorage = (event: StorageEvent) => {
      if (event.storageArea !== localStorage) return;
      const keys =
        event.key === null
          ? BACKUP_KEYS
          : BACKUP_KEYS.filter((key) => key === event.key);
      applyStoredKeys(dispatch, keys);
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, [dispatch]);

  // Conflicts found by an automatic sync wait for the user.
  const pendingText = pending.join();
  useEffect(() => {
    if (!pendingText || conflict) {
      notice.destroy(CONFLICT_NOTICE);
      return;
    }
    notice.warning({
      key: CONFLICT_NOTICE,
      message: "Cloud Sync needs your choice",
      description: `${describeKeys(
        pendingText.split(","),
      )} changed on this device and on another one.`,
      duration: 0,
      btn: (
        <Button
          type="primary"
          size="small"
          onClick={() => {
            notice.destroy(CONFLICT_NOTICE);
            void run.current("manual");
          }}
        >
          Choose
        </Button>
      ),
    });
  }, [pendingText, conflict, notice]);

  const signInWithTestEmail = useCallback(
    async (email: string) => {
      setError(undefined);
      setIsLoading(true);
      try {
        await syncClient.signInWithTestEmail(email);
        await connect(true);
      } catch (reason) {
        setIsLoading(false);
        fail(reason);
      }
    },
    [connect, fail],
  );

  const signOut = useCallback(async () => {
    setError(undefined);
    setIsBusy(true);
    try {
      await syncClient.signOut();
      setUser(null);
      userRef.current = null;
      setRefused([]);
      setPending([]);
      trackEvent("logout");
    } catch (reason) {
      fail(reason);
    } finally {
      setIsBusy(false);
    }
  }, [fail]);

  const value = useMemo<CloudSyncValue>(
    () => ({
      isConfigured,
      isLoading,
      isBusy,
      user,
      error,
      refused,
      pending,
      revision,
      syncNow: () => void run.current("manual"),
      signInWithTestEmail,
      signOut,
      fail,
      clearError: () => setError(undefined),
    }),
    [
      isConfigured,
      isLoading,
      isBusy,
      user,
      error,
      refused,
      pending,
      revision,
      signInWithTestEmail,
      signOut,
      fail,
    ],
  );

  return (
    <CloudSyncContext.Provider value={value}>
      {noticeHolder}
      {toastHolder}
      {children}
      <Modal
        open={!!conflict}
        title="Which data do you want to keep?"
        maskClosable={false}
        onCancel={() => conflict?.answer("later")}
        footer={
          <Space wrap style={{ justifyContent: "flex-end" }}>
            <Button onClick={() => conflict?.answer("cloud")}>
              Keep cloud
            </Button>
            <Button type="primary" onClick={() => conflict?.answer("device")}>
              Keep this device
            </Button>
          </Space>
        }
      >
        <Paragraph>
          This device and the cloud have different versions of:{" "}
          <Text strong>{describeKeys(conflict?.keys ?? [])}</Text>.
        </Paragraph>
        <Paragraph>
          The version you don't keep is replaced on all your devices. Close
          this to decide later: everything else keeps syncing.
        </Paragraph>
        <Button icon={<DownloadOutlined />} onClick={downloadBackup}>
          Export this device's data first
        </Button>
      </Modal>
    </CloudSyncContext.Provider>
  );
};
