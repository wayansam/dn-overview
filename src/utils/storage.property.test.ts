// Property tests: instead of a few hand-picked examples, fast-check generates
// hundreds of inputs (including junk a hand-edited or old save could hold)
// and checks rules that must hold for every one of them. When a rule fails,
// fast-check shrinks the input to the smallest one that still fails.
import fc from "fast-check";
import {
  CHARACTER_LEVEL_MAX,
  CHARACTER_LEVEL_MIN,
} from "../constants/Character.constants";
import { TAB_KEY } from "../constants/Common.constants";
import { LS_KEYS } from "../constants/localStorage.constants";
import { TODO_LIMIT } from "../constants/Todo.constants";
import { TaskData, getTaskById } from "../data/task/TaskData";
import {
  BACKUP_KEYS,
  backupToText,
  createBackup,
  parseBackup,
  restoreBackup,
} from "./backup.util";
import {
  loadCharacterStore,
  saveCharacterStore,
} from "./characterStorage.util";
import { loadOrderSetting } from "./orderSetting.util";
import { loadTaskStore, saveTaskStore } from "./taskStorage.util";
import {
  readEnhanceGroups,
  readKeys,
  readNumber,
  readRange,
  restoreRows,
} from "./todoState.util";
import {
  loadTodoStore,
  parseTodoExport,
  saveTodoStore,
  todoExportToText,
  toEntries,
} from "./todoStorage.util";
import {
  formatCountdown,
  getLastReset,
  getNextReset,
  resetWeek,
} from "./weeklyReset.util";

beforeEach(() => localStorage.clear());
afterEach(() => vi.useRealTimers());

// ---- Building blocks for "something a save could hold" ----

// Any JSON value at all, to stand in for a field that was corrupted.
const junk = fc.jsonValue({ maxDepth: 2 });
// Usually the right type, sometimes junk.
const mostly = <T>(good: fc.Arbitrary<T>) =>
  fc.oneof({ weight: 4, arbitrary: good }, { weight: 1, arbitrary: junk });
const smallId = fc.constantFrom("a", "b", "c", "d", "e");
const clearTime = fc.constantFrom(
  "2026-10-18",
  "2026-10-18T14:05:09+08:00",
  "2026-13-99",
  "yesterday",
);
const taskIds = TaskData.map((task) => task.id);
const tabKeys = Object.values(TAB_KEY);

const characterSave = fc.record(
  {
    version: mostly(fc.constant(1)),
    groups: mostly(
      fc.array(mostly(fc.record({ id: mostly(smallId), name: mostly(fc.string()) }))),
    ),
    characters: mostly(
      fc.array(
        mostly(
          fc.record(
            {
              id: mostly(smallId),
              name: mostly(fc.string()),
              level: mostly(fc.integer({ min: -50, max: 200 })),
              classId: mostly(fc.string({ maxLength: 4 })),
              groupId: mostly(smallId),
            },
            { requiredKeys: ["id", "name", "level", "classId"] },
          ),
        ),
      ),
    ),
    mainCharacterId: mostly(smallId),
  },
  { requiredKeys: [] },
);

const taskSave = fc.record(
  {
    entries: mostly(
      fc.array(
        mostly(
          fc.record({
            id: mostly(smallId),
            taskId: mostly(fc.constantFrom(...taskIds, "removed-task")),
            category: mostly(fc.constantFrom("weeklyAccount", "weeklyCharacter")),
            groupId: mostly(smallId),
            characterId: mostly(smallId),
            lastCleared: mostly(clearTime),
          }),
        ),
      ),
    ),
    characterClears: mostly(
      fc.dictionary(smallId, fc.dictionary(fc.constantFrom(...taskIds), mostly(clearTime))),
    ),
    excludedCharacters: mostly(
      fc.dictionary(fc.constantFrom(...taskIds), mostly(fc.array(mostly(smallId)))),
    ),
    hiddenActivities: mostly(fc.array(mostly(fc.constantFrom(...taskIds, "gone")))),
    shownRewards: mostly(fc.array(fc.string({ maxLength: 6 }))),
  },
  { requiredKeys: [] },
);

const todoItem = fc.record(
  {
    id: mostly(smallId),
    title: mostly(fc.string({ maxLength: 80 })),
    tabKey: mostly(fc.constantFrom(...tabKeys, "RemovedTab")),
    note: mostly(fc.string({ maxLength: 250 })),
    materials: mostly(fc.dictionary(fc.string({ maxLength: 5 }), mostly(fc.integer()))),
    warnings: mostly(fc.array(mostly(fc.string()))),
    state: mostly(fc.dictionary(fc.string(), fc.jsonValue({ maxDepth: 1 }))),
    createdAt: mostly(clearTime),
    updatedAt: mostly(clearTime),
  },
  { requiredKeys: [] },
);

// Saved text: valid JSON of the right shape, any JSON, or not JSON at all.
const savedText = (shape: fc.Arbitrary<unknown>) =>
  fc.oneof(
    { weight: 6, arbitrary: shape.map((value) => JSON.stringify(value)) },
    { weight: 2, arbitrary: junk.map((value) => JSON.stringify(value)) },
    { weight: 1, arbitrary: fc.string() },
  );

// Each loader must give the same result after a save and a reload, or data
// would drift a little every time the app is opened.
describe("loaders are stable across save and reload", () => {
  test("characters", () => {
    fc.assert(
      fc.property(savedText(characterSave), (text) => {
        localStorage.setItem(LS_KEYS.characters, text);
        const first = loadCharacterStore();
        saveCharacterStore(first);
        expect(loadCharacterStore()).toEqual(first);
      }),
    );
  });

  test("tasks", () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2026-10-20T06:00:00Z"));
    // As the app sees it: useWeeklyReset applies the reset right after load.
    // (A store with nothing usable saved skips the reset inside the loader,
    // so comparing raw loads would differ by an empty lastWeek.)
    const load = () => {
      const store = loadTaskStore();
      resetWeek(store, getLastReset());
      return store;
    };
    fc.assert(
      fc.property(savedText(taskSave), (text) => {
        localStorage.setItem(LS_KEYS.tasks, text);
        const first = load();
        saveTaskStore(first);
        expect(load()).toEqual(first);
      }),
    );
  });

  test("todos", () => {
    fc.assert(
      fc.property(savedText(fc.record({ entries: mostly(fc.array(mostly(todoItem))) })), (text) => {
        localStorage.setItem(LS_KEYS.todos, text);
        const first = loadTodoStore();
        saveTodoStore(first);
        expect(loadTodoStore()).toEqual(first);
      }),
    );
  });
});

describe("loaded data is always consistent", () => {
  test("characters: levels in range, no dangling group or main character", () => {
    fc.assert(
      fc.property(savedText(characterSave), (text) => {
        localStorage.setItem(LS_KEYS.characters, text);
        const store = loadCharacterStore();
        const groupIds = store.groups.map((group) => group.id);
        store.characters.forEach((character) => {
          expect(character.level).toBeGreaterThanOrEqual(CHARACTER_LEVEL_MIN);
          expect(character.level).toBeLessThanOrEqual(CHARACTER_LEVEL_MAX);
          if (character.groupId) expect(groupIds).toContain(character.groupId);
        });
        if (store.mainCharacterId) {
          expect(store.characters.map((item) => item.id)).toContain(
            store.mainCharacterId,
          );
        }
      }),
    );
  });

  test("tasks: only known tasks, in their own category", () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2026-10-20T06:00:00Z"));
    fc.assert(
      fc.property(savedText(taskSave), (text) => {
        localStorage.setItem(LS_KEYS.tasks, text);
        const store = loadTaskStore();
        store.entries.forEach((entry) => {
          expect(getTaskById(entry.taskId)?.category).toBe(entry.category);
        });
        store.hiddenActivities.forEach((id) =>
          expect(getTaskById(id)?.category).toBe("weeklyCharacter"),
        );
      }),
    );
  });

  test("todos: unique ids, known calculators, within the limit", () => {
    fc.assert(
      fc.property(fc.array(mostly(todoItem), { maxLength: 150 }), (items) => {
        const entries = toEntries(items);
        expect(entries.length).toBeLessThanOrEqual(TODO_LIMIT);
        expect(new Set(entries.map((item) => item.id)).size).toBe(entries.length);
        entries.forEach((item) => {
          expect(tabKeys).toContain(item.tabKey);
          Object.values(item.materials).forEach((amount) =>
            expect(Number.isFinite(amount)).toBe(true),
          );
        });
      }),
    );
  });

  test("order settings: order is every key once, visible only known keys", () => {
    const keys = ["a", "b", "c", "d"];
    const saved = fc.oneof(
      fc.array(mostly(smallId)),
      fc.record(
        { order: mostly(fc.array(mostly(smallId))), visible: mostly(fc.array(mostly(smallId))) },
        { requiredKeys: [] },
      ),
    );
    fc.assert(
      fc.property(savedText(saved), (text) => {
        localStorage.setItem("order-test", text);
        const { order, visible } = loadOrderSetting("order-test", keys);
        expect([...order].sort()).toEqual(keys);
        visible.forEach((key) => expect(keys).toContain(key));
        expect(new Set(visible).size).toBe(visible.length);
      }),
    );
  });
});

describe("imports", () => {
  // Anything pasted or picked either imports or shows a readable message;
  // a crash (TypeError etc.) would leave the user with nothing.
  const pasted = fc.oneof(
    fc.string(),
    junk.map((value) => JSON.stringify(value)),
    fc
      .record({ app: mostly(fc.constant("dn-overview")), version: mostly(fc.nat(3)), data: junk })
      .map((value) => JSON.stringify(value)),
    fc
      .record({ kind: mostly(fc.constant("dn-overview-todo")), version: mostly(fc.nat(3)), entries: junk })
      .map((value) => JSON.stringify(value)),
  );
  const importsOrExplains = (parse: (text: string) => unknown) => (text: string) => {
    try {
      parse(text);
    } catch (error) {
      expect(error).toBeInstanceOf(Error);
      expect((error as Error).constructor).toBe(Error);
      expect((error as Error).message).toMatch(/^This /);
    }
  };

  test("a backup either imports or explains why not", () => {
    fc.assert(fc.property(pasted, importsOrExplains(parseBackup)));
  });

  test("a todo export either imports or explains why not", () => {
    fc.assert(fc.property(pasted, importsOrExplains(parseTodoExport)));
  });

  test("a backup restores this browser's data exactly", () => {
    const stored = fc.dictionary(fc.constantFrom(...BACKUP_KEYS), fc.string());
    fc.assert(
      fc.property(stored, stored, (original, other) => {
        localStorage.clear();
        Object.entries(original).forEach(([key, value]) => localStorage.setItem(key, value));
        const text = backupToText(createBackup());

        localStorage.clear();
        Object.entries(other).forEach(([key, value]) => localStorage.setItem(key, value));
        restoreBackup(parseBackup(text));

        BACKUP_KEYS.forEach((key) =>
          expect(localStorage.getItem(key)).toBe(original[key] ?? null),
        );
      }),
    );
  });

  test("todos survive export and import unchanged", () => {
    fc.assert(
      fc.property(fc.array(mostly(todoItem), { minLength: 1 }), (items) => {
        // Saved todos always come from JSON (which, e.g., has no -0).
        const entries = toEntries(JSON.parse(JSON.stringify(items)));
        fc.pre(entries.length > 0);
        expect(parseTodoExport(todoExportToText(entries)).entries).toEqual(entries);
      }),
    );
  });
});

describe("restoring a todo's calculator inputs", () => {
  const bound = fc.integer({ min: -100, max: 100 });

  test("readNumber stays inside min..max, or is the fallback", () => {
    fc.assert(
      fc.property(junk, fc.integer(), bound, bound, (value, fallback, a, b) => {
        const [min, max] = a <= b ? [a, b] : [b, a];
        const result = readNumber(value, fallback, min, max);
        if (typeof value === "number") {
          expect(result).toBeGreaterThanOrEqual(min);
          expect(result).toBeLessThanOrEqual(max);
        } else {
          expect(result).toBe(fallback);
        }
      }),
    );
  });

  test("readRange gives From <= To inside min..max, or the fallback", () => {
    const range = mostly(fc.tuple(fc.double(), fc.double()));
    fc.assert(
      fc.property(range, bound, bound, (value, a, b) => {
        const [min, max] = a <= b ? [a, b] : [b, a];
        const fallback: [number, number] = [min, min];
        const [from, to] = readRange(value, fallback, min, max);
        expect(from).toBeLessThanOrEqual(to);
        expect(from).toBeGreaterThanOrEqual(min);
        expect(to).toBeLessThanOrEqual(max);
      }),
    );
  });

  test("readKeys keeps only valid keys, in the valid order", () => {
    const valid = ["a", "b", "c"];
    fc.assert(
      fc.property(junk, (value) => {
        const keys = readKeys(value, valid);
        expect(keys).toEqual(valid.filter((key) => keys.includes(key)));
      }),
    );
  });

  test("restoreRows keeps every default row, with From/To inside 0..max", () => {
    const defaults = [
      { key: "helm", from: 0, to: 5, max: 10, craft: false },
      { key: "upper", from: 2, to: 8, max: 15, craft: true },
    ];
    const savedRow = fc.record(
      {
        key: mostly(fc.constantFrom("helm", "upper", "gone")),
        from: mostly(fc.double()),
        to: mostly(fc.double()),
        craft: junk,
      },
      { requiredKeys: [] },
    );
    fc.assert(
      fc.property(mostly(fc.array(mostly(savedRow))), (saved) => {
        const rows = restoreRows(saved, defaults, ["from", "to", "craft"]);
        expect(rows.map((row) => row.key)).toEqual(["helm", "upper"]);
        rows.forEach((row, index) => {
          [row.from, row.to].forEach((value) => {
            expect(Number.isFinite(value)).toBe(true);
            expect(value).toBeGreaterThanOrEqual(0);
            expect(value).toBeLessThanOrEqual(defaults[index].max);
          });
          expect(typeof row.craft).toBe("boolean");
        });
      }),
    );
  });

  test("readEnhanceGroups respects every limit", () => {
    const limits = {
      types: ["fire", "ice"],
      rangeMax: 10,
      amountMax: 5,
      toggle: "craft",
      choices: { version: ["v1", "v2"] },
      maxTypes: 2,
      maxItems: 3,
    };
    const item = fc.record(
      {
        amt: mostly(fc.double()),
        range: mostly(fc.tuple(fc.double(), fc.double())),
        craft: junk,
        version: mostly(fc.constantFrom("v1", "v2", "v9")),
      },
      { requiredKeys: [] },
    );
    const group = fc.record(
      { type: mostly(fc.constantFrom("fire", "ice", "wind")), listEnhance: mostly(fc.array(mostly(item))) },
      { requiredKeys: [] },
    );
    fc.assert(
      fc.property(mostly(fc.array(mostly(group))), (value) => {
        const groups = readEnhanceGroups(value, limits);
        if (!groups) return;
        expect(groups.length).toBeLessThanOrEqual(limits.maxTypes);
        groups.forEach(({ type, listEnhance }) => {
          if (type !== null) expect(limits.types).toContain(type);
          expect((listEnhance ?? []).length).toBeLessThanOrEqual(limits.maxItems);
          (listEnhance ?? []).forEach((item) => {
            const row = item as unknown as Record<string, unknown>;
            if ("amt" in row) {
              expect(row.amt).toBeGreaterThanOrEqual(0);
              expect(row.amt).toBeLessThanOrEqual(limits.amountMax);
            }
            if ("range" in row) {
              const [from, to] = row.range as number[];
              expect(0 <= from && from <= to && to <= limits.rangeMax).toBe(true);
            }
            if ("craft" in row) expect(typeof row.craft).toBe("boolean");
            if ("version" in row) expect(limits.choices.version).toContain(row.version);
          });
        });
      }),
    );
  });
});

describe("weekly reset", () => {
  // Any moment from 2000 to 2100.
  const moment = fc
    .integer({ min: Date.UTC(2000, 0, 1), max: Date.UTC(2100, 0, 1) })
    .map((time) => new Date(time));
  const serverClock = (time: number) => new Date(time + 8 * 60 * 60 * 1000);

  test("now is always inside [last reset, next reset)", () => {
    fc.assert(
      fc.property(moment, (now) => {
        expect(getLastReset(now)).toBeLessThanOrEqual(now.getTime());
        expect(getNextReset(now)).toBeGreaterThan(now.getTime());
        expect(getNextReset(now) - getLastReset(now)).toBe(7 * 24 * 60 * 60 * 1000);
      }),
    );
  });

  test("a reset is always Saturday 09:00:00 server time", () => {
    fc.assert(
      fc.property(moment, (now) => {
        const clock = serverClock(getLastReset(now));
        expect(clock.getUTCDay()).toBe(6);
        expect(clock.getUTCHours()).toBe(9);
        expect(clock.getUTCMinutes()).toBe(0);
        expect(clock.getUTCSeconds()).toBe(0);
        expect(clock.getUTCMilliseconds()).toBe(0);
      }),
    );
  });

  test("the reset moment itself belongs to the new week", () => {
    fc.assert(
      fc.property(moment, (now) => {
        const reset = getLastReset(now);
        expect(getLastReset(new Date(reset))).toBe(reset);
        expect(getLastReset(new Date(reset - 1))).toBe(reset - 7 * 24 * 60 * 60 * 1000);
      }),
    );
  });

  test("the countdown is always well formed", () => {
    fc.assert(
      fc.property(fc.integer({ min: -1e9, max: 8 * 24 * 60 * 60 * 1000 }), (ms) => {
        expect(formatCountdown(ms)).toMatch(/^(\d+d \d+h \d+m|\d+h \d+m|\d+m)$/);
      }),
    );
  });
});
