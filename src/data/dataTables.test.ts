// Checks every table exported from src/data, so a typo in game data (a
// missing level, a stray minus, a duplicated row) fails here instead of
// silently giving wrong totals that look plausible. New tables are picked up
// automatically.
const modules = import.meta.glob<Record<string, unknown>>("./**/*.{ts,tsx}", {
  eager: true,
});

type Row = Record<string, unknown>;

// Every exported array of objects, named "folder/File.tsx: exportName".
const tables: [string, Row[]][] = Object.entries(modules).flatMap(
  ([path, mod]) =>
    Object.entries(mod)
      .filter(
        (entry): entry is [string, Row[]] =>
          Array.isArray(entry[1]) &&
          entry[1].length > 0 &&
          entry[1].every((row) => typeof row === "object" && row !== null),
      )
      .map(([name, rows]): [string, Row[]] => [
        `${path.slice(2)}: ${name}`,
        rows,
      ]),
);

// Every number anywhere in a value, with where it was found.
const numbersIn = (value: unknown, at = ""): [string, number][] => {
  if (typeof value === "number") return [[at, value]];
  if (value && typeof value === "object") {
    return Object.entries(value).flatMap(([key, item]) =>
      numbersIn(item, at ? `${at}.${key}` : key),
    );
  }
  return [];
};

// The game's critical-rate penalty on high-end gear, e.g. crt: -50000.
const MAY_BE_NEGATIVE = new Set(["crt"]);

const levelTables = tables.filter(([, rows]) =>
  rows.every((row) => "encLevel" in row),
);
// Levels like 1, 2, 3 or "1", "2", "3"; named levels such as "Magic Lv.1"
// or "Normal" are checked for duplicates only.
const isCounted = (rows: Row[]) =>
  rows.every((row) => /^\d+$/.test(String(row.encLevel)));

// Calculator screens' row definitions: the From/To range of each row, by
// level. (Lunar Jade's rows pick rarities instead, so are left out.)
const calculatorTables = tables.filter(([, rows]) =>
  rows.every(
    (row) =>
      ["key", "min", "max", "from", "to"].every((k) => k in row) &&
      typeof row.from === "number" &&
      typeof row.to === "number",
  ),
);

test("finds the tables", () => {
  expect(tables.length).toBeGreaterThan(80);
  expect(levelTables.length).toBeGreaterThan(50);
  expect(calculatorTables.length).toBeGreaterThan(10);
});

test.each(tables)("%s: every number is finite", (_, rows) => {
  const bad = numbersIn(rows).filter(([, value]) => !Number.isFinite(value));
  expect(bad).toEqual([]);
});

test.each(tables)("%s: no negative amounts", (_, rows) => {
  const bad = numbersIn(rows).filter(
    ([at, value]) => value < 0 && !MAY_BE_NEGATIVE.has(at.split(".").pop()!),
  );
  expect(bad).toEqual([]);
});

// Some tables tell rows apart by rarity, with encLevel left empty (Black
// Dragon talismans).
test.each(levelTables)("%s: no level is listed twice", (_, rows) => {
  const levels = rows.map((row) => `${row.encLevel}|${row.rarity ?? ""}`);
  const repeated = levels.filter((level, index) => levels.indexOf(level) !== index);
  expect(repeated).toEqual([]);
});

test.each(levelTables.filter(([, rows]) => isCounted(rows)))(
  "%s: levels go up by one, with no gap",
  (_, rows) => {
    const levels = rows.map((row) => Number(row.encLevel));
    const expected = levels.map((_, index) => levels[0] + index);
    expect(levels).toEqual(expected);
    expect(levels[0]).toBeLessThanOrEqual(1);
  },
);

test.each(calculatorTables)(
  // From may sit below a row's min: screens start every row at a shared
  // From such as +0, even rows whose first level is +1.
  "%s: rows have unique keys, min <= max and 0 <= from <= to <= max",
  (_, rows) => {
    const keys = rows.map((row) => row.key);
    expect(new Set(keys).size).toBe(keys.length);
    rows.forEach((row) => {
      const { key, min, from, to, max } = row as Record<string, number>;
      [min, from, to, max].forEach((value) =>
        expect(Number.isInteger(value), `row ${key}`).toBe(true),
      );
      expect(min <= max, `row ${key}: min ${min} <= max ${max}`).toBe(true);
      expect(
        0 <= from && from <= to && to <= max,
        `row ${key}: 0 <= ${from} <= ${to} <= ${max}`,
      ).toBe(true);
    });
  },
);
