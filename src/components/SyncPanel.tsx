import {
  CloudSyncOutlined,
  DiscordOutlined,
  DownloadOutlined,
  GoogleOutlined,
  LogoutOutlined,
} from "@ant-design/icons";
import { Alert, Button, Input, Modal, Space, Spin, Typography } from "antd";
import { useCallback, useEffect, useRef, useState } from "react";
import { useAppSelector } from "../hooks";
import { downloadBackup, page } from "../utils/backup.util";
import { ConflictChoice, describeKeys, syncNow } from "../utils/sync.util";
import {
  SyncError,
  SyncErrorCode,
  SyncProvider,
  SyncUser,
  syncClient,
} from "../utils/syncClient.util";
import { getChangedKeys, loadSyncState } from "../utils/syncState.util";
import { trackEvent } from "../utils/trackEvent.util";
const { Text, Paragraph } = Typography;

const ERROR_TEXT: Record<SyncErrorCode, string> = {
  offline: "Can't reach the sync server. Check your connection and try again.",
  signed_out: "Your sign-in has expired. Sign in again to sync.",
  blocked: "Sync is turned off for this account.",
  limit: "You've reached the sync limit for now. Try again later.",
  sign_in_failed: "Sign-in was cancelled or didn't work. Try again.",
  storage_full:
    "This browser's storage is full, so not everything was saved. Delete what you no longer need and sync again.",
  unavailable: "Sync is unavailable right now. Try again later.",
};

const toErrorCode = (error: unknown): SyncErrorCode =>
  error instanceof SyncError ? error.code : "unavailable";

interface Conflict {
  keys: string[];
  answer: (choice: ConflictChoice) => void;
}

const SyncPanel = () => {
  const [isLoading, setIsLoading] = useState(syncClient.mayBeSignedIn);
  const [user, setUser] = useState<SyncUser | null>(null);
  const [isBusy, setIsBusy] = useState(false);
  // The provider being opened, until the browser leaves the page.
  const [leavingFor, setLeavingFor] = useState<SyncProvider>();
  const [error, setError] = useState<SyncErrorCode>();
  const [refused, setRefused] = useState<string[]>([]);
  const [isSignInOpen, setIsSignInOpen] = useState(false);
  const [testEmail, setTestEmail] = useState("test@example.com");
  const [conflict, setConflict] = useState<Conflict>();
  const isMounted = useRef(false);
  const hasStarted = useRef(false);

  // Settings changed on this same screen show up under "Not synced yet".
  useAppSelector((state) => state.UIState);

  const fail = useCallback((reason: unknown) => {
    const code = toErrorCode(reason);
    setError(code);
    if (code === "signed_out") setUser(null);
    trackEvent("sync_error", { code });
  }, []);

  const sync = useCallback(
    async (userId: string, reason: "manual" | "first_device") => {
      setIsBusy(true);
      setError(undefined);
      setRefused([]);
      try {
        const result = await syncNow({
          userId,
          canApply: () => isMounted.current,
          askConflict: (keys) =>
            new Promise((resolve) =>
              setConflict({
                keys,
                answer: (choice) => {
                  trackEvent("sync_conflict", { choice });
                  setConflict(undefined);
                  resolve(choice);
                },
              }),
            ),
        });
        const toKb = (size: number) => Math.ceil(size / 1024);
        if (result.uploaded.length) {
          trackEvent("sync_upload", {
            trigger: "manual",
            size_kb: toKb(result.uploadedSize),
          });
        }
        setRefused(result.refused);
        if (result.downloaded.length) {
          trackEvent("sync_download", {
            reason,
            size_kb: toKb(result.downloadedSize),
          });
          // Every screen then reads the new data through its loader.
          page.reload();
        }
      } catch (reason) {
        fail(reason);
      } finally {
        setIsBusy(false);
      }
    },
    [fail],
  );

  // Finds the signed-in user. The first sync on a device starts by itself.
  const connect = useCallback(
    async (isNewSignIn: boolean) => {
      setIsLoading(true);
      try {
        const found = await syncClient.getUser();
        setUser(found);
        if (!found) return;
        if (isNewSignIn) trackEvent("login", { method: found.provider });
        if (!loadSyncState(found.id).lastSyncedAt) {
          void sync(found.id, "first_device");
        }
      } catch (reason) {
        fail(reason);
      } finally {
        setIsLoading(false);
      }
    },
    [fail, sync],
  );

  useEffect(() => {
    isMounted.current = true;
    // StrictMode mounts twice: look for the user once.
    if (!hasStarted.current && syncClient.mayBeSignedIn()) {
      hasStarted.current = true;
      void connect(syncClient.isSignInReturn());
    }
    return () => {
      isMounted.current = false;
    };
  }, [connect]);

  // Going back from the provider's page can restore this one as it was left.
  useEffect(() => {
    const onShow = () => setLeavingFor(undefined);
    window.addEventListener("pageshow", onShow);
    return () => window.removeEventListener("pageshow", onShow);
  }, []);

  const signIn = async (provider: SyncProvider) => {
    setError(undefined);
    setLeavingFor(provider);
    try {
      await syncClient.signIn(provider);
    } catch (reason) {
      setLeavingFor(undefined);
      setIsSignInOpen(false);
      fail(reason);
    }
  };

  const signInWithTestEmail = async () => {
    setError(undefined);
    setIsSignInOpen(false);
    setIsLoading(true);
    try {
      await syncClient.signInWithTestEmail(testEmail.trim());
      await connect(true);
    } catch (reason) {
      setIsLoading(false);
      fail(reason);
    }
  };

  const signOut = async () => {
    setError(undefined);
    setIsBusy(true);
    try {
      await syncClient.signOut();
      setUser(null);
      setRefused([]);
      trackEvent("logout");
    } catch (reason) {
      fail(reason);
    } finally {
      setIsBusy(false);
    }
  };

  const renderSignedIn = ({ id, name }: SyncUser) => {
    const state = loadSyncState(id);
    const changed = getChangedKeys(state);
    return (
      <>
        <Text style={{ display: "block" }}>
          Signed in as <Text strong>{name}</Text>
        </Text>
        <Text type="secondary" style={{ display: "block", marginBottom: 8 }}>
          {state.lastSyncedAt
            ? `Last synced on this device: ${new Date(
                state.lastSyncedAt,
              ).toLocaleString("en-GB", {
                dateStyle: "medium",
                timeStyle: "short",
              })}`
            : "Not synced on this device yet"}
          {changed.length > 0 && ` · Not synced yet: ${describeKeys(changed)}`}
        </Text>
        <Space wrap>
          <Button
            type="primary"
            icon={<CloudSyncOutlined />}
            loading={isBusy}
            onClick={() => sync(id, "manual")}
          >
            Sync now
          </Button>
          <Button
            icon={<LogoutOutlined />}
            disabled={isBusy}
            onClick={signOut}
          >
            Sign out
          </Button>
        </Space>
      </>
    );
  };

  return (
    <div style={{ maxWidth: 600 }}>
      {isLoading ? (
        <Space role="status">
          <Spin size="small" />
          <Text>Signing in…</Text>
        </Space>
      ) : user ? (
        renderSignedIn(user)
      ) : (
        <>
          <Text type="secondary" style={{ display: "block", marginBottom: 8 }}>
            Sign in to use the same characters, tasks, todos and settings on
            all your devices. Optional: everything works without it.
          </Text>
          <Button
            type="primary"
            icon={<CloudSyncOutlined />}
            onClick={() => setIsSignInOpen(true)}
          >
            Sign in to sync
          </Button>
        </>
      )}

      {error && (
        <Alert
          type="error"
          showIcon
          style={{ marginTop: 8 }}
          message={ERROR_TEXT[error]}
          description="Your data is safe in this browser."
        />
      )}
      {refused.length > 0 && (
        <Alert
          type="warning"
          showIcon
          style={{ marginTop: 8 }}
          message={`Could not upload: ${describeKeys(refused)}`}
          description="It may be too large to sync. It's still saved in this browser."
        />
      )}

      <Modal
        open={isSignInOpen}
        title="Sign in to sync your data across devices"
        footer={null}
        onCancel={() => setIsSignInOpen(false)}
      >
        <Alert
          type="warning"
          showIcon
          message="We never ask for your Dragon Nest login"
          description="Never enter your game password here, or on any site claiming to be DN Overview."
        />
        <Paragraph type="secondary" style={{ marginTop: 12 }}>
          Tip: any Discord or Google account works. Using a different one from
          your game account keeps them separate.
        </Paragraph>
        <Space wrap>
          <Button
            icon={<DiscordOutlined />}
            loading={leavingFor === "discord"}
            disabled={!!leavingFor}
            onClick={() => signIn("discord")}
          >
            Continue with Discord
          </Button>
          <Button
            icon={<GoogleOutlined />}
            loading={leavingFor === "google"}
            disabled={!!leavingFor}
            onClick={() => signIn("google")}
          >
            Continue with Google
          </Button>
        </Space>
        {/* Removed from the production build. */}
        {import.meta.env.DEV && (
          <div style={{ marginTop: 16 }}>
            <Text type="secondary">Local testing only:</Text>
            <Space.Compact style={{ width: "100%" }}>
              <Input
                aria-label="Test email"
                value={testEmail}
                onChange={(e) => setTestEmail(e.target.value)}
              />
              <Button onClick={signInWithTestEmail}>Use test account</Button>
            </Space.Compact>
          </div>
        )}
      </Modal>

      <Modal
        open={!!conflict}
        title="Which data do you want to keep?"
        maskClosable={false}
        onCancel={() => conflict?.answer("cancel")}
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
          this to decide later.
        </Paragraph>
        <Button icon={<DownloadOutlined />} onClick={downloadBackup}>
          Export this device's data first
        </Button>
      </Modal>
    </div>
  );
};

export default SyncPanel;
