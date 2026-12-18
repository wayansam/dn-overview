// What this browser last synced: the revision of each key, and a hash of the
// value it had. A key whose value no longer matches its hash has changed here
// since, whichever screen, import or old tab changed it.
//
// Only what the user changed counts. The app also writes by itself: an empty
// task list on the first visit, and the weekly reset on every device. Counting
// those would ask a new device whether to keep its "own" tasks.
import { LS_KEYS } from "../constants/localStorage.constants";
import { BACKUP_KEYS } from "./backup.util";
import { emptyCharacterStore } from "./characterStorage.util";
import { emptyTaskStore } from "./taskStorage.util";
import { emptyTodoStore } from "./todoStorage.util";
import { getLastReset, resetWeek } from "./weeklyReset.util";

const SYNC_STATE_VERSION = 1;

interface SyncedKey {
  revision: number;
  // Null when the key did not exist (deleted).
  hash: string | null;
  // Tasks only: the value itself, to apply later weekly resets to it.
  value?: string | null;
}

export interface SyncState {
  version: number;
  userId: string;
  keys: Record<string, SyncedKey>;
  // ISO time, missing until the first full sync.
  lastSyncedAt?: string;
}

// cyrb53, a small non-cryptographic hash: it only has to notice changes.
export const hashValue = (value: string | null) => {
  if (value === null) return null;
  let h1 = 0xdeadbeef;
  let h2 = 0x41c6ce57;
  for (let i = 0; i < value.length; i++) {
    const code = value.charCodeAt(i);
    h1 = Math.imul(h1 ^ code, 2654435761);
    h2 = Math.imul(h2 ^ code, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507);
  h1 ^= Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507);
  h2 ^= Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  const hash = 4294967296 * (2097151 & h2) + (h1 >>> 0);
  return `${value.length}-${hash.toString(36)}`;
};

// What a key amounts to when it was never saved.
const DEFAULTS: Record<string, string> = {
  [LS_KEYS.characters]: JSON.stringify(emptyCharacterStore()),
  [LS_KEYS.tasks]: JSON.stringify(emptyTaskStore()),
  [LS_KEYS.todos]: JSON.stringify(emptyTodoStore()),
  [LS_KEYS.dark_mode]: "false",
  [LS_KEYS.img_enabled]: "false",
  [LS_KEYS.keep_screen]: "false",
};

// Keys in a fixed order, since loaders may rebuild objects in another one.
const toStableText = (value: unknown) =>
  JSON.stringify(value, (_, item) =>
    typeof item === "object" && item !== null && !Array.isArray(item)
      ? Object.fromEntries(
          Object.entries(item).sort(([a], [b]) => (a < b ? -1 : 1)),
        )
      : item,
  );

// Tasks as they are now: without clears from before the latest reset, and
// without last week's summary, which the app derives from them.
const settleTasks = (raw: string) => {
  try {
    const parsed = JSON.parse(raw);
    // Not a task list: compared as it is, so it never passes for an empty one.
    if (!Array.isArray(parsed?.entries)) return raw;
    const store = { ...emptyTaskStore(), ...parsed };
    resetWeek(store, getLastReset());
    delete store.lastWeek;
    return toStableText(store);
  } catch {
    return raw;
  }
};

// Two values with the same hash are the same to the user.
const hashOf = (key: string, value: string | null) => {
  const raw = value ?? DEFAULTS[key] ?? null;
  return hashValue(
    key === LS_KEYS.tasks && raw !== null ? settleTasks(raw) : raw,
  );
};

const isSyncedKey = (key: string, synced: unknown): synced is SyncedKey => {
  if (typeof synced !== "object" || synced === null) return false;
  const { revision, hash, value } = synced as Record<string, unknown>;
  const isText = (item: unknown) => item === null || typeof item === "string";
  return (
    Number.isSafeInteger(revision) &&
    (revision as number) > 0 &&
    isText(hash) &&
    (key !== LS_KEYS.tasks || isText(value))
  );
};

// Never throws. Starts empty for bad data and for another account, so every
// difference with the cloud is then treated as a first sync.
export const loadSyncState = (userId: string): SyncState => {
  const empty = { version: SYNC_STATE_VERSION, userId, keys: {} };
  try {
    const parsed = JSON.parse(localStorage.getItem(LS_KEYS.sync_state) ?? "");
    if (
      parsed?.version !== SYNC_STATE_VERSION ||
      parsed.userId !== userId ||
      typeof parsed.keys !== "object"
    ) {
      return empty;
    }
    return {
      ...empty,
      keys: Object.fromEntries(
        Object.entries(parsed.keys ?? {}).filter(
          (pair): pair is [string, SyncedKey] =>
            BACKUP_KEYS.includes(pair[0]) && isSyncedKey(pair[0], pair[1]),
        ),
      ),
      lastSyncedAt:
        typeof parsed.lastSyncedAt === "string" &&
        !Number.isNaN(Date.parse(parsed.lastSyncedAt))
          ? parsed.lastSyncedAt
          : undefined,
    };
  } catch {
    return empty;
  }
};

export const saveSyncState = (state: SyncState) =>
  localStorage.setItem(LS_KEYS.sync_state, JSON.stringify(state));

// Notes (in `state`, not saved yet) that the cloud has this value.
export const markSynced = (
  state: SyncState,
  key: string,
  value: string | null,
  revision: number,
) => {
  state.keys[key] = {
    revision,
    hash: hashOf(key, value),
    ...(key === LS_KEYS.tasks && { value }),
  };
};

// Keys the user changed in this browser since they were last synced.
export const getChangedKeys = (state: SyncState) =>
  BACKUP_KEYS.filter((key) => {
    const synced = state.keys[key];
    const before =
      synced && key !== LS_KEYS.tasks
        ? synced.hash
        : hashOf(key, synced?.value ?? null);
    return hashOf(key, localStorage.getItem(key)) !== before;
  });
