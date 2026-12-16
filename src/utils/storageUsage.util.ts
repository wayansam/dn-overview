import { LS_KEYS } from "../constants/localStorage.constants";

// Browsers don't report the localStorage limit. The common one is about 5M
// characters per site address, keys included.
export const STORAGE_LIMIT = 5 * 1024 * 1024;

export type StorageLevel = "ok" | "warning" | "critical";

// antd theme token of the bar at each level.
export const LEVEL_COLOR = {
  ok: "colorPrimary",
  warning: "colorWarning",
  critical: "colorError",
} as const satisfies Record<StorageLevel, string>;

export interface StorageUsage {
  used: number;
  // 0 to 100
  percent: number;
  level: StorageLevel;
  parts: { label: string; size: number }[];
}

const PART_LABELS: Record<string, string> = {
  [LS_KEYS.characters]: "Characters",
  [LS_KEYS.tasks]: "Tasks",
  [LS_KEYS.todos]: "Todos",
};
const OTHER_LABEL = "Settings & other";

const toLevel = (percent: number): StorageLevel => {
  if (percent >= 95) return "critical";
  return percent >= 80 ? "warning" : "ok";
};

// Counts every key, not only LS_KEYS: the limit is shared by everything
// stored under the same site address. Null when storage is blocked.
export const getStorageUsage = (): StorageUsage | null => {
  try {
    const sizes: Record<string, number> = {};
    Object.values(PART_LABELS).forEach((label) => (sizes[label] = 0));
    sizes[OTHER_LABEL] = 0;
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key === null) continue;
      const size = key.length + (localStorage.getItem(key)?.length ?? 0);
      sizes[PART_LABELS[key] ?? OTHER_LABEL] += size;
    }
    const parts = Object.entries(sizes).map(([label, size]) => ({
      label,
      size,
    }));
    const used = parts.reduce((total, { size }) => total + size, 0);
    const percent = Math.min(100, (used / STORAGE_LIMIT) * 100);
    return { used, percent, level: toLevel(percent), parts };
  } catch {
    return null;
  }
};

export const formatSize = (size: number) =>
  size >= 1024 * 1024
    ? `${(size / 1024 / 1024).toFixed(2)} MB`
    : `${(size / 1024).toFixed(1)} KB`;

export const formatPercent = (percent: number) => {
  if (percent > 0 && percent < 1) return "<1%";
  // Rounded down so it never shows a threshold that isn't reached yet.
  return `${Math.floor(percent)}%`;
};
