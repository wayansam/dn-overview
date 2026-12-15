// Every equipment-style calculator looks up a table per row and slices it by
// From/To. A table shorter than the row's max does not fail: slice() and
// getComparedData() quietly return less, so the top levels would add nothing
// and the totals would look plausible but be wrong. This renders each screen
// and checks every row against the table it actually gets, under each
// setting that switches tables.
import { TAB_KEY } from "../../constants/Common.constants";
import { EQUIPMENT } from "../../constants/InGame.constants";
import {
  chooseOption,
  getSelectByLabel,
  renderScreen,
} from "../../testUtils";

interface Lookup {
  kind: "materials" | "stats";
  rows: { key: string; equipment: EQUIPMENT; max: number }[];
  getTable: (equipment: EQUIPMENT) => unknown[];
}

const seen = vi.hoisted(() => ({ lookups: [] as unknown[] }));

vi.mock("../../hooks/useEquipmentCalculator", async (importOriginal) => {
  const actual =
    await importOriginal<typeof import("../../hooks/useEquipmentCalculator")>();
  return {
    ...actual,
    useEquipmentAccumulator: ((...args: unknown[]) => {
      seen.lookups.push({ kind: "materials", rows: args[1], getTable: args[3] });
      return (actual.useEquipmentAccumulator as (...a: unknown[]) => unknown)(
        ...args,
      );
    }) as typeof actual.useEquipmentAccumulator,
    useEquipmentStatDiff: ((...args: unknown[]) => {
      seen.lookups.push({ kind: "stats", rows: args[1], getTable: args[3] });
      return (actual.useEquipmentStatDiff as (...a: unknown[]) => unknown)(
        ...args,
      );
    }) as typeof actual.useEquipmentStatDiff,
  };
});

const SCREENS = [
  TAB_KEY.eqAncient,
  TAB_KEY.eqKilos,
  TAB_KEY.eqNamedEOD,
  TAB_KEY.eqBoneDragon,
  TAB_KEY.eqGoldDragon,
  TAB_KEY.eqEmpressDragon,
  TAB_KEY.eqIonaAcc,
  TAB_KEY.eqRubinartAcc,
  TAB_KEY.eqSpunGold,
  TAB_KEY.jadeGoldDragon,
  TAB_KEY.paradoxEquipment,
  TAB_KEY.miscConversion,
];

// Settings that switch a screen to other tables; each option is tried too.
const TABLE_SETTINGS: Record<string, { label: string; options: string[] }> = {
  [TAB_KEY.eqAncient]: { label: "Version", options: ["1st release", "Aug 2025"] },
  [TAB_KEY.eqBoneDragon]: {
    label: "Version",
    options: ["1st release", "Dec 2026"],
  },
  [TAB_KEY.eqGoldDragon]: {
    label: "Version",
    options: ["1st release", "Dec 2026"],
  },
  [TAB_KEY.eqSpunGold]: {
    label: "Spun Gold",
    options: ["Tier 2 (+0 ~ +5)", "Tier 1 (+0 ~ +10)"],
  },
};

// Conversion's rows compute their materials without a level table.
const NO_MATERIALS_TABLE = [TAB_KEY.miscConversion];

beforeEach(() => {
  seen.lookups = [];
  localStorage.clear();
});

test.each(SCREENS)("%s: every row's table covers up to its max", (tab) => {
  const { container } = renderScreen(tab);
  const setting = TABLE_SETTINGS[tab];
  setting?.options.forEach((option) =>
    chooseOption(getSelectByLabel(container, setting.label), option),
  );
  const lookups = seen.lookups as Lookup[];
  expect(lookups.length, "screen uses the shared calculator hooks").toBeGreaterThan(0);

  const problems = new Set<string>();
  lookups.forEach(({ kind, rows, getTable }) => {
    if (kind === "materials" && NO_MATERIALS_TABLE.includes(tab)) return;
    rows.forEach(({ key, equipment, max }) => {
      const length = getTable(equipment).length;
      // Materials: table.slice(from, to), one entry per level up to max.
      // Stats: table[to], cumulative from +0, so one more than max.
      const needed = kind === "materials" ? max : max + 1;
      if (length < needed) {
        problems.add(
          `${kind} table for row ${key} (${equipment}): ${length} rows, needs ${needed} for max ${max}`,
        );
      }
    });
  });
  expect([...problems]).toEqual([]);
});
