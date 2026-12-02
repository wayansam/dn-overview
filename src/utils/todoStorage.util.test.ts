import { configureStore } from "@reduxjs/toolkit";
import { TAB_KEY } from "../constants/Common.constants";
import { LS_KEYS } from "../constants/localStorage.constants";
import { TODO_LIMIT } from "../constants/Todo.constants";
import { TodoEntry } from "../interface/Todo.interface";
import { TodoReducer, importTodos } from "../slice/Todo.reducer";
import {
  loadTodoStore,
  parseTodoExport,
  sumTodoMaterials,
  todoExportToText,
  toMaterials,
  toWarnings,
} from "./todoStorage.util";

beforeEach(() => localStorage.clear());

const entry = (id: string, extra: Partial<TodoEntry> = {}): TodoEntry => ({
  id,
  title: `Todo ${id}`,
  tabKey: TAB_KEY.eqAncient,
  materials: { Gold: 10 },
  state: {},
  createdAt: "2026-11-30T10:00:00+08:00",
  updatedAt: "2026-11-30T10:00:00+08:00",
  ...extra,
});

const save = (value: unknown) =>
  localStorage.setItem(LS_KEYS.todos, JSON.stringify(value));

describe("loadTodoStore", () => {
  test("starts empty", () => {
    expect(loadTodoStore().entries).toEqual([]);
  });

  test("survives broken storage", () => {
    localStorage.setItem(LS_KEYS.todos, "{broken");
    expect(loadTodoStore().entries).toEqual([]);
  });

  test("keeps valid todos and repairs or drops the rest", () => {
    save({
      entries: [
        entry("a", { materials: { Gold: 5, Zero: 0, Text: "x" } as never }),
        entry("a"),
        { ...entry("b"), tabKey: "Removed calculator" },
        { ...entry("c"), title: "   ", done: "yes", state: [1] },
        null,
        "text",
      ],
    });
    const { entries } = loadTodoStore();
    expect(entries.map((item) => item.id)).toEqual(["a", "c"]);
    expect(entries[0].materials).toEqual({ Gold: 5 });
    // A blank title falls back to the calculator's name.
    expect(entries[1]).toMatchObject({
      title: TAB_KEY.eqAncient,
      done: undefined,
      state: {},
    });
  });

  test("keeps at most the limit", () => {
    save({
      entries: Array.from({ length: TODO_LIMIT + 5 }, (_, i) => entry(`${i}`)),
    });
    expect(loadTodoStore().entries).toHaveLength(TODO_LIMIT);
  });
});

describe("todo export", () => {
  test("round-trips through text", () => {
    const entries = [entry("a", { characterId: "c1", note: "hi" }), entry("b")];
    const parsed = parseTodoExport(todoExportToText(entries));
    expect(parsed.entries).toEqual(entries);
  });

  test("rejects text that is not a todo export", () => {
    expect(() => parseTodoExport("nope")).toThrow("not valid JSON");
    expect(() => parseTodoExport('{"app":"dn-overview"}')).toThrow(
      "not a Todo export",
    );
    expect(() =>
      parseTodoExport(
        JSON.stringify({ kind: "dn-overview-todo", version: 99, entries: [] }),
      ),
    ).toThrow("newer version");
    expect(() =>
      parseTodoExport(
        JSON.stringify({ kind: "dn-overview-todo", version: 1, entries: [{}] }),
      ),
    ).toThrow("no todo");
  });
});

describe("importTodos", () => {
  const storeWith = (entries: TodoEntry[]) =>
    configureStore({
      reducer: { Todo: TodoReducer },
      preloadedState: { Todo: { version: 1, entries } },
    });

  test("adding keeps this list and replaces todos with the same id", () => {
    const store = storeWith([entry("a"), entry("b")]);
    store.dispatch(
      importTodos({
        entries: [entry("b", { title: "Imported" }), entry("c")],
        mode: "merge",
      }),
    );
    const { entries } = store.getState().Todo;
    expect(entries.map((item) => item.id)).toEqual(["b", "c", "a"]);
    expect(entries[0].title).toBe("Imported");
  });

  test("replacing drops this list first", () => {
    const store = storeWith([entry("a")]);
    store.dispatch(importTodos({ entries: [entry("c")], mode: "replace" }));
    expect(store.getState().Todo.entries.map((item) => item.id)).toEqual(["c"]);
  });
});

test("toWarnings keeps a few non-empty texts", () => {
  expect(toWarnings([" might fail ", "", 3, "b", "c", "d", "e", "f"])).toEqual(
    ["might fail", "b", "c", "d", "e"],
  );
  expect(toWarnings([])).toBeUndefined();
  expect(toWarnings("x")).toBeUndefined();
});

test("toMaterials keeps non-zero numbers only", () => {
  expect(toMaterials({ a: 1, b: 0, c: "2", d: NaN, e: -3 })).toEqual({
    a: 1,
    e: -3,
  });
  expect(toMaterials(null)).toEqual({});
});

test("sumTodoMaterials totals each material, largest first", () => {
  expect(
    sumTodoMaterials([
      entry("a", { materials: { Gold: 10, Stone: 3 } }),
      entry("b", {
        materials: { Gold: 5, Fragment: 7 },
        warnings: ["might fail"],
      }),
    ]),
  ).toEqual([
    // Only the todos with warnings are listed.
    { name: "Gold", amount: 15, warnedBy: [expect.objectContaining({ id: "b" })] },
    {
      name: "Fragment",
      amount: 7,
      warnedBy: [expect.objectContaining({ id: "b" })],
    },
    { name: "Stone", amount: 3, warnedBy: [] },
  ]);
});
