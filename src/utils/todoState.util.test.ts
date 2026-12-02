import {
  pickRows,
  readBoolean,
  readEnhanceGroups,
  readKeys,
  readNumber,
  readOption,
  readRange,
  restoreRows,
} from "./todoState.util";

test("readNumber clamps and falls back", () => {
  expect(readNumber(5, 0, 0, 3)).toBe(3);
  expect(readNumber(-1, 0, 0, 3)).toBe(0);
  expect(readNumber("5", 2)).toBe(2);
  expect(readNumber(Infinity, 2)).toBe(2);
});

test("readBoolean and readOption only take valid values", () => {
  expect(readBoolean(true, false)).toBe(true);
  expect(readBoolean("true", false)).toBe(false);
  expect(readOption("old", ["new", "old"], "new")).toBe("old");
  expect(readOption("gone", ["new", "old"], "new")).toBe("new");
});

test("readRange keeps an ordered pair inside the bounds", () => {
  expect(readRange([2, 30], [0, 10], 0, 20)).toEqual([2, 20]);
  expect(readRange([8, 3], [0, 10], 0, 20)).toEqual([0, 10]);
  expect(readRange([1], [0, 10], 0, 20)).toEqual([0, 10]);
  expect(readRange(["a", 1], [0, 10], 0, 20)).toEqual([0, 10]);
});

test("readKeys keeps the saved keys that still exist", () => {
  expect(readKeys(["3", "9", 1], ["1", "2", "3"])).toEqual(["3"]);
  expect(readKeys("1", ["1"])).toEqual([]);
});

describe("restoreRows", () => {
  const defaults = [
    { key: "1", min: 1, max: 10, from: 0, to: 10, craft: false },
    { key: "2", min: 0, max: 5, from: 0, to: 5, craft: false },
  ];

  test("round-trips with pickRows", () => {
    const edited = [
      { ...defaults[0], from: 3, to: 7, craft: true },
      defaults[1],
    ];
    const saved = pickRows(edited, ["from", "to", "craft"]);
    expect(restoreRows(saved, defaults, ["from", "to", "craft"])).toEqual(
      edited,
    );
  });

  test("ignores bad fields and keeps From/To in range", () => {
    const rows = restoreRows(
      [
        { key: "1", from: "a", to: 99, craft: "yes" },
        { key: "2", from: -4 },
        { key: "3", from: 1 },
      ],
      defaults,
      ["from", "to", "craft"],
    );
    expect(rows).toEqual([
      { ...defaults[0], to: 10 },
      { ...defaults[1], from: 0 },
    ]);
  });

  test("falls back to the defaults when nothing was saved", () => {
    expect(restoreRows(undefined, defaults, ["from"])).toBe(defaults);
  });
});

test("readEnhanceGroups clears what is not valid", () => {
  expect(
    readEnhanceGroups(
      [
        {
          type: "Attack",
          listEnhance: [
            { amt: 50, range: [0, 40], craft: true, extra: 1 },
            "bad",
            { amt: "2", range: [5, 1], version: "v2" },
          ],
        },
        { type: "Unknown", listEnhance: "bad" },
        { type: "Defense", listEnhance: [] },
      ],
      {
        types: ["Attack", "Defense"],
        rangeMax: 20,
        amountMax: 20,
        toggle: "craft",
        choices: { version: ["v1", "v2"] },
      },
    ),
  ).toEqual([
    {
      type: "Attack",
      listEnhance: [
        { amt: 20, range: [0, 20], craft: true },
        {},
        { range: [0, 0], version: "v2" },
      ],
    },
    { type: null, listEnhance: null },
  ]);
  expect(
    readEnhanceGroups(undefined, { types: [], rangeMax: 1, amountMax: 1 }),
  ).toBeUndefined();
});
