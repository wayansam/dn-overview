import { Table, Typography } from "antd";
import Collapse, { CollapseProps } from "antd/es/collapse";
import { useCallback, useMemo, useState } from "react";
import { CraftMaterialField } from "../../../components/CraftMaterialColumns";
import EquipmentCalculatorPanel from "../../../components/EquipmentCalculatorPanel";
import TodoSaveButton from "../../../components/TodoSaveButton";
import { ItemList } from "../../../components/ListingCard";
import MatsReferenceTables from "../../../components/MatsReferenceTables";
import StatReferenceTables from "../../../components/StatReferenceTables";
import { TAB_KEY } from "../../../constants/Common.constants";
import { EQUIPMENT } from "../../../constants/InGame.constants";
import {
  EmpressDragonEqEnhanceMaterialArmorTable,
  EmpressDragonEqEnhanceMaterialWeapTable,
  EmpressDragonSealCraft,
  EmpressDragonStatResetTable,
  EmpressDragonStatsGlovesTable,
  EmpressDragonStatsHelmTable,
  EmpressDragonStatsLowerTable,
  EmpressDragonStatsMainTable,
  EmpressDragonStatsSecondTable,
  EmpressDragonStatsShoesTable,
  EmpressDragonStatsUpperTable,
  dataEmpressCalculator,
} from "../../../data/equipment/EmpressDragonEqData";
import {
  useEquipmentAccumulator,
  useInvalidRange,
  useSelectionFlag,
} from "../../../hooks/useEquipmentCalculator";
import {
  useEffectUnlessLoaded,
  useTodoLoad,
} from "../../../hooks/useTodoCalculator";
import { BoneCalculator } from "../../../interface/Common.interface";
import { EmpressDragonEqEnhanceMaterial } from "../../../interface/Item.interface";
import { getSuccessRateTag, getTextEmpty } from "../../../utils/common.util";
import { buildRateSummary } from "../../../utils/rateSummary";
import {
  pickRows,
  readBoolean,
  readKeys,
  readNumber,
  restoreRows,
} from "../../../utils/todoState.util";

const { Text } = Typography;

type SelectedStats = Exclude<
  EQUIPMENT,
  EQUIPMENT.NECKLACE | EQUIPMENT.EARRING | EQUIPMENT.RING1 | EQUIPMENT.RING2
>;
type EquipmentExtraData = {
  [key in SelectedStats]?: {
    "Success Rate": Array<number | undefined>;
  };
};
interface ExtraData extends EquipmentExtraData {
  Jelly: number;
}
interface TableMaterialList {
  "Violet Gem": number;
  "Crimson Scale Fragment": number;
  "Dimensional Vestige": number;
  Gold: number;
}

const matsFields: CraftMaterialField<EmpressDragonEqEnhanceMaterial>[] = [
  { dataIndex: "violetGem", label: "Violet Gem", shortLabel: "(Violet Gem)" },
  { dataIndex: "dimVestige", label: "Dimensional Vestige", shortLabel: "(Vestige)" },
  { dataIndex: "gold", label: "Gold", shortLabel: "(g)" },
  { dataIndex: "jelly", label: "Jelly", shortLabel: "(Jelly)" },
  {
    dataIndex: "successRatePercent",
    label: "Success Rate",
    shortLabel: "(Success%)",
    tailText: "%",
  },
];

const EmpressDragonEqContent = () => {
  const loaded = useTodoLoad(TAB_KEY.eqEmpressDragon);
  const saved = loaded?.state ?? {};
  const [selectedRowKeys, setSelectedRowKeys] = useState<React.Key[]>(() =>
    readKeys(
      saved.selectedRowKeys,
      dataEmpressCalculator.map((it) => it.key)
    )
  );
  const [dataSource, setDataSource] = useState<BoneCalculator[]>(() =>
    restoreRows(saved.rows, dataEmpressCalculator, ["from", "to"])
  );
  const [selectFrom, setSelectFrom] = useState<number>(() =>
    readNumber(saved.from, 0, 0, 20)
  );
  const [selectTo, setSelectTo] = useState<number>(() =>
    readNumber(saved.to, 1, 0, 20)
  );
  const [checkedSeal, setCheckedSeal] = useState<boolean>(() =>
    readBoolean(saved.seal, false)
  );

  const invalidDtSrc = useInvalidRange(selectedRowKeys, dataSource);
  const warnDtSrc = useSelectionFlag(selectedRowKeys, dataSource, (row) => row.to > 3);
  const dangerDtSrc = useSelectionFlag(selectedRowKeys, dataSource, (row) => row.to > 5);

  useEffectUnlessLoaded(
    ([fromChanged, toChanged]) => {
      setDataSource((prev) =>
        prev.map((item) => ({
          ...item,
          from: fromChanged ? selectFrom : item.from,
          to: toChanged ? selectTo : item.to,
        }))
      );
    },
    [selectFrom, selectTo],
    !!loaded
  );

  const emptyEmpressDragonMats: { res1: TableMaterialList; res2: ExtraData } = {
    res1: {
      "Violet Gem": 0,
      "Crimson Scale Fragment": 0,
      "Dimensional Vestige": 0,
      Gold: 0,
    },
    res2: { Jelly: 0 },
  };

  const getEmpressDragonMatsTable = useCallback(
    (equipment: EQUIPMENT): EmpressDragonEqEnhanceMaterial[] => {
      switch (equipment) {
        case EQUIPMENT.HELM:
        case EQUIPMENT.UPPER:
        case EQUIPMENT.LOWER:
        case EQUIPMENT.GLOVE:
        case EQUIPMENT.SHOES:
          return EmpressDragonEqEnhanceMaterialArmorTable;

        case EQUIPMENT.MAIN_WEAPON:
        case EQUIPMENT.SECOND_WEAPON:
          return EmpressDragonEqEnhanceMaterialWeapTable;

        default:
          return [];
      }
    },
    []
  );

  const reduceEmpressDragonRow = useCallback(
    (
      acc: { res1: TableMaterialList; res2: ExtraData },
      slice: EmpressDragonEqEnhanceMaterial[],
      row: BoneCalculator
    ): { res1: TableMaterialList; res2: ExtraData } => {
      const res1 = { ...acc.res1 };
      const res2 = { ...acc.res2 };

      // One crafted seal to evolve this piece from Gold Dragon +15 or above.
      let violetGemTemp = checkedSeal ? EmpressDragonSealCraft.violetGem : 0;
      let crimsonScaleTemp = checkedSeal ? EmpressDragonSealCraft.crimsonScale : 0;
      let goldTemp = checkedSeal ? EmpressDragonSealCraft.gold : 0;
      let dimVestigeTemp = 0;
      let jellyTemp = 0;
      let srTemp: number[] = [];

      slice.forEach((slicedItem) => {
        violetGemTemp += slicedItem.violetGem;
        dimVestigeTemp += slicedItem.dimVestige;
        goldTemp += slicedItem.gold;
        jellyTemp += slicedItem.jelly ?? 0;
        srTemp.push(slicedItem.successRatePercent);
      });

      res1["Violet Gem"] += violetGemTemp;
      res1["Crimson Scale Fragment"] += crimsonScaleTemp;
      res1["Dimensional Vestige"] += dimVestigeTemp;
      res1.Gold += goldTemp;
      res2.Jelly += jellyTemp;

      const exData = {
        "Success Rate": srTemp,
      };
      switch (row.equipment) {
        case EQUIPMENT.HELM:
        case EQUIPMENT.UPPER:
        case EQUIPMENT.LOWER:
        case EQUIPMENT.GLOVE:
        case EQUIPMENT.SHOES:
        case EQUIPMENT.MAIN_WEAPON:
        case EQUIPMENT.SECOND_WEAPON:
          res2[row.equipment] = exData;
          break;

        default:
          break;
      }

      return { res1, res2 };
    },
    [checkedSeal]
  );

  const tableResource = useEquipmentAccumulator(
    selectedRowKeys,
    dataSource,
    invalidDtSrc,
    getEmpressDragonMatsTable,
    emptyEmpressDragonMats,
    reduceEmpressDragonRow
  );

  const extraInfo: ItemList[] = useMemo(() => {
    const { Jelly, ...perEquipmentRates } = tableResource.res2;
    return [
      { title: "Min. Jelly used", value: Jelly, format: true },
      ...buildRateSummary(perEquipmentRates, [
        { key: "Success Rate", title: "Success Rate", suffix: "%", tag: getSuccessRateTag },
      ]),
    ];
  }, [tableResource.res2]);

  const getCalculator = () => (
    <EquipmentCalculatorPanel
      selectedRowKeys={selectedRowKeys}
      setSelectedRowKeys={setSelectedRowKeys}
      dataSource={dataSource}
      setDataSource={setDataSource}
      invalid={invalidDtSrc}
      typeFilter={[
        { label: "Armor", keys: ["1", "2", "3", "4", "5"] },
        { label: "Weapon", keys: ["6", "7"] },
      ]}
      range={{
        from: selectFrom,
        to: selectTo,
        onFromChange: setSelectFrom,
        onToChange: setSelectTo,
        max: 20,
      }}
      toggles={[
        {
          key: "seal",
          label: "Include Seal craft",
          tooltip: `${EmpressDragonSealCraft.crimsonScale} Crimson Scale Fragment, ${EmpressDragonSealCraft.violetGem} Violet Gem, ${EmpressDragonSealCraft.gold.toLocaleString()} Gold per equipment`,
          checked: checkedSeal,
          onChange: setCheckedSeal,
        },
      ]}
      flags={[
        {
          show: warnDtSrc,
          message: "Above +3, the enhancement might fail.",
          type: "info",
        },
        {
          show: dangerDtSrc,
          message: "From +6, a failure can destroy the item unless Jelly is used.",
          type: "warning",
        },
      ]}
      mats={{ data: tableResource.res1, hideZero: true }}
      todo={
        <TodoSaveButton
          tabKey={TAB_KEY.eqEmpressDragon}
          loaded={loaded}
          materials={tableResource.res1}
          disabled={invalidDtSrc}
          state={{
            selectedRowKeys,
            rows: pickRows(dataSource, ["from", "to"]),
            from: selectFrom,
            to: selectTo,
            seal: checkedSeal,
          }}
        />
      }
      rateSummary={{ items: extraInfo }}
    />
  );

  // Pure reference data — memoized so it isn't rebuilt (and reconciled,
  // since antd's Collapse keeps inactive panels mounted) on every click in
  // the stateful "Calculate" panel.
  const statContent = useMemo(() => {
    const armorFlags = {
      phyMagAtkMinFlag: true,
      phyMagAtkMaxFlag: true,
      phyMagAtkPercentFlag: true,
      attAtkPercentFlag: true,
      defFlag: true,
      magdefFlag: true,
      hpFlag: true,
      hpPercentFlag: true,
      crtFlag: true,
    };
    const weaponFlags = {
      phyMagAtkMinFlag: true,
      phyMagAtkMaxFlag: true,
      phyMagAtkPercentFlag: true,
      attAtkPercentFlag: true,
      crtFlag: true,
      cdmFlag: true,
      fdFlag: true,
    };
    return (
      <>
        <Text>
          * Only the unenhanced (+0) stats are published so far. Set effects: 2
          pieces set skill, 5 pieces each Attribute ATK +10%, 7 pieces set
          skill (identical set skill effects do not stack).
        </Text>
        <StatReferenceTables
          entries={[
            {
              key: "1",
              label: "Helm",
              dataSource: EmpressDragonStatsHelmTable,
              flags: armorFlags,
            },
            {
              key: "2",
              label: "Upper",
              dataSource: EmpressDragonStatsUpperTable,
              flags: { ...armorFlags, fdFlag: true },
            },
            {
              key: "3",
              label: "Lower",
              dataSource: EmpressDragonStatsLowerTable,
              flags: { ...armorFlags, cdmFlag: true },
            },
            {
              key: "4",
              label: "Glove",
              dataSource: EmpressDragonStatsGlovesTable,
              flags: armorFlags,
            },
            {
              key: "5",
              label: "Shoes",
              dataSource: EmpressDragonStatsShoesTable,
              flags: { ...armorFlags, moveSpeedPercentFlag: true },
            },
            {
              key: "6",
              label: "Main",
              dataSource: EmpressDragonStatsMainTable,
              flags: weaponFlags,
            },
            {
              key: "7",
              label: "Second",
              dataSource: EmpressDragonStatsSecondTable,
              flags: weaponFlags,
            },
          ]}
        />
      </>
    );
  }, []);

  const matsContent = useMemo(() => (
    <MatsReferenceTables
      defaultActiveKey={"1"}
      entries={[
        {
          key: "1",
          label: "Note",
          content: (
            <div
              style={{
                display: "flex",
                flexDirection: "column",
              }}
            >
              <Text>
                * Evolving from Gold Dragon Equipment (+15 or above) with an
                Empress Dragon Seal decreases the enhancement level by 5, seal
                count and stats do not decrease.
              </Text>
              <Text>
                ** Empress Dragon Seal (Untradeable): Blacksmith, 100,000 Gold,
                25 Crimson Scale Fragment, 150 Violet Gem. The tradeable seal
                comes from the Stage 3 Empress Dragon Seal Pouch, and the Sharp
                Empress Dragon Seal (weapons only) from the Stage 2 first clear.
              </Text>
              <Text>
                * From +6 onward, a failed enhancement may destroy the item
                unless Jelly is used.
              </Text>
              <Text>
                * Violet Gem and Crimson Scale Fragment: every stage of Empress
                Dragon Nest.
              </Text>
            </div>
          ),
        },
        {
          key: "2",
          label: "Armor",
          dataSource: EmpressDragonEqEnhanceMaterialArmorTable,
          fields: matsFields,
        },
        {
          key: "3",
          label: "Weapon",
          dataSource: EmpressDragonEqEnhanceMaterialWeapTable,
          fields: matsFields,
        },
        {
          key: "4",
          label: "Stat Reset",
          content: (
            <Table
              size={"small"}
              rowKey="method"
              dataSource={EmpressDragonStatResetTable}
              columns={[
                { title: "Reset Method", dataIndex: "method" },
                { title: "Violet Gem", dataIndex: "violetGem" },
                {
                  title: "Gold",
                  render: (_, { gold }) => getTextEmpty({ txt: gold }),
                },
                {
                  title: "Pakiha's Mechanical Part (Armor)",
                  render: (_, { partsArmor }) => getTextEmpty({ txt: partsArmor }),
                },
                {
                  title: "Pakiha's Mechanical Part (Weapon)",
                  render: (_, { partsWeapon }) =>
                    getTextEmpty({ txt: partsWeapon }),
                },
              ]}
              pagination={false}
              bordered
            />
          ),
        },
      ]}
    />
  ), []);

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

export default EmpressDragonEqContent;
