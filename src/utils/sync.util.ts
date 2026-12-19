// Two-way sync between this browser's localStorage and the cloud.
import { LS_KEYS } from "../constants/localStorage.constants";
import { BACKUP_KEYS } from "./backup.util";
import { CloudChange, SyncError, syncClient } from "./syncClient.util";
import {
  getChangedKeys,
  loadSyncState,
  markSynced,
  saveSyncState,
} from "./syncState.util";

// "later" leaves those keys as they are on both sides and syncs the rest.
export type ConflictChoice = "device" | "cloud" | "later";

export interface SyncResult {
  // Downloads were held back because canApply said no.
  cancelled: boolean;
  // Keys replaced in this browser's localStorage, for the app to read again.
  downloaded: string[];
  uploaded: string[];
  // Changed here but refused by the cloud, e.g. too large.
  refused: string[];
  // Changed on both sides and left for later.
  skipped: string[];
  downloadedSize: number;
  uploadedSize: number;
}

interface SyncOptions {
  userId: string;
  // The same data changed here and in the cloud: which one to keep.
  askConflict: (keys: string[]) => Promise<ConflictChoice>;
  // False when downloads must wait, e.g. while the user is editing.
  canApply?: () => boolean;
  // False to start with the upload, which saves a request when nothing
  // changed elsewhere. A rejected upload then pulls anyway.
  pull?: boolean;
}

// Another device can save between our pull and push: then start over.
const MAX_ROUNDS = 3;

const LABELS: Record<string, string> = {
  [LS_KEYS.characters]: "Characters & IDs",
  [LS_KEYS.tasks]: "Tasks",
  [LS_KEYS.todos]: "Todos",
};

// ["TASKS_DN", "DARK_MODE_DN"] -> "Tasks, Settings"
export const describeKeys = (keys: string[]) =>
  Array.from(new Set(keys.map((key) => LABELS[key] ?? "Settings"))).join(", ");

// Every synced value is JSON. Anything else would break the screen reading it.
const isUsable = ({ key, value, revision }: CloudChange) => {
  if (!BACKUP_KEYS.includes(key) || !Number.isSafeInteger(revision)) {
    return false;
  }
  if (value === null) return true;
  try {
    JSON.parse(value);
    return typeof value === "string";
  } catch {
    return false;
  }
};

export const syncNow = async ({
  userId,
  askConflict,
  canApply = () => true,
  pull = true,
}: SyncOptions): Promise<SyncResult> => {
  const result: SyncResult = {
    cancelled: false,
    downloaded: [],
    uploaded: [],
    refused: [],
    skipped: [],
    downloadedSize: 0,
    uploadedSize: 0,
  };

  for (let round = 0; round < MAX_ROUNDS; round++) {
    const state = loadSyncState(userId);
    const incoming =
      round === 0 && !pull
        ? []
        : (
            await syncClient.pull(
              Object.fromEntries(
                Object.entries(state.keys).map(([key, { revision }]) => [
                  key,
                  revision,
                ]),
              ),
            )
          ).filter(isUsable);

    // 1. Sort what the cloud sent. Nothing in this browser is replaced yet.
    const seen: Record<string, string | null> = {};
    const toApply: CloudChange[] = [];
    const conflicts: CloudChange[] = [];
    const changedHere = getChangedKeys(state);
    incoming.forEach((change) => {
      const { key, value, revision } = change;
      seen[key] = localStorage.getItem(key);
      if (seen[key] === value) {
        markSynced(state, key, value, revision);
      } else if (changedHere.includes(key)) {
        conflicts.push(change);
      } else {
        toApply.push(change);
      }
    });

    result.skipped = [];
    if (conflicts.length) {
      const keys = conflicts.map(({ key }) => key);
      const choice = await askConflict(keys);
      if (choice === "cloud") {
        toApply.push(...conflicts);
      } else if (choice === "device") {
        // Now based on the cloud's revision, so the push below replaces it.
        conflicts.forEach(({ key, value, revision }) =>
          markSynced(state, key, value, revision),
        );
      } else {
        result.skipped = keys;
      }
    }

    // 2. Upload what changed here.
    const replaced = toApply.map(({ key }) => key);
    const outgoing = getChangedKeys(state)
      .filter((key) => !replaced.includes(key) && !result.skipped.includes(key))
      .map((key) => ({
        key,
        value: localStorage.getItem(key),
        base_revision: state.keys[key]?.revision ?? 0,
      }));
    const answers = outgoing.length ? await syncClient.push(outgoing) : [];
    let retry = false;
    answers.forEach(({ key, status, revision }) => {
      const sent = outgoing.find((item) => item.key === key);
      if (!sent) return;
      if (status === "ok" && revision) {
        markSynced(state, key, sent.value, revision);
        result.uploaded.push(key);
        result.uploadedSize += sent.value?.length ?? 0;
      } else if (status === "conflict") {
        retry = true;
        // The cloud has no such row any more: upload it as new.
        if (revision === 0) delete state.keys[key];
      } else {
        result.refused.push(key);
      }
    });

    // 3. Replace this browser's copy last and in one go, so the app can read
    // it again before anything still in memory is saved over it.
    if (toApply.length && !canApply()) {
      saveSyncState(state);
      return { ...result, cancelled: true };
    }
    try {
      toApply.forEach(({ key, value, revision }) => {
        // Edited while we waited: leave it for the next sync to sort out.
        if (localStorage.getItem(key) !== seen[key]) return;
        if (value === null) localStorage.removeItem(key);
        else localStorage.setItem(key, value);
        markSynced(state, key, value, revision);
        result.downloaded.push(key);
        result.downloadedSize += value?.length ?? 0;
      });
      if (!retry) state.lastSyncedAt = new Date().toISOString();
      saveSyncState(state);
    } catch {
      // Keys already replaced are known as such once there is room again.
      throw new SyncError("storage_full");
    }

    // After a download, let the app read it first: the next sync handles the
    // rest.
    if (!retry || result.downloaded.length) return result;
    result.refused = [];
  }
  throw new SyncError("unavailable");
};
