import { LS_KEYS } from "../constants/localStorage.constants";
import { createBackup, restoreBackup } from "./backup.util";
import { ConflictChoice, describeKeys, syncNow } from "./sync.util";
import { LocalChange, syncClient } from "./syncClient.util";
import { emptyCharacterStore } from "./characterStorage.util";
import { getChangedKeys, loadSyncState } from "./syncState.util";
import { emptyTaskStore, loadTaskStore, saveTaskStore } from "./taskStorage.util";

const { tasks, todos, characters, dark_mode: dark } = LS_KEYS;
const USER = "user-1";

// Behaves like sync_pull / sync_push in supabase/migrations.
let cloud: Record<string, { value: string | null; revision: number }>;
const cloudPush = async (changes: LocalChange[]) =>
  changes.map(({ key, value, base_revision }) => {
    const row = cloud[key];
    if ((row?.revision ?? 0) === base_revision) {
      cloud[key] = { value, revision: base_revision + 1 };
      return { key, status: "ok" as const, revision: base_revision + 1 };
    }
    return {
      key,
      status: row?.value === value ? ("ok" as const) : ("conflict" as const),
      revision: row?.revision ?? 0,
    };
  });

const askConflict = vi.fn<(keys: string[]) => Promise<ConflictChoice>>();
const sync = (userId = USER) => syncNow({ userId, askConflict });

// Runs `action` as another device: its own localStorage, the same cloud.
const onOtherDevice = async (action: () => void | Promise<unknown>) => {
  const mine = { ...localStorage };
  localStorage.clear();
  Object.entries(other).forEach(([k, v]) => localStorage.setItem(k, v));
  await action();
  other = { ...localStorage };
  localStorage.clear();
  Object.entries(mine).forEach(([k, v]) => localStorage.setItem(k, v));
};
let other: Record<string, string>;

beforeEach(() => {
  localStorage.clear();
  cloud = {};
  other = {};
  askConflict.mockReset().mockRejectedValue(new Error("unexpected conflict"));
  vi.spyOn(syncClient, "pull").mockImplementation(async (known) =>
    Object.entries(cloud)
      .filter(([key, { revision }]) => known[key] !== revision)
      .map(([key, row]) => ({ key, ...row })),
  );
  vi.spyOn(syncClient, "push").mockImplementation(cloudPush);
});

afterEach(() => {
  vi.restoreAllMocks();
});

test("the first device uploads everything except its own keys", async () => {
  localStorage.setItem(tasks, '"t"');
  localStorage.setItem(LS_KEYS.last_screen, '"x"');
  const result = await sync();
  expect(result).toMatchObject({ uploaded: [tasks], downloaded: [] });
  expect(Object.keys(cloud)).toEqual([tasks]);
  expect(getChangedKeys(loadSyncState(USER))).toEqual([]);
  expect(loadSyncState(USER).lastSyncedAt).toBeDefined();
});

test("a new device downloads everything, then both take turns", async () => {
  localStorage.setItem(tasks, "1");
  localStorage.setItem(todos, "1");
  await sync();
  await onOtherDevice(async () => {
    expect((await sync()).downloaded).toEqual([tasks, todos]);
    expect(localStorage.getItem(tasks)).toBe("1");
    localStorage.setItem(tasks, "2");
    await sync();
  });
  // Different keys changed on each side: both survive without asking.
  localStorage.setItem(todos, "2");
  expect(await sync()).toMatchObject({
    downloaded: [tasks],
    uploaded: [todos],
  });
  expect(localStorage.getItem(tasks)).toBe("2");
  expect(cloud[todos].value).toBe("2");
});

test("does not push when nothing changed", async () => {
  localStorage.setItem(tasks, "1");
  await sync();
  await sync();
  expect(syncClient.push).toHaveBeenCalledTimes(1);
  expect(syncClient.pull).toHaveBeenLastCalledWith({ [tasks]: 1 });
});

test("uploading without a pull is one request", async () => {
  localStorage.setItem(tasks, "1");
  await sync();
  vi.mocked(syncClient.pull).mockClear();
  localStorage.setItem(tasks, "2");
  const result = await syncNow({ userId: USER, askConflict, pull: false });
  expect(result.uploaded).toEqual([tasks]);
  expect(syncClient.pull).not.toHaveBeenCalled();
});

test("a deleted key is deleted on the other device too", async () => {
  localStorage.setItem(LS_KEYS.img_data, "{}");
  await sync();
  await onOtherDevice(() => sync());
  localStorage.removeItem(LS_KEYS.img_data);
  await sync();
  await onOtherDevice(async () => {
    expect((await sync()).downloaded).toEqual([LS_KEYS.img_data]);
    expect(localStorage.getItem(LS_KEYS.img_data)).toBeNull();
    expect((await sync()).uploaded).toEqual([]);
  });
});

describe("the same key changed on both sides", () => {
  beforeEach(async () => {
    localStorage.setItem(tasks, "1");
    await sync();
    cloud[tasks] = { value: "99", revision: 2 };
    localStorage.setItem(tasks, "2");
  });

  test("keep this device replaces the cloud", async () => {
    askConflict.mockResolvedValue("device");
    expect(await sync()).toMatchObject({ uploaded: [tasks], downloaded: [] });
    expect(askConflict).toHaveBeenCalledWith([tasks]);
    expect(cloud[tasks]).toEqual({ value: "2", revision: 3 });
  });

  test("keep cloud replaces this device", async () => {
    askConflict.mockResolvedValue("cloud");
    expect(await sync()).toMatchObject({ uploaded: [], downloaded: [tasks] });
    expect(localStorage.getItem(tasks)).toBe("99");
    expect(cloud[tasks].revision).toBe(2);
  });

  test("later changes nothing and asks again next time", async () => {
    askConflict.mockResolvedValue("later");
    expect((await sync()).skipped).toEqual([tasks]);
    expect(localStorage.getItem(tasks)).toBe("2");
    expect(cloud[tasks].value).toBe("99");
    await sync();
    expect(askConflict).toHaveBeenCalledTimes(2);
  });

  test("later still syncs the other keys", async () => {
    askConflict.mockResolvedValue("later");
    localStorage.setItem(todos, "1");
    cloud[dark] = { value: "true", revision: 1 };
    expect(await sync()).toMatchObject({
      uploaded: [todos],
      downloaded: [dark],
      skipped: [tasks],
    });
    expect(syncClient.push).toHaveBeenLastCalledWith([
      { key: todos, value: "1", base_revision: 0 },
    ]);
  });

  test("an upload without a pull finds the conflict too", async () => {
    askConflict.mockResolvedValue("device");
    vi.mocked(syncClient.pull).mockClear();
    expect(
      await syncNow({ userId: USER, askConflict, pull: false }),
    ).toMatchObject({ uploaded: [tasks] });
    expect(askConflict).toHaveBeenCalledWith([tasks]);
    expect(syncClient.pull).toHaveBeenCalledTimes(1);
    expect(cloud[tasks]).toEqual({ value: "2", revision: 3 });
  });

  test("the same change on both sides is not a conflict", async () => {
    localStorage.setItem(tasks, "99");
    expect(await sync()).toMatchObject({ uploaded: [], downloaded: [] });
    expect(getChangedKeys(loadSyncState(USER))).toEqual([]);
  });
});

test("first sign-in asks when the device already has different data", async () => {
  cloud[characters] = { value: "1", revision: 5 };
  localStorage.setItem(characters, "2");
  askConflict.mockResolvedValue("device");
  await sync();
  expect(cloud[characters]).toEqual({ value: "2", revision: 6 });
});

describe("what the app writes by itself is not a change", () => {
  const taskList = (clears: object, extra: object = {}) =>
    JSON.stringify({ ...emptyTaskStore(), characterClears: clears, ...extra });

  beforeEach(() => {
    vi.useFakeTimers({ toFake: ["Date"] });
    // Friday; the weekly reset is Saturday 09:00 server time.
    vi.setSystemTime("2026-12-18T12:00:00+08:00");
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  // Opening the app: loads, resets and saves the tasks.
  const openApp = () => saveTaskStore(loadTaskStore());

  test("a new device takes the cloud's data without asking", async () => {
    cloud = {
      [tasks]: {
        value: taskList({ c1: { nightmare: "2026-12-17T10:00:00+08:00" } }),
        revision: 4,
      },
      [characters]: { value: '{"characters":[{"id":"c1"}]}', revision: 2 },
      [dark]: { value: "true", revision: 1 },
    };
    openApp();
    localStorage.setItem(characters, JSON.stringify(emptyCharacterStore()));
    localStorage.setItem(dark, "false");
    const result = await sync();
    expect(result.downloaded.sort()).toEqual([tasks, characters, dark].sort());
    expect(result.uploaded).toEqual([]);
  });

  test("the weekly reset neither uploads nor conflicts", async () => {
    localStorage.setItem(
      tasks,
      taskList({ c1: { nightmare: "2026-12-17T10:00:00+08:00" } }),
    );
    await sync();

    vi.setSystemTime("2026-12-20T12:00:00+08:00");
    openApp();
    expect(loadTaskStore().characterClears).toEqual({});
    expect((await sync()).uploaded).toEqual([]);

    // Ticked on another device after the reset.
    const ticked = taskList({ c1: { nightmare: "2026-12-20T11:00:00+08:00" } });
    cloud[tasks] = { value: ticked, revision: 2 };
    expect((await sync()).downloaded).toEqual([tasks]);
    expect(localStorage.getItem(tasks)).toBe(ticked);
  });

  test("a task ticked here after the reset is still a change", async () => {
    localStorage.setItem(
      tasks,
      taskList({ c1: { nightmare: "2026-12-17T10:00:00+08:00" } }),
    );
    await sync();
    vi.setSystemTime("2026-12-20T12:00:00+08:00");
    openApp();
    localStorage.setItem(
      tasks,
      taskList({ c1: { nightmare: "2026-12-20T11:00:00+08:00" } }),
    );
    expect((await sync()).uploaded).toEqual([tasks]);
  });
});

test("turning a setting back to its default is a change once synced", async () => {
  localStorage.setItem(dark, "true");
  await sync();
  localStorage.setItem(dark, "false");
  expect((await sync()).uploaded).toEqual([dark]);
});

test("another account starts over instead of reusing revisions", async () => {
  localStorage.setItem(tasks, "1");
  await sync();
  cloud = { [tasks]: { value: "theirs", revision: 1 } };
  cloud[tasks].value = "5";
  askConflict.mockResolvedValue("later");
  await sync("user-2");
  expect(askConflict).toHaveBeenCalledWith([tasks]);
});

test("an imported backup counts as changes, including removed keys", async () => {
  localStorage.setItem(tasks, "1");
  const backup = createBackup();
  localStorage.setItem(tasks, "2");
  localStorage.setItem(dark, "true");
  await sync();
  restoreBackup(backup);
  expect((await sync()).uploaded.sort()).toEqual([dark, tasks].sort());
  expect(cloud[tasks].value).toBe("1");
  expect(cloud[dark].value).toBeNull();
});

test("another device saving in between is sorted out in a second round", async () => {
  localStorage.setItem(tasks, "1");
  await sync();
  localStorage.setItem(tasks, "2");
  vi.mocked(syncClient.push).mockImplementationOnce(async (changes) => {
    cloud[tasks] = { value: "99", revision: 2 };
    return cloudPush(changes);
  });
  askConflict.mockResolvedValue("device");
  expect((await sync()).uploaded).toEqual([tasks]);
  expect(cloud[tasks]).toEqual({ value: "2", revision: 3 });
});

test("uploads again when the cloud lost its copy", async () => {
  localStorage.setItem(tasks, "1");
  await sync();
  cloud = {};
  localStorage.setItem(tasks, "2");
  await sync();
  expect(cloud[tasks]).toEqual({ value: "2", revision: 1 });
});

test("gives up after a few rounds", async () => {
  localStorage.setItem(tasks, "1");
  vi.mocked(syncClient.push).mockImplementation(async ([{ key }]) => [
    { key, status: "conflict", revision: 0 },
  ]);
  await expect(sync()).rejects.toMatchObject({ code: "unavailable" });
  expect(syncClient.push).toHaveBeenCalledTimes(3);
});

test("reports refused keys and keeps them as changed", async () => {
  localStorage.setItem(todos, "1");
  vi.mocked(syncClient.push).mockResolvedValue([
    { key: todos, status: "too_large", revision: null },
    { key: "NOT_SENT", status: "ok", revision: 1 },
  ]);
  expect(await sync()).toMatchObject({ refused: [todos], uploaded: [] });
  expect(getChangedKeys(loadSyncState(USER))).toEqual([todos]);
});

test("ignores unknown keys and broken values from the cloud", async () => {
  cloud = {
    [LS_KEYS.last_screen]: { value: "1", revision: 1 },
    [LS_KEYS.img_data]: { value: "{broken", revision: 1 },
    [tasks]: { value: 5 as unknown as string, revision: 1 },
    [dark]: { value: "true", revision: 1 },
  };
  expect((await sync()).downloaded).toEqual([dark]);
  expect(localStorage.getItem(LS_KEYS.img_data)).toBeNull();
});

test("keeps an edit made while the request was running", async () => {
  localStorage.setItem(todos, "1");
  cloud[tasks] = { value: "1", revision: 1 };
  vi.mocked(syncClient.push).mockImplementationOnce(async (changes) => {
    localStorage.setItem(tasks, "edited");
    localStorage.setItem(todos, "2");
    return cloudPush(changes);
  });
  expect((await sync()).downloaded).toEqual([]);
  expect(localStorage.getItem(tasks)).toBe("edited");
  expect(getChangedKeys(loadSyncState(USER)).sort()).toEqual(
    [tasks, todos].sort(),
  );
});

test("does not replace data while downloads must wait", async () => {
  cloud[tasks] = { value: "1", revision: 1 };
  const result = await syncNow({
    userId: USER,
    askConflict,
    canApply: () => false,
  });
  expect(result).toMatchObject({ cancelled: true, downloaded: [] });
  expect(localStorage.getItem(tasks)).toBeNull();
});

test("says so when this browser has no room for the download", async () => {
  cloud[tasks] = { value: "1", revision: 1 };
  vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
    throw new DOMException("full", "QuotaExceededError");
  });
  await expect(sync()).rejects.toMatchObject({ code: "storage_full" });
});

test("a failed request leaves everything as it was", async () => {
  localStorage.setItem(todos, "1");
  cloud[tasks] = { value: "1", revision: 1 };
  vi.mocked(syncClient.push).mockRejectedValue(new Error("offline"));
  await expect(sync()).rejects.toThrow("offline");
  expect(localStorage.getItem(tasks)).toBeNull();
  expect(getChangedKeys(loadSyncState(USER))).toEqual([todos]);
});

test("names keys once each", () => {
  expect(describeKeys([tasks, dark, LS_KEYS.img_data, characters])).toBe(
    "Tasks, Settings, Characters & IDs",
  );
});
