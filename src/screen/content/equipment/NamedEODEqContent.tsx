import Collapse, { CollapseProps } from "antd/es/collapse";
import Table from "antd/es/table";
import { useCallback, useMemo, useState } from "react";
import { makeCraftMaterialColumns } from "../../../components/CraftMaterialColumns";
import EquipmentCalculatorPanel from "../../../components/EquipmentCalculatorPanel";
import TodoSaveButton from "../../../components/TodoSaveButton";
import StatReferenceTables from "../../../components/StatReferenceTables";
import { TAB_KEY } from "../../../constants/Common.constants";
import { EQUIPMENT } from "../../../constants/InGame.constants";
import {
  useEquipmentAccumulator,
  useEquipmentStatDiff,
  useInvalidRange,
} from "../../../hooks/useEquipmentCalculator";
import { useTodoLoad } from "../../../hooks/useTodoCalculator";
import {
  dataNamedEODCalculator,
  NamedEODMainStatTable,
  NamedEODMaterialTable,
  NamedEODSecondStatTable,
} from "../../../data/equipment/NamedEODData";
import { CommonEquipmentCalculator } from "../../../interface/Common.interface";
import { NamedEODMaterial } from "../../../interface/Item.interface";
import { getResource } from "../../../utils/resource.util";
import {
  pickRows,
  readBoolean,
  readKeys,
  restoreRows,
} from "../../../utils/todoState.util";

interface NamedEODTableMaterialList {
  "Guide Star": number;
  "Twilight Essence": number;
  Gold: number;
}

const NamedEODEqContent = () => {
  const loaded = useTodoLoad(TAB_KEY.eqNamedEOD);
  const saved = loaded?.state ?? {};
  const [selectedRowKeys, setSelectedRowKeys] = useState<React.Key[]>(() =>
    readKeys(
      saved.selectedRowKeys,
      dataNamedEODCalculator.map((it) => it.key)
    )
  );
  const [dataSource, setDataSource] = useState<CommonEquipmentCalculator[]>(() =>
    restoreRows(saved.rows, dataNamedEODCalculator, ["from", "to"])
  );
  const [checkedCraft, setCheckedCraft] = useState(() =>
    readBoolean(saved.craft, false)
  );

  const invalidDtSrc = useInvalidRange(selectedRowKeys, dataSource);

  const getNamedEODMatsTable = useCallback(
    (): NamedEODMaterial[] => NamedEODMaterialTable,
    []
  );

  const emptyNamedEODMats: NamedEODTableMaterialList = {
    "Guide Star": 0,
    "Twilight Essence": 0,
    Gold: 0,
  };

  const reduceNamedEODRow = useCallback(
    (
      acc: NamedEODTableMaterialList,
      slice: NamedEODMaterial[]
    ): NamedEODTableMaterialList => {
      const next = { ...acc };
      slice.forEach((slicedItem) => {
        next["Guide Star"] += slicedItem.guideStar;
        next["Twilight Essence"] += slicedItem.twilightEssence;
        next.Gold += slicedItem.gold;
      });
      if (checkedCraft) {
        next["Guide Star"] += 10;
        next["Twilight Essence"] += 80;
        next.Gold += 25;
      }
      return next;
    },
    [checkedCraft]
  );

  const tableResource = useEquipmentAccumulator(
    selectedRowKeys,
    dataSource,
    invalidDtSrc,
    getNamedEODMatsTable,
    emptyNamedEODMats,
    reduceNamedEODRow
  );

  const getNamedEODStatsTable = useCallback(
    (equipment: EQUIPMENT) => getResource(TAB_KEY.eqNamedEOD, equipment),
    []
  );

  const statDif = useEquipmentStatDiff(
    selectedRowKeys,
    dataSource,
    invalidDtSrc,
    getNamedEODStatsTable
  );

  // Pure reference data — memoized so it isn't rebuilt (and reconciled,
  // since antd's Collapse keeps inactive panels mounted) on every click in
  // the stateful "Calculate" panel.
  const statContent = useMemo(() => {
    const flags = {
      phyMagAtkMinFlag: true,
      phyMagAtkMaxFlag: true,
      phyMagAtkPercentFlag: true,
      crtFlag: true,
      cdmFlag: true,
    };
    return (
      <StatReferenceTables
        entries={[
          {
            key: "1",
            label: "Main Weapon",
            dataSource: NamedEODMainStatTable,
            flags,
          },
          {
            key: "2",
            label: "Second Weapon",
            dataSource: NamedEODSecondStatTable,
            flags,
          },
        ]}
      />
    );
  }, []);

  const matsContent = useMemo(() => {
    const columnsMats = makeCraftMaterialColumns<NamedEODMaterial>([
      { dataIndex: "guideStar", label: "Guide Star", shortLabel: "(gs)" },
      {
        dataIndex: "twilightEssence",
        label: "Twilight Essence",
        shortLabel: "(ess)",
      },
      { dataIndex: "gold", label: "Gold", shortLabel: "(g)" },
    ]);
    return (
      <div style={{ display: "flex", flexDirection: "row" }}>
        <div style={{ width: 250, marginRight: 10 }}>
          <Table
            size={"small"}
            rowKey="encLevel"
            dataSource={NamedEODMaterialTable}
            columns={columnsMats}
            pagination={false}
            bordered
          />
        </div>
      </div>
    );
  }, []);

  const getCalculator = () => (
    <EquipmentCalculatorPanel
      selectedRowKeys={selectedRowKeys}
      setSelectedRowKeys={setSelectedRowKeys}
      dataSource={dataSource}
      setDataSource={setDataSource}
      invalid={invalidDtSrc}
      toggles={[
        {
          key: "craft",
          label: "Include Craft Mats",
          tooltip: "10 guide star, 80 Twilight Essence, 25 gold per weapon",
          checked: checkedCraft,
          onChange: setCheckedCraft,
        },
      ]}
      mats={{ data: tableResource }}
      todo={
        <TodoSaveButton
          tabKey={TAB_KEY.eqNamedEOD}
          loaded={loaded}
          materials={tableResource}
          disabled={invalidDtSrc}
          state={{
            selectedRowKeys,
            rows: pickRows(dataSource, ["from", "to"]),
            craft: checkedCraft,
          }}
        />
      }
      stats={{ statDif }}
    />
  );

  const items: CollapseProps["items"] = [
    {
      key: "1",
      label: "Stats - Named EOD",
      children: statContent,
    },
    {
      key: "2",
      label: "Mats - Named EOD",
      children: matsContent,
    },
    {
      key: "3",
      label: "Calculate - Named EOD",
      children: getCalculator(),
    },
  ];
  return (
    <div>
      <Collapse items={items} size="small" defaultActiveKey={["3"]} />
    </div>
  );
};

export default NamedEODEqContent;
