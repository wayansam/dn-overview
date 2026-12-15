// [Transcendence] Dreamy Dragon Jade against
// https://patchnote.dragonnest.com/sea/205/c/6
import {
  TranscendenceDJSkillMaterialTable,
  TranscendenceDJSkillStatTable,
} from "./SkillJadeData";

const sum = (key: "lowerFragment" | "higherFragment" | "gold") =>
  TranscendenceDJSkillMaterialTable.reduce((total, row) => total + row[key], 0);

test("+0 to +15 costs", () => {
  expect(TranscendenceDJSkillMaterialTable).toHaveLength(15);
  expect(sum("lowerFragment")).toBe(10100); // Ritual of Dreams
  expect(sum("higherFragment")).toBe(19); // Transcendent Reflux Stone
  expect(sum("gold")).toBe(15000);
  expect(
    TranscendenceDJSkillMaterialTable.slice(0, 5).every(
      (row) => row.higherFragment === 0,
    ),
  ).toBe(true);
});

test("Skill Final Damage and success rate per level", () => {
  expect(TranscendenceDJSkillStatTable).toHaveLength(16);
  expect(TranscendenceDJSkillStatTable[0]).toMatchObject({
    attackPercent: 300,
    successRate: 100,
  });
  expect(TranscendenceDJSkillStatTable[5].successRate).toBe(100);
  expect(TranscendenceDJSkillStatTable[6].successRate).toBe(50);
  expect(TranscendenceDJSkillStatTable[15]).toMatchObject({
    attackPercent: 5500,
    successRate: 2,
  });
});
