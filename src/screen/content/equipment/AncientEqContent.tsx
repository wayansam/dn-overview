import { Collapse, CollapseProps, Table } from "antd";
import React, { useCallback, useState } from "react";
import { makeCraftMaterialColumns } from "../../../components/CraftMaterialColumns";
import EquipmentCalculatorPanel from "../../../components/EquipmentCalculatorPanel";
import TodoSaveButton from "../../../components/TodoSaveButton";
import { TAB_KEY } from "../../../constants/Common.constants";
import { EQUIPMENT } from "../../../constants/InGame.constants";
import {
  useEquipmentAccumulator,
  useInvalidRange,
  useSelectionFlag,
} from "../../../hooks/useEquipmentCalculator";
import {
  useEffectUnlessLoaded,
  useTodoLoad,
} from "../../../hooks/useTodoCalculator";
import { dataAncCalculator } from "../../../data/equipment/AncientCalculatorData";
import {
  AncientAccessoryCraftMaterialTable,
  AncientAccessoryCraftMaterialTableV2,
  AncientArmorCraftMaterialTable,
  AncientArmorCraftMaterialTableV2,
  AncientWeaponT2CraftMaterialTable,
  AncientWeaponT2CraftMaterialTableV2,
} from "../../../data/equipment/AncientData";
import { AncientCalculator } from "../../../interface/Common.interface";
import { AncientArmorCraftMaterial } from "../../../interface/Item.interface";
import {
  pickRows,
  readKeys,
  readNumber,
  readOption,
  restoreRows,
} from "../../../utils/todoState.util";

interface TableMaterialList {
  "Helm Fragment": number;
  "Upper Fragment": number;
  "Lower Fragment": number;
  "Gloves Fragment": number;
  "Shoes Fragment": number;
  "Otherworldly Ancient Weapon Fragment": number;
  "Unknown Ancient Accessory Fragment": number;
  "Ancient Knowledge": number;
  "Ancient Insignia": number;
  Gold: number;
}

const versionOpt = [
  {
    label: "New",
    value: "new",
  },
  {
    label: "Old",
    value: "old",
  },
];

const AncientEqContent = () => {
  const loaded = useTodoLoad(TAB_KEY.eqAncient);
  const saved = loaded?.state ?? {};
  const [selectedRowKeys, setSelectedRowKeys] = useState<React.Key[]>(() =>
    readKeys(
      saved.selectedRowKeys,
      dataAncCalculator.map((it) => it.key)
    )
  );
  const [dataSource, setDataSource] = useState<AncientCalculator[]>(() =>
    restoreRows(saved.rows, dataAncCalculator, ["from", "to"])
  );
  const [selectVersion, setSelectVersion] = useState<string>(() =>
    readOption(
      saved.version,
      versionOpt.map((it) => it.value),
      versionOpt[0].value
    )
  );
  const [selectFrom, setSelectFrom] = useState<number>(() =>
    readNumber(saved.from, 0, 0, 20)
  );
  const [selectTo, setSelectTo] = useState<number>(() =>
    readNumber(saved.to, 20, 0, 20)
  );

  const invalidDtSrc = useInvalidRange(selectedRowKeys, dataSource);

  const showWarningAcc = useSelectionFlag(
    selectedRowKeys,
    dataSource,
    (row) =>
      (row.equipment === EQUIPMENT.NECKLACE ||
        row.equipment === EQUIPMENT.EARRING ||
        row.equipment === EQUIPMENT.RING1 ||
        row.equipment === EQUIPMENT.RING2) &&
      (row.from > 10 || row.to > 10)
  );

  const getAncientMatsTable = useCallback(
    (equipment: EQUIPMENT): AncientArmorCraftMaterial[] => {
      switch (equipment) {
        case EQUIPMENT.HELM:
        case EQUIPMENT.UPPER:
        case EQUIPMENT.LOWER:
        case EQUIPMENT.GLOVE:
        case EQUIPMENT.SHOES:
          return selectVersion === versionOpt[0].value
            ? AncientArmorCraftMaterialTableV2
            : AncientArmorCraftMaterialTable;
        case EQUIPMENT.MAIN_WEAPON:
        case EQUIPMENT.SECOND_WEAPON:
          return selectVersion === versionOpt[0].value
            ? AncientWeaponT2CraftMaterialTableV2
            : AncientWeaponT2CraftMaterialTable;
        case EQUIPMENT.NECKLACE:
        case EQUIPMENT.EARRING:
        case EQUIPMENT.RING1:
        case EQUIPMENT.RING2:
          return selectVersion === versionOpt[0].value
            ? AncientAccessoryCraftMaterialTableV2
            : AncientAccessoryCraftMaterialTable;
        default:
          return [];
      }
    },
    [selectVersion]
  );

  const emptyAncientMats: TableMaterialList = {
    "Helm Fragment": 0,
    "Upper Fragment": 0,
    "Lower Fragment": 0,
    "Gloves Fragment": 0,
    "Shoes Fragment": 0,
    "Otherworldly Ancient Weapon Fragment": 0,
    "Unknown Ancient Accessory Fragment": 0,
    "Ancient Knowledge": 0,
    "Ancient Insignia": 0,
    Gold: 0,
  };

  const reduceAncientRow = useCallback(
    (
      acc: TableMaterialList,
      slice: AncientArmorCraftMaterial[],
      row: AncientCalculator
    ): TableMaterialList => {
      const next = { ...acc };

      let tempFragment = 0;
      let tempAncKnowledge = 0;
      let tempAncInsignia = 0;
      let tempGold = 0;

      slice.forEach((slicedItem) => {
        tempFragment += slicedItem.eqTypeFragment;
        tempAncKnowledge += slicedItem.ancKnowledge;
        tempAncInsignia += slicedItem.ancInsignia;
        tempGold += slicedItem.gold;
      });

      next["Ancient Knowledge"] += tempAncKnowledge;
      next["Ancient Insignia"] += tempAncInsignia;
      next.Gold += tempGold;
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
        case EQUIPMENT.MAIN_WEAPON:
        case EQUIPMENT.SECOND_WEAPON:
          next["Otherworldly Ancient Weapon Fragment"] += tempFragment;
          break;
        case EQUIPMENT.NECKLACE:
        case EQUIPMENT.EARRING:
        case EQUIPMENT.RING1:
        case EQUIPMENT.RING2:
          next["Unknown Ancient Accessory Fragment"] += tempFragment;
          break;

        default:
          break;
      }

      return next;
    },
    []
  );

  const tableResource = useEquipmentAccumulator(
    selectedRowKeys,
    dataSource,
    invalidDtSrc,
    getAncientMatsTable,
    emptyAncientMats,
    reduceAncientRow
  );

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

  const getCalculator = () => (
    <EquipmentCalculatorPanel
      selectedRowKeys={selectedRowKeys}
      setSelectedRowKeys={setSelectedRowKeys}
      dataSource={dataSource}
      setDataSource={setDataSource}
      customLabeling={(item) => `${item}`}
      invalid={invalidDtSrc}
      flags={[
        {
          show: showWarningAcc,
          message: "From +11 onward, your accessory might break",
          type: "warning",
        },
      ]}
      typeFilter={[
        { label: "Armor", keys: ["1", "2", "3", "4", "5"] },
        { label: "Weapon", keys: ["6", "7"] },
        { label: "Accessories", keys: ["8", "9", "10", "11"] },
      ]}
      range={{
        from: selectFrom,
        to: selectTo,
        onFromChange: setSelectFrom,
        onToChange: setSelectTo,
        max: 20,
        customLabeling: (item) => `${item}`,
      }}
      selects={[
        {
          key: "version",
          label: "Version",
          value: selectVersion,
          onChange: (val) => setSelectVersion(val as string),
          options: versionOpt,
        },
      ]}
      mats={{ data: tableResource }}
      todo={
        <TodoSaveButton
          tabKey={TAB_KEY.eqAncient}
          loaded={loaded}
          materials={tableResource}
          disabled={invalidDtSrc}
          state={{
            selectedRowKeys,
            rows: pickRows(dataSource, ["from", "to"]),
            version: selectVersion,
            from: selectFrom,
            to: selectTo,
          }}
        />
      }
    />
  );

  const ancKnowledgeInsigniaGoldFields = [
    { dataIndex: "ancKnowledge" as const, label: "A. Knowledge", shortLabel: "(Know)" },
    { dataIndex: "ancInsignia" as const, label: "A. Insignia", shortLabel: "(Ins)" },
    { dataIndex: "gold" as const, label: "Gold", shortLabel: "(g)" },
  ];

  const columnsArmor = makeCraftMaterialColumns<AncientArmorCraftMaterial>([
    { dataIndex: "eqTypeFragment", label: "Eq. Fragment", shortLabel: "(Fragment)" },
    ...ancKnowledgeInsigniaGoldFields,
  ]);
  const columnsWeapon = makeCraftMaterialColumns<AncientArmorCraftMaterial>([
    {
      dataIndex: "eqTypeFragment",
      label: "Otherworldly A. Weapon Fragment",
      shortLabel: "(Fragment)",
    },
    ...ancKnowledgeInsigniaGoldFields,
  ]);
  const columnsAccessory = makeCraftMaterialColumns<AncientArmorCraftMaterial>([
    {
      dataIndex: "eqTypeFragment",
      label: "Unknown Ancient Accessory Fragment",
      shortLabel: "(Fragment)",
    },
    ...ancKnowledgeInsigniaGoldFields,
  ]);
  const items: CollapseProps["items"] = [
    {
      key: "1",
      label: "Armor Craft Reference",
      children: (
        <div
          style={{ display: "flex", flexDirection: "row", flexWrap: "wrap" }}
        >
          <div style={{ marginRight: 10, marginBottom: 10 }}>
            <Table
              title={() => "New table"}
              rowKey="encLevel"
              size={"small"}
              dataSource={AncientArmorCraftMaterialTableV2}
              columns={columnsArmor}
              pagination={false}
              bordered
            />
          </div>
          <div style={{ marginRight: 10, marginBottom: 10 }}>
            <Table
              title={() => "Old table"}
              rowKey="encLevel"
              size={"small"}
              dataSource={AncientArmorCraftMaterialTable}
              columns={columnsArmor}
              pagination={false}
              bordered
            />
          </div>
        </div>
      ),
    },
    {
      key: "2",
      label: "Weapon Craft Reference",
      children: (
        <div
          style={{ display: "flex", flexDirection: "row", flexWrap: "wrap" }}
        >
          <div style={{ marginRight: 10, marginBottom: 10 }}>
            <Table
              title={() => "New table"}
              rowKey="encLevel"
              size={"small"}
              dataSource={AncientWeaponT2CraftMaterialTableV2}
              columns={columnsWeapon}
              pagination={false}
              bordered
            />
          </div>
          <div style={{ marginRight: 10, marginBottom: 10 }}>
            <Table
              title={() => "Old table"}
              rowKey="encLevel"
              size={"small"}
              dataSource={AncientWeaponT2CraftMaterialTable}
              columns={columnsWeapon}
              pagination={false}
              bordered
            />
          </div>
        </div>
      ),
    },
    {
      key: "3",
      label: "Accessories Craft Reference",
      children: (
        <div
          style={{ display: "flex", flexDirection: "row", flexWrap: "wrap" }}
        >
          <div style={{ marginRight: 10, marginBottom: 10 }}>
            <Table
              title={() => "New table"}
              rowKey="encLevel"
              size={"small"}
              dataSource={AncientAccessoryCraftMaterialTableV2}
              columns={columnsAccessory}
              pagination={false}
              bordered
            />
          </div>
          <div style={{ marginRight: 10, marginBottom: 10 }}>
            <Table
              title={() => "Old table"}
              rowKey="encLevel"
              size={"small"}
              dataSource={AncientAccessoryCraftMaterialTable}
              columns={columnsAccessory}
              pagination={false}
              bordered
            />
          </div>
        </div>
      ),
    },
    {
      key: "4",
      label: "Calculate",
      children: getCalculator(),
    },
  ];
  return (
    <div>
      <Collapse items={items} size="small" defaultActiveKey={["4"]} />
    </div>
  );
};

export default AncientEqContent;
