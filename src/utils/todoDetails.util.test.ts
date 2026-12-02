import { EQUIPMENT } from "../constants/InGame.constants";
import {
  describeEnhanceGroups,
  describeRange,
  describeRows,
  describeSelects,
  describeToggles,
  markLabel,
} from "./todoDetails.util";

const row = (key: string, equipment: EQUIPMENT, from: number, to: number) => ({
  key,
  equipment,
  min: 0,
  max: 20,
  from,
  to,
  craft: false,
  tier: 0,
});

test("describeRows groups selected rows that share a range and options", () => {
  const rows = [
    row("1", EQUIPMENT.HELM, 0, 10),
    { ...row("2", EQUIPMENT.UPPER, 0, 10), craft: true },
    row("3", EQUIPMENT.LOWER, 0, 10),
    { ...row("4", EQUIPMENT.GLOVE, 2, 5), tier: 2 },
    row("5", EQUIPMENT.SHOES, 0, 10),
  ];
  expect(
    describeRows(rows, ["1", "2", "3", "4"], (n) => `Lv.${n}`, [
      { type: "switch", dataIndex: "craft", label: "Craft" },
      {
        type: "select",
        dataIndex: "tier",
        label: "Tier",
        getOptions: () => [
          { label: "No", value: 0 },
          { label: "Tier 2", value: 2 },
        ],
      },
    ]),
  ).toEqual([
    `${EQUIPMENT.HELM}, ${EQUIPMENT.LOWER}: Lv.0 → Lv.10 (Tier: No)`,
    `${EQUIPMENT.UPPER}: Lv.0 → Lv.10 (Craft, Tier: No)`,
    `${EQUIPMENT.GLOVE}: Lv.2 → Lv.5 (Tier: Tier 2)`,
  ]);
});

test("ranges use slider marks, falling back to +N", () => {
  const label = markLabel({ 0: "Don't have", 4: { label: "Lv.4" }, 5: {} });
  expect(describeRange(0, 4, label)).toBe("Don't have → Lv.4");
  expect(describeRange(2, 5, label)).toBe("+2 → +5");
});

test("selects and ticked toggles with text labels", () => {
  expect(
    describeSelects([
      {
        key: "v",
        label: "Version",
        value: "old",
        onChange: () => {},
        options: [
          { label: "New", value: "new" },
          { label: "Old", value: "old" },
        ],
      },
    ]),
  ).toEqual(["Version: Old"]);
  expect(
    describeToggles([
      { key: "a", label: "Include Craft mats", checked: true, onChange: () => {} },
      { key: "b", label: "Off", checked: false, onChange: () => {} },
    ]),
  ).toEqual(["Include Craft mats"]);
});

test("describeEnhanceGroups lists the rows with an amount", () => {
  expect(
    describeEnhanceGroups<{
      amt?: number | null;
      range?: [number, number] | null;
      craft?: boolean;
    }>(
      [
        {
          type: "Attack",
          listEnhance: [
            { amt: 2, range: [0, 10], craft: true },
            { amt: 0, range: [0, 5] },
            { amt: 1 },
          ],
        },
        { type: null, listEnhance: [{ amt: 3, range: [0, 1] }] },
      ],
      { name: "craft", label: "Craft" },
    ),
  ).toEqual(["Attack: 2× +0 → +10 (Craft)", "Attack: 1×"]);
});
