// Versioned game tables, for when a patch adjusts an existing table (cost,
// rate, fail deduction...) and players may still want the previous numbers.
// Lists are in release order, oldest first ("1st release", then each
// adjustment), which is also the dropdown order. The last entry is the
// default, so a new adjustment wave is just appended. `value` is saved in
// todos, so never rename an existing one; changing `label` is fine.

export interface TableVersion<T> {
  value: string;
  label: string;
  data: T;
}

export const versionOptions = <T>(versions: readonly TableVersion<T>[]) =>
  versions.map(({ value, label }) => ({ value, label }));

export const versionValues = <T>(versions: readonly TableVersion<T>[]) =>
  versions.map(({ value }) => value);

// The default: the newest version.
export const latestVersion = <T>(versions: readonly TableVersion<T>[]) =>
  versions[versions.length - 1].value;

// The data for `value`, or the newest version when it is unknown.
export const pickVersion = <T>(
  versions: readonly TableVersion<T>[],
  value: string
): T =>
  (
    versions.find((it) => it.value === value) ??
    versions[versions.length - 1]
  ).data;

// A copy of `base` with per-level field changes applied, so a new version
// only spells out what the patch changed. Keyed by encLevel as a string.
export const applyLevelChanges = <T extends { encLevel: number | string }>(
  base: readonly T[],
  changes: Record<string, Partial<T>>
): T[] =>
  base.map((row) => ({ ...row, ...(changes[String(row.encLevel)] ?? {}) }));

// The highest level reachable before any row matches `pred`, e.g. the last
// guaranteed level for `(row) => row.successRatePercent < 100`. Used for the
// "might fail / might break" alerts so they follow the selected version.
export const lastLevelBefore = <T extends { encLevel: number | string }>(
  table: readonly T[],
  pred: (row: T) => boolean
): number => {
  const hit = table.find(pred);
  return hit ? Number(hit.encLevel) - 1 : Number(table[table.length - 1]?.encLevel ?? 0);
};
