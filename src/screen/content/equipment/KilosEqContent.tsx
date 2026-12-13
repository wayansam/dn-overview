import { Collapse, CollapseProps, Table } from "antd";
import { useCallback, useState } from "react";
import { makeCraftMaterialColumns } from "../../../components/CraftMaterialColumns";
import EquipmentCalculatorPanel from "../../../components/EquipmentCalculatorPanel";
import TodoSaveButton from "../../../components/TodoSaveButton";
import { TAB_KEY } from "../../../constants/Common.constants";
import { EQUIPMENT } from "../../../constants/InGame.constants";
import {
  useEquipmentAccumulator,
  useInvalidRange,
} from "../../../hooks/useEquipmentCalculator";
import {
  useEffectUnlessLoaded,
  useTodoLoad,
} from "../../../hooks/useTodoCalculator";
import { dataKilosCalculator } from "../../../data/equipment/KilosCalculatorData";
import {
  KilosT1ArmorCraftMaterial,
  KilosT1ArmorEnhanceMaterialTable,
  KilosT2ArmorEnhanceMaterialTable,
  NeedleOfIntelectCraftMaterial,
} from "../../../data/equipment/KilosData";
import { KilosCalculator } from "../../../interface/Common.interface";
import { KilosArmorCraftMaterial } from "../../../interface/Item.interface";
import {
  pickRows,
  readBoolean,
  readKeys,
  readNumber,
  restoreRows,
} from "../../../utils/todoState.util";

interface TableMaterialList {
  "Helm Fragment": number;
  "Upper Fragment": number;
  "Lower Fragment": number;
  "Gloves Fragment": number;
  "Shoes Fragment": number;
  "Joys & Sorrow of Kilos": number;
  "High Grade Joys & Sorrow of Kilos": number;
  "Thread of Intellect": number;
  Gold: number;
  "Needle of Intellect": number;
}

const getLabel = (item: number) => {
  return item <= 20 ? `Tier 1 +${item}` : `Tier 2 +${item - 20}`;
};

const ENHANCE_MAX =
  KilosT1ArmorEnhanceMaterialTable.length +
  KilosT2ArmorEnhanceMaterialTable.length;
// Row fields kept in a todo.
const ROW_FIELDS: (keyof KilosCalculator)[] = [
  "from",
  "to",
  "craft",
  "evoTier2",
];

const KilosEqContent = () => {
  const loaded = useTodoLoad(TAB_KEY.eqKilos);
  const saved = loaded?.state ?? {};
  const [selectedRowKeys, setSelectedRowKeys] = useState<React.Key[]>(() =>
    readKeys(
      saved.selectedRowKeys,
      dataKilosCalculator.map((it) => it.key)
    )
  );
  const [dataSource, setDataSource] = useState<KilosCalculator[]>(() =>
    restoreRows(saved.rows, dataKilosCalculator, ROW_FIELDS)
  );
  const [selectFrom, setSelectFrom] = useState<number>(() =>
    readNumber(saved.from, 0, 0, ENHANCE_MAX)
  );
  const [selectTo, setSelectTo] = useState<number>(() =>
    readNumber(saved.to, 20, 0, ENHANCE_MAX)
  );
  const [checkedChange, setCheckedChange] = useState(() =>
    readBoolean(saved.change, false)
  );
  const [checkedCraft, setCheckedCraft] = useState(() =>
    readBoolean(saved.craft, false)
  );
  const [checkedEvo, setCheckedEvo] = useState(() =>
    readBoolean(saved.evo, false)
  );

  const encTable = [
    ...KilosT1ArmorEnhanceMaterialTable,
    ...KilosT2ArmorEnhanceMaterialTable,
  ];

  const invalidDtSrc = useInvalidRange(selectedRowKeys, dataSource);

  const emptyKilosMats: TableMaterialList = {
    "Helm Fragment": 0,
    "Upper Fragment": 0,
    "Lower Fragment": 0,
    "Gloves Fragment": 0,
    "Shoes Fragment": 0,
    "Joys & Sorrow of Kilos": 0,
    "High Grade Joys & Sorrow of Kilos": 0,
    "Thread of Intellect": 0,
    Gold: 0,
    "Needle of Intellect": 0,
  };

  const getKilosMatsTable = useCallback(
    (equipment: EQUIPMENT): KilosArmorCraftMaterial[] => {
      switch (equipment) {
        case EQUIPMENT.HELM:
        case EQUIPMENT.UPPER:
        case EQUIPMENT.LOWER:
        case EQUIPMENT.GLOVE:
        case EQUIPMENT.SHOES:
          return encTable;

        default:
          return [];
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

  const reduceKilosRow = useCallback(
    (
      acc: TableMaterialList,
      slice: KilosArmorCraftMaterial[],
      row: KilosCalculator
    ): TableMaterialList => {
      const next = { ...acc };

      let tempFragment = 0;
      let tempJoySorrow = 0;
      let tempHGJoySorrow = 0;
      let tempThreadIntel = 0;
      let tempGold = 0;

      slice.forEach((slicedItem) => {
        tempFragment += slicedItem.eqTypeFragment;
        tempJoySorrow += slicedItem.joySorrow;
        tempHGJoySorrow += slicedItem.joySorrowHG;
        tempThreadIntel += slicedItem.threadIntelect;
        tempGold += slicedItem.gold;
      });

      if (row.craft) {
        tempFragment += KilosT1ArmorCraftMaterial.eqTypeFragment;
        tempThreadIntel += KilosT1ArmorCraftMaterial.threadIntelect;
        tempGold += KilosT1ArmorCraftMaterial.gold;
      }

      next["Joys & Sorrow of Kilos"] += tempJoySorrow;
      next["High Grade Joys & Sorrow of Kilos"] += tempHGJoySorrow;
      next["Thread of Intellect"] += tempThreadIntel;
      next.Gold += tempGold;
      next["Needle of Intellect"] += row.evoTier2 ? 1 : 0;

      switch (row.equipment) {
        case EQUIPMENT.HELM:
          next["Helm Fragment"] += tempFragment;
          break;
        case EQUIPMENT.UPPER:
          next["Upper Fragment"] += tempFragment;
          break;
        case EQUIPMENT.LOWER:
          next["Lower Fragment"] += tempFragment;
          break;
        case EQUIPMENT.GLOVE:
          next["Gloves Fragment"] += tempFragment;
          break;
        case EQUIPMENT.SHOES:
          next["Shoes Fragment"] += tempFragment;
          break;

        default:
          break;
      }

      return next;
    },
    []
  );

  const finalizeKilosMats = useCallback(
    (
      acc: TableMaterialList,
      ctx: { checkedChange: boolean }
    ): TableMaterialList => {
      if (!ctx.checkedChange) {
        return acc;
      }
      const next = { ...acc };
      next["Joys & Sorrow of Kilos"] +=
        next["Needle of Intellect"] * NeedleOfIntelectCraftMaterial.joySorrow;
      next["Thread of Intellect"] +=
        next["Needle of Intellect"] *
        NeedleOfIntelectCraftMaterial.threadIntelect;
      next.Gold +=
        next["Needle of Intellect"] * NeedleOfIntelectCraftMaterial.gold;
      next["Needle of Intellect"] = 0;
      return next;
    },
    []
  );

  const tableResource = useEquipmentAccumulator(
    selectedRowKeys,
    dataSource,
    invalidDtSrc,
    getKilosMatsTable,
    emptyKilosMats,
    reduceKilosRow,
    { checkedChange },
    finalizeKilosMats
  );

  useEffectUnlessLoaded(
    ([fromChanged, toChanged, craftChanged, evoTier2Changed]) => {
      setDataSource((prev) =>
        prev.map((item) => ({
          ...item,
          from: fromChanged ? selectFrom : item.from,
          to: toChanged ? selectTo : item.to,
          craft: craftChanged ? checkedCraft : item.craft,
          evoTier2: evoTier2Changed ? checkedEvo : item.evoTier2,
        }))
      );
    },
    [selectFrom, selectTo, checkedCraft, checkedEvo],
    !!loaded
  );

  const getCalculator = () => (
    <EquipmentCalculatorPanel
      selectedRowKeys={selectedRowKeys}
      setSelectedRowKeys={setSelectedRowKeys}
      dataSource={dataSource}
      setDataSource={setDataSource}
      customLabeling={getLabel}
      extraColumns={[
        { type: "switch", dataIndex: "craft", label: "Craft" },
        { type: "switch", dataIndex: "evoTier2", label: "Evo Tier 2" },
      ]}
      invalid={invalidDtSrc}
      range={{
        from: selectFrom,
        to: selectTo,
        onFromChange: setSelectFrom,
        onToChange: setSelectTo,
        max: encTable.length,
        customLabeling: getLabel,
      }}
      toggles={[
        {
          key: "craft",
          label: "Include Craft mats",
          checked: checkedCraft,
          onChange: setCheckedCraft,
        },
        {
          key: "evo",
          label: "Include Evo mats",
          checked: checkedEvo,
          onChange: setCheckedEvo,
        },
        {
          key: "change",
          label: "Change Needle to Craft mats",
          tooltip: "300 Joy&Sorrow, 2600 thread, 5k gold",
          checked: checkedChange,
          onChange: setCheckedChange,
        },
      ]}
      mats={{ data: tableResource }}
      todo={
        <TodoSaveButton
          tabKey={TAB_KEY.eqKilos}
          loaded={loaded}
          materials={tableResource}
          disabled={invalidDtSrc}
          state={{
            selectedRowKeys,
            rows: pickRows(dataSource, ROW_FIELDS),
            from: selectFrom,
            to: selectTo,
            craft: checkedCraft,
            evo: checkedEvo,
            change: checkedChange,
          }}
        />
      }
    />
  );

  const threadIntelectGoldFields = [
    { dataIndex: "threadIntelect" as const, label: "Thread of Intellect", shortLabel: "(Thr)" },
    { dataIndex: "gold" as const, label: "Gold", shortLabel: "(g)" },
  ];

  const columnsArmorT1 = makeCraftMaterialColumns<KilosArmorCraftMaterial>([
    { dataIndex: "eqTypeFragment", label: "Eq. Fragment", shortLabel: "(Fragment)" },
    { dataIndex: "joySorrow", label: "Joys & Sorrow", shortLabel: "(Joy)" },
    ...threadIntelectGoldFields,
  ]);

  const columnsArmorT2 = makeCraftMaterialColumns<KilosArmorCraftMaterial>([
    { dataIndex: "eqTypeFragment", label: "Eq. Fragment", shortLabel: "(Fragment)" },
    { dataIndex: "joySorrowHG", label: "HG Joys & Sorrow", shortLabel: "(HG Joy)" },
    ...threadIntelectGoldFields,
  ]);

  const items: CollapseProps["items"] = [
    {
      key: "1",
      label: "Armor Tier 1 Craft Reference",
      children: (
        <div style={{ display: "flex", flexDirection: "row" }}>
          <div style={{ width: 250, marginRight: 10 }}>
            <Table
              size={"small"}
              rowKey="encLevel"
              dataSource={KilosT1ArmorEnhanceMaterialTable}
              columns={columnsArmorT1}
              pagination={false}
              bordered
            />
          </div>
        </div>
      ),
    },
    {
      key: "2",
      label: "Armor Tier 2 Craft Reference",
      children: (
        <div style={{ display: "flex", flexDirection: "row" }}>
          <div style={{ width: 250, marginRight: 10 }}>
            <Table
              size={"small"}
              rowKey="encLevel"
              dataSource={KilosT2ArmorEnhanceMaterialTable}
              columns={columnsArmorT2}
              pagination={false}
              bordered
            />
          </div>
        </div>
      ),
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

export default KilosEqContent;
