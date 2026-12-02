import { TAB_KEY } from "../constants/Common.constants";
import { LS_KEYS } from "../constants/localStorage.constants";
import {
  TODO_LIMIT,
  TODO_NOTE_MAX,
  TODO_STORE_VERSION,
  TODO_TITLE_MAX,
} from "../constants/Todo.constants";
import { TodoEntry, TodoStore } from "../interface/Todo.interface";
import { getServerTimestamp } from "./weeklyReset.util";

export const emptyTodoStore = (): TodoStore => ({
  version: TODO_STORE_VERSION,
  entries: [],
});

const TAB_KEYS: string[] = Object.values(TAB_KEY);

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const optionalText = (value: unknown, max: number) =>
  typeof value === "string" && value.trim()
    ? value.trim().slice(0, max)
    : undefined;

// Material name -> amount, zeros and non-numbers left out. Accepts any
// calculator result object, e.g. the one given to MaterialListTable.
export const toMaterials = (value: unknown): Record<string, number> => {
  if (!isObject(value)) return {};
  return Object.fromEntries(
    Object.entries(value).filter(
      (pair): pair is [string, number] =>
        typeof pair[1] === "number" && Number.isFinite(pair[1]) && pair[1] !== 0,
    ),
  );
};

// Up to `max` short texts, without repeats, or undefined when there are none.
const toTexts = (value: unknown, max: number) => {
  const list = (Array.isArray(value) ? value : [])
    .filter((item): item is string => typeof item === "string" && !!item.trim())
    .map((item) => item.trim().slice(0, TODO_NOTE_MAX))
    .filter((item, idx, all) => all.indexOf(item) === idx)
    .slice(0, max);
  return list.length ? list : undefined;
};

export const toWarnings = (value: unknown) => toTexts(value, 5);
export const toDetails = (value: unknown) => toTexts(value, 10);

const toEntry = (value: unknown): TodoEntry | null => {
  if (!isObject(value)) return null;
  const {
    id,
    title,
    tabKey,
    section,
    characterId,
    note,
    materials,
    warnings,
    details,
    state,
  } = value;
  if (typeof id !== "string" || !id) return null;
  // Todos of calculators that no longer exist are dropped.
  if (typeof tabKey !== "string" || !TAB_KEYS.includes(tabKey)) return null;
  const now = getServerTimestamp();
  return {
    id,
    title: optionalText(title, TODO_TITLE_MAX) ?? tabKey,
    tabKey,
    section: optionalText(section, TODO_TITLE_MAX),
    characterId: typeof characterId === "string" ? characterId : undefined,
    note: optionalText(note, TODO_NOTE_MAX),
    materials: toMaterials(materials),
    warnings: toWarnings(warnings),
    details: toDetails(details),
    state: isObject(state) ? state : {},
    done: value.done === true ? true : undefined,
    createdAt: typeof value.createdAt === "string" ? value.createdAt : now,
    updatedAt: typeof value.updatedAt === "string" ? value.updatedAt : now,
  };
};

// Valid entries only, without repeated ids, up to the limit.
export const toEntries = (value: unknown): TodoEntry[] => {
  const seen = new Set<string>();
  return (Array.isArray(value) ? value : [])
    .map(toEntry)
    .filter((item): item is TodoEntry => {
      if (!item || seen.has(item.id)) return false;
      seen.add(item.id);
      return true;
    })
    .slice(0, TODO_LIMIT);
};

// Never throws: corrupted or hand-edited storage falls back to what can be
// salvaged.
export const loadTodoStore = (): TodoStore => {
  try {
    const raw = localStorage.getItem(LS_KEYS.todos);
    if (!raw) return emptyTodoStore();
    const parsed: unknown = JSON.parse(raw);
    if (!isObject(parsed)) return emptyTodoStore();
    return {
      version: TODO_STORE_VERSION,
      entries: toEntries(parsed.entries),
    };
  } catch {
    return emptyTodoStore();
  }
};

export const saveTodoStore = (store: TodoStore) => {
  try {
    localStorage.setItem(LS_KEYS.todos, JSON.stringify(store));
  } catch {
    // Storage full or blocked (private mode): keep working in memory.
  }
};

// Todo-only export, separate from the full backup in Setting so a list can
// be shared or moved without replacing anything else.
const TODO_EXPORT_KIND = "dn-overview-todo";
const TODO_EXPORT_VERSION = 1;

export interface TodoExport {
  kind: typeof TODO_EXPORT_KIND;
  version: number;
  exportedAt: string;
  entries: TodoEntry[];
}

export const todoExportToText = (entries: TodoEntry[]) =>
  JSON.stringify({
    kind: TODO_EXPORT_KIND,
    version: TODO_EXPORT_VERSION,
    exportedAt: getServerTimestamp(),
    entries,
  } satisfies TodoExport);

// Throws an Error with a message for the user when the text is not a todo
// export.
export const parseTodoExport = (text: string): TodoExport => {
  let parsed: unknown;
  try {
    parsed = JSON.parse(text.trim());
  } catch {
    throw new Error("This is not a Todo export (not valid JSON).");
  }
  if (!isObject(parsed) || parsed.kind !== TODO_EXPORT_KIND) {
    throw new Error("This is not a Todo export.");
  }
  if (typeof parsed.version !== "number" || parsed.version > TODO_EXPORT_VERSION) {
    throw new Error(
      "This export was made by a newer version, reload the page and try again.",
    );
  }
  const entries = toEntries(parsed.entries);
  if (entries.length === 0) {
    throw new Error("This export has no todo.");
  }
  return {
    kind: TODO_EXPORT_KIND,
    version: parsed.version,
    exportedAt: typeof parsed.exportedAt === "string" ? parsed.exportedAt : "",
    entries,
  };
};

// Total of each material over the given todos, largest first. `warnedBy`
// lists the todos with warnings (e.g. an attempt might fail) that need it,
// as those may need more than saved.
export const sumTodoMaterials = (entries: TodoEntry[]) => {
  const total: Record<string, { amount: number; warnedBy: TodoEntry[] }> =
    {};
  entries.forEach((entry) =>
    Object.entries(entry.materials).forEach(([name, amount]) => {
      const item = (total[name] ??= { amount: 0, warnedBy: [] });
      item.amount += amount;
      if (entry.warnings) item.warnedBy.push(entry);
    }),
  );
  return Object.entries(total)
    .map(([name, item]) => ({ name, ...item }))
    .sort((a, b) => b.amount - a.amount || a.name.localeCompare(b.name));
};
