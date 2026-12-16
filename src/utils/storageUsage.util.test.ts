import { LS_KEYS } from "../constants/localStorage.constants";
import {
  STORAGE_LIMIT,
  formatPercent,
  formatSize,
  getStorageUsage,
} from "./storageUsage.util";

beforeEach(() => localStorage.clear());
afterEach(() => vi.restoreAllMocks());

const sizeOf = (label: string) =>
  getStorageUsage()?.parts.find((part) => part.label === label)?.size;

test("starts empty", () => {
  expect(getStorageUsage()).toMatchObject({ used: 0, percent: 0, level: "ok" });
});

test("counts keys and values, grouped by part", () => {
  localStorage.setItem(LS_KEYS.todos, "12345");
  localStorage.setItem(LS_KEYS.dark_mode, "true");
  localStorage.setItem("ANOTHER_SITE", "x");
  const todos = LS_KEYS.todos.length + 5;
  const other = LS_KEYS.dark_mode.length + 4 + "ANOTHER_SITE".length + 1;
  expect(sizeOf("Todos")).toBe(todos);
  expect(sizeOf("Characters")).toBe(0);
  expect(sizeOf("Settings & other")).toBe(other);
  expect(getStorageUsage()?.used).toBe(todos + other);
});

test.each([
  [0.79, "ok"],
  [0.8, "warning"],
  [0.95, "critical"],
  [1.5, "critical"],
])("at %d of the limit the level is %s", (share, level) => {
  // Faked: jsdom has its own limit.
  vi.spyOn(Storage.prototype, "length", "get").mockReturnValue(1);
  vi.spyOn(Storage.prototype, "key").mockReturnValue("k");
  vi.spyOn(Storage.prototype, "getItem").mockReturnValue(
    "x".repeat(Math.ceil(STORAGE_LIMIT * share)),
  );
  const usage = getStorageUsage()!;
  expect(usage.level).toBe(level);
  expect(usage.percent).toBeLessThanOrEqual(100);
});

test("is null when storage is blocked", () => {
  vi.spyOn(Storage.prototype, "length", "get").mockImplementation(() => {
    throw new Error("blocked");
  });
  expect(getStorageUsage()).toBeNull();
});

test("formats sizes and percents", () => {
  expect(formatSize(1536)).toBe("1.5 KB");
  expect(formatSize(STORAGE_LIMIT)).toBe("5.00 MB");
  expect(formatPercent(0)).toBe("0%");
  expect(formatPercent(0.2)).toBe("<1%");
  expect(formatPercent(79.9)).toBe("79%");
});
