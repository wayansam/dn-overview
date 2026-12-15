import {
  BoneDragonEqEnhanceMaterialArmorTable,
  BoneDragonEqEnhanceMaterialWeapTable,
  BoneDragonEqTableVersions,
} from "../data/equipment/BoneDragonEqData";
import { AncientTableVersions } from "../data/equipment/AncientData";
import { GoldDragonEqTableVersions } from "../data/equipment/GoldDragonEqData";
import {
  applyLevelChanges,
  lastLevelBefore,
  latestVersion,
  pickVersion,
  versionOptions,
  versionValues,
} from "./tableVersion.util";

const versions = [
  { value: "v1", label: "1st release", data: "one" },
  { value: "v2", label: "Dec 2026", data: "two" },
];

describe("tableVersion.util", () => {
  test("options keep release order and the newest is the default", () => {
    expect(versionOptions(versions)).toEqual([
      { value: "v1", label: "1st release" },
      { value: "v2", label: "Dec 2026" },
    ]);
    expect(versionValues(versions)).toEqual(["v1", "v2"]);
    expect(latestVersion(versions)).toBe("v2");
  });

  test("pickVersion falls back to the newest for an unknown value", () => {
    expect(pickVersion(versions, "v1")).toBe("one");
    expect(pickVersion(versions, "gone")).toBe("two");
  });

  test("applyLevelChanges only touches the listed levels and copies rows", () => {
    const base = [
      { encLevel: 1, gold: 10 },
      { encLevel: 2, gold: 20 },
    ];
    const next = applyLevelChanges(base, { "2": { gold: 5 } });
    expect(next).toEqual([
      { encLevel: 1, gold: 10 },
      { encLevel: 2, gold: 5 },
    ]);
    expect(base[1].gold).toBe(20);
  });

  test("lastLevelBefore finds the last level before the first match", () => {
    const table = [
      { encLevel: "1", rate: 100 },
      { encLevel: "2", rate: 100 },
      { encLevel: "3", rate: 50 },
    ];
    expect(lastLevelBefore(table, (row) => row.rate < 100)).toBe(2);
    expect(lastLevelBefore(table, () => false)).toBe(3);
  });
});

// Spot checks against https://patchnote.dragonnest.com/sea/205/c/11
describe("patch 205 equipment tables", () => {
  test("Ancient keeps the values todos were saved with", () => {
    expect(versionValues(AncientTableVersions)).toEqual(["old", "new"]);
    expect(latestVersion(AncientTableVersions)).toBe("new");
  });

  const bone = pickVersion(
    BoneDragonEqTableVersions,
    latestVersion(BoneDragonEqTableVersions),
  );

  test("Bone Dragon v205 is the default and keeps +16 to +20", () => {
    expect(latestVersion(BoneDragonEqTableVersions)).toBe("v205");
    expect(bone.armor.slice(15)).toEqual(
      BoneDragonEqEnhanceMaterialArmorTable.slice(15),
    );
    expect(bone.weapon.slice(15)).toEqual(
      BoneDragonEqEnhanceMaterialWeapTable.slice(15),
    );
  });

  test("Bone Dragon v205 gold, rate and jelly", () => {
    expect(bone.weapon[0]).toMatchObject({ gold: 360, jelly: 0, successRatePercent: 100 });
    expect(bone.armor[3]).toMatchObject({ gold: 3840, successRatePercent: 100 });
    expect(bone.armor[5]).toMatchObject({ gold: 8680, jelly: 800, successRatePercent: 65 });
    expect(bone.weapon[9]).toMatchObject({ gold: 34160, jelly: 4100, successRatePercent: 15 });
    expect(bone.weapon[14]).toMatchObject({ gold: 76880, jelly: 5500, successRatePercent: 5 });
    expect(bone.armor[14]).toMatchObject({ gold: 54280, jelly: 3000 });
  });

  test("Gold Dragon v205 keeps the level on +7/+9/+11/+13 only", () => {
    const deduct = (rows: { encLevel: string; enhanceFailDeduction?: number }[]) =>
      rows.filter((row) => (row.enhanceFailDeduction ?? 0) > 0).map((row) => row.encLevel);
    const [original, current] = GoldDragonEqTableVersions;
    expect(deduct(current.data.armor)).toEqual(["15", "17", "19"]);
    expect(deduct(current.data.weapon)).toEqual(["15", "17", "19"]);
    expect(deduct(original.data.armor)).toEqual(["7", "9", "11", "13", "15", "17", "19"]);
  });
});
