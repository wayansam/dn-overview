import Collapse, { CollapseProps } from "antd/es/collapse";
import Divider from "antd/es/divider";
import { useCallback, useMemo, useState } from "react";
import { CraftMaterialField } from "../../../components/CraftMaterialColumns";
import EquipmentCalculatorPanel from "../../../components/EquipmentCalculatorPanel";
import TodoSaveButton from "../../../components/TodoSaveButton";
import { BasicOpt, makeEquipmentSelectColumn } from "../../../components/EquipmentTable";
import MatsReferenceTables from "../../../components/MatsReferenceTables";
import StatReferenceTables from "../../../components/StatReferenceTables";
import { TAB_KEY } from "../../../constants/Common.constants";
import { EQUIPMENT } from "../../../constants/InGame.constants";
import {
  useEquipmentAccumulator,
  useEquipmentStatDiff,
  useSelectionFlag,
} from "../../../hooks/useEquipmentCalculator";
import {
  useEffectUnlessLoaded,
  useTodoLoad,
} from "../../../hooks/useTodoCalculator";
import {
  SpunGoldEqEnhanceMaterialArmorTable,
  SpunGoldEqEnhanceMaterialWeapTable,
  SpunGoldEvolverCraftArmorT1,
  SpunGoldEvolverCraftArmorT2,
  SpunGoldEvolverCraftWeapon,
  SpunGoldStatsGlovesTable,
  SpunGoldStatsHelmTable,
  SpunGoldStatsLowerTable,
  SpunGoldStatsMainTable,
  SpunGoldStatsSecondTable,
  SpunGoldStatsShoesTable,
  SpunGoldStatsUpperTable,
  SpunGoldT2EqEnhanceMaterialArmorTable,
  SpunGoldT2EqEnhanceMaterialWeapTable,
  SpunGoldT2StatsGlovesTable,
  SpunGoldT2StatsHelmTable,
  SpunGoldT2StatsLowerTable,
  SpunGoldT2StatsMainTable,
  SpunGoldT2StatsSecondTable,
  SpunGoldT2StatsShoesTable,
  SpunGoldT2StatsUpperTable,
  dataGoldSpunCalculator,
} from "../../../data/equipment/SpunGoldEqData";
import { CommonEquipmentCalculator } from "../../../interface/Common.interface";
import { SpunGoldEqEnhanceMaterial } from "../../../interface/Item.interface";
import { CommonItemStats } from "../../../interface/ItemStat.interface";
import {
  getResource,
  getSpunGoldT2RscTable,
} from "../../../utils/resource.util";
import {
  pickRows,
  readKeys,
  readNumber,
  readOption,
  restoreRows,
} from "../../../utils/todoState.util";

interface TableMaterialList {
  "Shattered Armor Crystal": number;
  "Shattered Weapon Crystal": number;
  "Foundation Stone": number;
  "Dim. Vestige": number;
  "Collapsed Dimension Energy": number;
  Gold: number;
}

// Spun Gold itself comes in two tiers: Tier 1 (+0 to +10) and Tier 2
// (+0 to +5, evolved from Tier 1 +10, v180). Not the same as the "Craft"
// column's Tier 1/Tier 2, which is the Ancient armor being converted.
const SPUN_TIERS = [1, 2] as const;
const spunTierOptions = [
  { label: "Tier 1 (+0 ~ +10)", value: 1 },
  { label: "Tier 2 (+0 ~ +5)", value: 2 },
];
const tierMax = (tier: number) => (tier === 2 ? 5 : 10);

const T2_FOOTER =
  "* Tier 2 evolution (a Tier 1 +10 piece + Collapsed Dimension Memories) is not counted: the patch note doesn't give the Memories amount.";

type SpunRow = CommonEquipmentCalculator<{ craft: number }>;
const withTierMax = (rows: SpunRow[], tier: number): SpunRow[] => {
  const max = tierMax(tier);
  return rows.map((row) => ({
    ...row,
    max,
    from: Math.min(row.from, max),
    to: Math.min(row.to, max),
  }));
};

const SpunOption: BasicOpt[] = [
  {
    key: [
      EQUIPMENT.HELM,
      EQUIPMENT.UPPER,
      EQUIPMENT.LOWER,
      EQUIPMENT.GLOVE,
      EQUIPMENT.SHOES,
    ],
    option: [
      { label: "No", value: 0 },
      { label: "Tier 1", value: 1 },
      { label: "Tier 2", value: 2 },
    ],
  },
  {
    key: [EQUIPMENT.MAIN_WEAPON, EQUIPMENT.SECOND_WEAPON],
    option: [
      { label: "No", value: 0 },
      { label: "Tier 2", value: 2 },
    ],
  },
];

const matsFields: CraftMaterialField<SpunGoldEqEnhanceMaterial>[] = [
  { dataIndex: "shatteredCrystal", label: "Shattered Crystal", shortLabel: "(crys)" },
  { dataIndex: "foundationStone", label: "Foundation Stone", shortLabel: "(stone)" },
  { dataIndex: "dimVestige", label: "Dim. Vestige", shortLabel: "(d.ves)" },
  { dataIndex: "gold", label: "Gold", shortLabel: "(g)" },
];

const matsT2Fields: CraftMaterialField<SpunGoldEqEnhanceMaterial>[] = [
  ...matsFields.slice(0, 3),
  { dataIndex: "dimEnergy", label: "Collapsed Dim. Energy", shortLabel: "(energy)" },
  matsFields[3],
];

const armorFlags = {
  phyMagAtkMinFlag: true,
  phyMagAtkMaxFlag: true,
  defFlag: true,
  magdefFlag: true,
  hpFlag: true,
  hpPercentFlag: true,
  phyMagAtkPercentFlag: true,
  crtFlag: true,
  attAtkPercentFlag: true,
};
const weaponFlags = {
  phyMagAtkMinFlag: true,
  phyMagAtkMaxFlag: true,
  phyMagAtkPercentFlag: true,
  crtFlag: true,
  cdmFlag: true,
  fdFlag: true,
};

const statEntries = (
  tables: CommonItemStats[][],
  moveSpeed: boolean
) =>
  [
    { label: "Helm", flags: armorFlags },
    { label: "Upper", flags: { ...armorFlags, fdFlag: true } },
    { label: "Lower", flags: { ...armorFlags, cdmFlag: true } },
    { label: "Glove", flags: armorFlags },
    {
      label: "Shoes",
      flags: { ...armorFlags, moveSpeedPercentFlag: moveSpeed },
    },
    { label: "Main", flags: weaponFlags },
    { label: "Second", flags: weaponFlags },
  ].map((entry, i) => ({
    key: `${i + 1}`,
    label: entry.label,
    dataSource: tables[i],
    flags: entry.flags,
  }));

const SpunGoldEqContent = () => {
  const loaded = useTodoLoad(TAB_KEY.eqSpunGold);
  const saved = loaded?.state ?? {};
  const [selectedRowKeys, setSelectedRowKeys] = useState<React.Key[]>(() =>
    readKeys(
      saved.selectedRowKeys,
      dataGoldSpunCalculator.map((it) => it.key)
    )
  );
  const [spunTier, setSpunTier] = useState<number>(() =>
    readOption(saved.spunTier, SPUN_TIERS, 1)
  );
  const isT2 = spunTier === 2;
  const [dataSource, setDataSource] = useState<SpunRow[]>(() =>
    withTierMax(
      restoreRows(saved.rows, dataGoldSpunCalculator, ["from", "to", "craft"]),
      spunTier
    )
  );
  const [selectFrom, setSelectFrom] = useState<number>(() =>
    readNumber(saved.from, 0, 0, tierMax(spunTier))
  );
  const [selectTo, setSelectTo] = useState<number>(() =>
    readNumber(saved.to, 0, 0, tierMax(spunTier))
  );

  const onTierChange = (tier: number) => {
    const max = tierMax(tier);
    setSpunTier(tier);
    setDataSource((prev) => withTierMax(prev, tier));
    setSelectFrom((prev) => Math.min(prev, max));
    setSelectTo((prev) => Math.min(prev, max));
  };
  const [selectCr, setSelectCr] = useState<number>(() =>
    readNumber(saved.craftTier, 0)
  );

  // From === To is allowed: that row skips enhancing (e.g. craft only).
  const invalidEnhanceSteps = useSelectionFlag(
    selectedRowKeys,
    dataSource,
    (row) => row.to < row.from
  );

  useEffectUnlessLoaded(
    ([fromChanged, toChanged, craftChanged]) => {
      const getCraftValue = (
        eq: EQUIPMENT,
        selected: number,
        current: number
      ) => {
        const craftOpt = SpunOption.find((it) => it.key.includes(eq));
        if (craftOpt) {
          const found = craftOpt?.option?.find((i) => i.value === selected);
          return found ? found.value : current;
        }
        return 0;
      };
      setDataSource((prev) =>
        prev.map((item) => ({
          ...item,
          from: fromChanged ? selectFrom : item.from,
          to: toChanged ? selectTo : item.to,
          craft: craftChanged
            ? getCraftValue(item.equipment, selectCr, item.craft)
            : item.craft,
        }))
      );
    },
    [selectFrom, selectTo, selectCr],
    !!loaded
  );

  const getSpunGoldMatsTable = useCallback(
    (equipment: EQUIPMENT): SpunGoldEqEnhanceMaterial[] => {
      switch (equipment) {
        case EQUIPMENT.HELM:
        case EQUIPMENT.UPPER:
        case EQUIPMENT.LOWER:
        case EQUIPMENT.GLOVE:
        case EQUIPMENT.SHOES:
          return isT2
            ? SpunGoldT2EqEnhanceMaterialArmorTable
            : SpunGoldEqEnhanceMaterialArmorTable;

        case EQUIPMENT.MAIN_WEAPON:
        case EQUIPMENT.SECOND_WEAPON:
          return isT2
            ? SpunGoldT2EqEnhanceMaterialWeapTable
            : SpunGoldEqEnhanceMaterialWeapTable;

        default:
          return [];
      }
    },
    [isT2]
  );

  const emptySpunGoldMats: TableMaterialList = {
    "Shattered Armor Crystal": 0,
    "Shattered Weapon Crystal": 0,
    "Foundation Stone": 0,
    "Dim. Vestige": 0,
    "Collapsed Dimension Energy": 0,
    Gold: 0,
  };

  const reduceSpunGoldRow = useCallback(
    (
      acc: TableMaterialList,
      slice: SpunGoldEqEnhanceMaterial[],
      row: CommonEquipmentCalculator<{ craft: number }>
    ): TableMaterialList => {
      const next = { ...acc };

      let tempCraft: SpunGoldEqEnhanceMaterial | undefined = undefined;
      // The craft column is for getting Tier 1; Tier 2 has no craft cost here.
      switch (isT2 ? undefined : row.equipment) {
        case EQUIPMENT.HELM:
        case EQUIPMENT.UPPER:
        case EQUIPMENT.LOWER:
        case EQUIPMENT.GLOVE:
        case EQUIPMENT.SHOES:
          if (row.craft === 1) {
            tempCraft = SpunGoldEvolverCraftArmorT1;
          }
          if (row.craft === 2) {
            tempCraft = SpunGoldEvolverCraftArmorT2;
          }
          break;

        case EQUIPMENT.MAIN_WEAPON:
        case EQUIPMENT.SECOND_WEAPON:
          if (row.craft === 2) {
            tempCraft = SpunGoldEvolverCraftWeapon;
          }
          break;

        default:
          break;
      }

      let shatteredCrystalTemp = tempCraft?.shatteredCrystal ?? 0;
      let foundationStoneTemp = tempCraft?.foundationStone ?? 0;
      let dimVestigeTemp = tempCraft?.dimVestige ?? 0;
      let goldTemp = tempCraft?.gold ?? 0;
      let dimEnergyTemp = 0;

      slice.forEach((slicedItem) => {
        shatteredCrystalTemp += slicedItem.shatteredCrystal;
        foundationStoneTemp += slicedItem.foundationStone;
        dimVestigeTemp += slicedItem.dimVestige;
        dimEnergyTemp += slicedItem.dimEnergy ?? 0;
        goldTemp += slicedItem.gold;
      });

      switch (row.equipment) {
        case EQUIPMENT.HELM:
        case EQUIPMENT.UPPER:
        case EQUIPMENT.LOWER:
        case EQUIPMENT.GLOVE:
        case EQUIPMENT.SHOES:
          next["Shattered Armor Crystal"] += shatteredCrystalTemp;
          break;

        case EQUIPMENT.MAIN_WEAPON:
        case EQUIPMENT.SECOND_WEAPON:
          next["Shattered Weapon Crystal"] += shatteredCrystalTemp;
          break;

        default:
          break;
      }

      next["Foundation Stone"] += foundationStoneTemp;
      next["Dim. Vestige"] += dimVestigeTemp;
      next["Collapsed Dimension Energy"] += dimEnergyTemp;
      next.Gold += goldTemp;

      return next;
    },
    [isT2]
  );

  const tableResource = useEquipmentAccumulator(
    selectedRowKeys,
    dataSource,
    invalidEnhanceSteps,
    getSpunGoldMatsTable,
    emptySpunGoldMats,
    reduceSpunGoldRow
  );

  const getSpunGoldStatsTable = useCallback(
    (equipment: EQUIPMENT) =>
      isT2
        ? getSpunGoldT2RscTable(equipment)
        : getResource(TAB_KEY.eqSpunGold, equipment),
    [isT2]
  );

  const statDif = useEquipmentStatDiff(
    selectedRowKeys,
    dataSource,
    invalidEnhanceSteps,
    getSpunGoldStatsTable
  );

  const getCalculator = () => (
    <EquipmentCalculatorPanel
      selectedRowKeys={selectedRowKeys}
      setSelectedRowKeys={setSelectedRowKeys}
      dataSource={dataSource}
      setDataSource={setDataSource}
      extraColumns={
        isT2
          ? []
          : [
              makeEquipmentSelectColumn<SpunRow>("craft", "Craft", SpunOption),
            ]
      }
      invalid={invalidEnhanceSteps}
      invalidMessage="To cannot be lower than From"
      allowSameRange
      typeFilter={[
        { label: "Armor", keys: ["1", "2", "3", "4", "5"] },
        { label: "Weapon", keys: ["6", "7"] },
      ]}
      range={{
        from: selectFrom,
        to: selectTo,
        onFromChange: setSelectFrom,
        onToChange: setSelectTo,
        max: tierMax(spunTier),
      }}
      selects={[
        {
          key: "spunTier",
          label: "Spun Gold",
          value: spunTier,
          onChange: (val) => onTierChange(val as number),
          options: spunTierOptions,
          width: 160,
        },
        ...(isT2
          ? []
          : [
              {
                key: "craft",
                label: "Craft",
                value: selectCr,
                onChange: (val: string | number) => setSelectCr(val as number),
                options: SpunOption[0].option,
              },
            ]),
      ]}
      mats={{
        data: tableResource,
        hideZero: true,
        footer: isT2 ? T2_FOOTER : undefined,
      }}
      todo={
        <TodoSaveButton
          tabKey={TAB_KEY.eqSpunGold}
          loaded={loaded}
          materials={tableResource}
          disabled={invalidEnhanceSteps}
          state={{
            selectedRowKeys,
            rows: pickRows(dataSource, ["from", "to", "craft"]),
            from: selectFrom,
            to: selectTo,
            craftTier: selectCr,
            spunTier,
          }}
        />
      }
      stats={{ statDif }}
      tradingHouse={{
        data: [{ name: "Dim. Vestige", amt: tableResource["Dim. Vestige"] }],
        additionalTotal: tableResource.Gold,
      }}
    />
  );

  // Pure reference data — memoized so it isn't rebuilt (and reconciled,
  // since antd's Collapse keeps inactive panels mounted) on every click in
  // the stateful "Calculate" panel.
  const statContent = useMemo(
    () => (
      <div>
        <Divider orientation="left">Tier 1</Divider>
        <StatReferenceTables
          entries={statEntries(
            [
              SpunGoldStatsHelmTable,
              SpunGoldStatsUpperTable,
              SpunGoldStatsLowerTable,
              SpunGoldStatsGlovesTable,
              SpunGoldStatsShoesTable,
              SpunGoldStatsMainTable,
              SpunGoldStatsSecondTable,
            ],
            true
          )}
        />
        <Divider orientation="left">Tier 2</Divider>
        <StatReferenceTables
          entries={statEntries(
            [
              SpunGoldT2StatsHelmTable,
              SpunGoldT2StatsUpperTable,
              SpunGoldT2StatsLowerTable,
              SpunGoldT2StatsGlovesTable,
              SpunGoldT2StatsShoesTable,
              SpunGoldT2StatsMainTable,
              SpunGoldT2StatsSecondTable,
            ],
            false
          )}
        />
      </div>
    ),
    []
  );

  const matsContent = useMemo(
    () => (
    <MatsReferenceTables
      entries={[
        {
          key: "1",
          label: "Armor",
          dataSource: SpunGoldEqEnhanceMaterialArmorTable,
          fields: matsFields,
        },
        {
          key: "2",
          label: "Weapon",
          dataSource: SpunGoldEqEnhanceMaterialWeapTable,
          fields: matsFields,
        },
        {
          key: "3",
          label: "Tier 2 Armor",
          dataSource: SpunGoldT2EqEnhanceMaterialArmorTable,
          fields: matsT2Fields,
          footer: T2_FOOTER,
        },
        {
          key: "4",
          label: "Tier 2 Weapon",
          dataSource: SpunGoldT2EqEnhanceMaterialWeapTable,
          fields: matsT2Fields,
          footer: T2_FOOTER,
        },
      ]}
    />
    ),
    []
  );

  const items: CollapseProps["items"] = [
    {
      key: "1",
      label: "Stats",
      children: statContent,
    },
    {
      key: "2",
      label: "Mats",
      children: matsContent,
    },
    {
      key: "3",
      label: "Calculate",
      children: getCalculator(),
    },
  ];
  return (
    <div>
      <Collapse items={items} size="small" defaultActiveKey={["3"]} />
    </div>
  );
};

export default SpunGoldEqContent;
