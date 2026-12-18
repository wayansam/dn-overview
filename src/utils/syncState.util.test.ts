import { LS_KEYS } from "../constants/localStorage.constants";
import { BACKUP_KEYS } from "./backup.util";
import { hashValue, loadSyncState, saveSyncState } from "./syncState.util";

beforeEach(() => localStorage.clear());

test("stays out of backups and out of sync", () => {
  expect(BACKUP_KEYS).not.toContain(LS_KEYS.sync_state);
});

test("hashes tell values apart, and a deleted key from an empty one", () => {
  expect(hashValue(null)).toBeNull();
  expect(hashValue("")).not.toBeNull();
  expect(hashValue('{"a":1}')).toBe(hashValue('{"a":1}'));
  const values = Array.from({ length: 5000 }, (_, i) => `{"level":${i}}`);
  expect(new Set(values.map(hashValue)).size).toBe(values.length);
});

test("is restored for the same account only", () => {
  const state = {
    version: 1,
    userId: "a",
    keys: { [LS_KEYS.todos]: { revision: 2, hash: "x" } },
    lastSyncedAt: "2026-12-18T08:00:00.000Z",
  };
  saveSyncState(state);
  expect(loadSyncState("a")).toEqual(state);
  expect(loadSyncState("b")).toEqual({ version: 1, userId: "b", keys: {} });
});

test.each([
  "{broken",
  "null",
  "5",
  '{"version":2,"userId":"a","keys":{}}',
  '{"version":1,"userId":"a","keys":null}',
  `{"version":1,"userId":"a","lastSyncedAt":"never","keys":{"UNKNOWN":{"revision":1,"hash":"x"},
    "TASKS_DN":{"revision":1,"hash":"x"},"CHARACTERS_DN":{"revision":0,"hash":"x"},"TODOS_DN":{"revision":1},"DARK_MODE_DN":null}}`,
])("drops bad data: %s", (raw) => {
  localStorage.setItem(LS_KEYS.sync_state, raw);
  const state = loadSyncState("a");
  expect(state.keys).toEqual({});
  expect(state.lastSyncedAt).toBeUndefined();
});
