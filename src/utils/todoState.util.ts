import {
  JadeEnhanceGroup,
  JadeEnhanceListItem,
} from "../hooks/useJadeCalculator";

// Readers for a todo's saved calculator inputs. Saved state may come from an
// older version, another device or a hand-edited file, so every value falls
// back to the calculator's default when it is missing or no longer valid.

export const readNumber = (
  value: unknown,
  fallback: number,
  min = -Infinity,
  max = Infinity,
) =>
  typeof value === "number" && Number.isFinite(value)
    ? Math.min(max, Math.max(min, value))
    : fallback;

export const readBoolean = (value: unknown, fallback: boolean) =>
  typeof value === "boolean" ? value : fallback;

export const readOption = <T extends string | number>(
  value: unknown,
  options: readonly T[],
  fallback: T,
): T => (options.includes(value as T) ? (value as T) : fallback);

// [from, to] inside min..max, in order.
export const readRange = (
  value: unknown,
  fallback: [number, number],
  min: number,
  max: number,
): [number, number] => {
  if (
    !Array.isArray(value) ||
    value.length !== 2 ||
    !value.every((item) => typeof item === "number" && Number.isFinite(item))
  ) {
    return fallback;
  }
  const [from, to] = value.map((item) => Math.min(max, Math.max(min, item)));
  return from <= to ? [from, to] : fallback;
};

// The saved keys that are still valid, e.g. selected table rows.
export const readKeys = (value: unknown, validKeys: readonly string[]) =>
  Array.isArray(value)
    ? validKeys.filter((key) => value.includes(key))
    : [];

type RowValue = number | boolean | string;

// The editable part of each table row, by key.
export const pickRows = <T extends { key: string }>(
  rows: T[],
  fields: (keyof T)[],
) =>
  rows.map((row) => ({
    key: row.key,
    ...Object.fromEntries(fields.map((field) => [field, row[field]])),
  }));

// The table's default rows with the saved fields put back. A field is only
// taken when it has the default's type; From/To stay inside 0..the row's
// max (screens set From below a row's min, e.g. a screen-wide From of +0).
export const restoreRows = <T extends { key: string; max?: number }>(
  saved: unknown,
  defaults: T[],
  fields: (keyof T)[],
): T[] => {
  if (!Array.isArray(saved)) return defaults;
  return defaults.map((row) => {
    const found: unknown = saved.find(
      (item) =>
        typeof item === "object" && item !== null && item.key === row.key,
    );
    if (!found) return row;
    const next = { ...row };
    fields.forEach((field) => {
      const value = (found as Record<string, unknown>)[field as string];
      const current = row[field] as RowValue;
      if (typeof value !== typeof current) return;
      if (typeof value === "number") {
        if (!Number.isFinite(value)) return;
        const isRange = field === "from" || field === "to";
        (next[field] as number) = isRange
          ? readNumber(value, current as number, 0, row.max)
          : value;
      } else {
        (next[field] as RowValue) = value as RowValue;
      }
    });
    return next;
  });
};

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

export interface EnhanceGroupLimits {
  types: readonly string[];
  // Range slider bounds and the most jades per row.
  rangeMax: number;
  amountMax: number;
  // The per-row checkbox, e.g. Collapse's "craft".
  toggle?: string;
  // Per-row choices and their valid values, e.g. Bestie's "version".
  choices?: Record<string, readonly string[]>;
  maxTypes?: number;
  maxItems?: number;
}

// The "Enhance List" form's values (JadeEnhanceListForm), or undefined when
// nothing usable was saved. Unknown types and bad rows are cleared rather
// than dropped, so the cards keep their positions.
export const readEnhanceGroups = <
  TItem extends JadeEnhanceListItem = JadeEnhanceListItem,
>(
  value: unknown,
  {
    types,
    rangeMax,
    amountMax,
    toggle,
    choices = {},
    maxTypes = 2,
    maxItems = 20,
  }: EnhanceGroupLimits,
): Array<JadeEnhanceGroup<TItem>> | undefined => {
  if (!Array.isArray(value) || value.length === 0) return undefined;
  return value.slice(0, maxTypes).map((group) => {
    if (!isRecord(group)) return { type: null, listEnhance: null };
    const list = Array.isArray(group.listEnhance)
      ? group.listEnhance.slice(0, maxItems).map((item) => {
          if (!isRecord(item)) return {} as TItem;
          const next: Record<string, unknown> = {};
          if (typeof item.amt === "number" && Number.isFinite(item.amt)) {
            next.amt = readNumber(item.amt, 0, 0, amountMax);
          }
          if (Array.isArray(item.range)) {
            next.range = readRange(item.range, [0, 0], 0, rangeMax);
          }
          if (toggle && typeof item[toggle] === "boolean") {
            next[toggle] = item[toggle];
          }
          Object.entries(choices).forEach(([field, options]) => {
            if (options.includes(item[field] as string)) {
              next[field] = item[field];
            }
          });
          return next as TItem;
        })
      : null;
    return {
      type: types.includes(group.type as string) ? (group.type as string) : null,
      listEnhance: list,
    };
  });
};
