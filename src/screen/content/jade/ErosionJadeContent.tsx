import { Collapse, CollapseProps } from "antd";
import { SliderMarks } from "antd/es/slider";
import Table, { ColumnsType } from "antd/es/table";
import { useCallback, useState } from "react";
import RangeCalculatorPanel from "../../../components/RangeCalculatorPanel";
import TodoSaveButton from "../../../components/TodoSaveButton";
import { TAB_KEY } from "../../../constants/Common.constants";
import { useRangeAccumulator } from "../../../hooks/useJadeCalculator";
import { useTodoLoad } from "../../../hooks/useTodoCalculator";
import {
  ErosionConquerorJadeMaterialTable,
  ErosionConquerorJadeT2MaterialTable,
} from "../../../data/jade/ErosionData";
import {
  ErosionConquerorJadeMaterial,
  ErosionConquerorT2Material,
} from "../../../interface/Item.interface";
import {
  readBoolean,
  readOption,
  readRange,
} from "../../../utils/todoState.util";

const marks: SliderMarks = {
  0: "+0",
  5: "+5",
  10: "+10",
  15: "+15",
  20: "+20",
};

interface ErosionConquerorTableMaterialList {
  "Erosion Fragment": number;
  "Gold Lotus Crown": number;
  Gold: number;
}

const emptyErosionMats: ErosionConquerorTableMaterialList = {
  "Erosion Fragment": 0,
  "Gold Lotus Crown": 0,
  Gold: 0,
};

interface ErosionConquerorT2MaterialList {
  "Concentrated Erosion Fragment": number;
  "Gold Lotus Crown": number;
  Gold: number;
  "Erosion Fragment"?: number;
}

const emptyErosionT2Mats: ErosionConquerorT2MaterialList = {
  "Concentrated Erosion Fragment": 0,
  "Gold Lotus Crown": 0,
  Gold: 0,
};

const JADE_TIERS = [1, 2] as const;
const tierOptions = [
  { label: "Tier 1", value: 1 },
  { label: "Tier 2", value: 2 },
];

const formatCount = (value: number) => value.toLocaleString();

const columnsT2Mats: ColumnsType<ErosionConquerorT2Material> = [
  {
    title: "Enhancement",
    dataIndex: "encLevel",
  },
  {
    title: (
      <div>
        <p>Concentrated Fragment</p>
        <p>Gold Lotus Crown</p>
        <p>Gold</p>
      </div>
    ),
    responsive: ["xs"],
    render: (_, { concentratedFragment, goldLotusCrown, gold, successRate }) => (
      <div>
        <p>{concentratedFragment.toLocaleString()}(Conc. Fragment)</p>
        <p>{goldLotusCrown.toLocaleString()}(Crown)</p>
        <p>{gold.toLocaleString()}(g)</p>
        {successRate !== undefined && <p>{successRate}% success</p>}
      </div>
    ),
  },
  {
    title: "Concentrated Fragment",
    dataIndex: "concentratedFragment",
    responsive: ["sm"],
    render: formatCount,
  },
  {
    title: "Gold Lotus Crown",
    dataIndex: "goldLotusCrown",
    responsive: ["sm"],
    render: formatCount,
  },
  {
    title: "Gold",
    dataIndex: "gold",
    responsive: ["sm"],
    render: formatCount,
  },
  {
    title: "Success",
    dataIndex: "successRate",
    responsive: ["sm"],
    render: (rate?: number) => (rate === undefined ? "-" : `${rate}%`),
  },
];

const T2_FOOTER =
  "* Every Tier 2 level can fail, and a failed attempt still uses up the materials. The table shows the cost of one attempt.";

// One attempt per level; failed attempts are not counted.
const reduceErosionT2Slice = (
  acc: ErosionConquerorT2MaterialList,
  slice: ErosionConquerorT2Material[]
): ErosionConquerorT2MaterialList => {
  const next = { ...acc };
  slice.forEach((slicedItem) => {
    next["Concentrated Erosion Fragment"] += slicedItem.concentratedFragment;
    next["Gold Lotus Crown"] += slicedItem.goldLotusCrown;
    next.Gold += slicedItem.gold;
  });
  return next;
};

const finalizeErosionT2Mats = (
  acc: ErosionConquerorT2MaterialList,
  ctx: { checkedTier: boolean }
): ErosionConquerorT2MaterialList =>
  ctx.checkedTier
    ? {
        ...acc,
        "Erosion Fragment": (acc["Erosion Fragment"] ?? 0) + 100,
        Gold: acc.Gold + 10000,
      }
    : acc;

const ErosionJadeContent = () => {
  const loaded = useTodoLoad(TAB_KEY.jadeErosion);
  const saved = loaded?.state ?? {};
  const [erosionData, setErosionData] = useState<[number, number]>(() =>
    readRange(saved.range, [0, 10], 0, 20)
  );
  const [checkedCraft, setCheckedCraft] = useState(() =>
    readBoolean(saved.craft, false)
  );
  const [checkedTier, setCheckedTier] = useState(() =>
    readBoolean(saved.tier, false)
  );
  const [jadeTier, setJadeTier] = useState<number>(() =>
    readOption(saved.grade, JADE_TIERS, 1)
  );
  const isT2 = jadeTier === 2;
  // Every Tier 2 level can fail (v81).
  const t2Enhancing = isT2 && erosionData[1] > erosionData[0];

  const columnsMats: ColumnsType<ErosionConquerorJadeMaterial> = [
    {
      title: "Enhancement",
      dataIndex: "encLevel",
    },
    {
      title: (
        <div>
          <p>Erosion Fragment</p>
          <p>Gold Lotus Crown</p>
          <p>Gold</p>
        </div>
      ),
      responsive: ["xs"],
      render: (_, { erosionFragment, goldLotusCrown, gold }) => (
        <div>
          <p>{erosionFragment.toLocaleString()}(Fragment)</p>
          <p>{goldLotusCrown.toLocaleString()}(Crown)</p>
          <p>{gold.toLocaleString()}(g)</p>
        </div>
      ),
    },
    {
      title: "Erosion Fragment",
      dataIndex: "erosionFragment",
      responsive: ["sm"],
      render: formatCount,
    },
    {
      title: "Gold Lotus Crown",
      dataIndex: "goldLotusCrown",
      responsive: ["sm"],
      render: formatCount,
    },
    {
      title: "Gold",
      dataIndex: "gold",
      responsive: ["sm"],
      render: formatCount,
    },
  ];

  const reduceErosionSlice = useCallback(
    (
      acc: ErosionConquerorTableMaterialList,
      slice: ErosionConquerorJadeMaterial[]
    ): ErosionConquerorTableMaterialList => {
      const next = { ...acc };
      slice.forEach((slicedItem) => {
        next["Erosion Fragment"] += slicedItem.erosionFragment;
        next["Gold Lotus Crown"] += slicedItem.goldLotusCrown;
        next.Gold += slicedItem.gold;
      });
      return next;
    },
    []
  );

  const finalizeErosionMats = useCallback(
    (
      acc: ErosionConquerorTableMaterialList,
      ctx: { checkedCraft: boolean; checkedTier: boolean }
    ): ErosionConquerorTableMaterialList => {
      const next = { ...acc };
      if (ctx.checkedCraft) {
        next["Erosion Fragment"] += 10;
        next.Gold += 10000;
      }
      if (ctx.checkedTier) {
        next["Erosion Fragment"] += 100;
        next.Gold += 10000;
      }
      return next;
    },
    []
  );

  const ancDataSource = useRangeAccumulator(
    erosionData,
    false,
    ErosionConquerorJadeMaterialTable,
    emptyErosionMats,
    reduceErosionSlice,
    { checkedCraft, checkedTier },
    finalizeErosionMats
  );

  const t2DataSource = useRangeAccumulator(
    erosionData,
    false,
    ErosionConquerorJadeT2MaterialTable,
    emptyErosionT2Mats,
    reduceErosionT2Slice,
    { checkedTier },
    finalizeErosionT2Mats
  );
  const matsData = isT2 ? t2DataSource : ancDataSource;

  const evolveToggle = {
    key: "tier",
    label: "Include Tier 2 evolve",
    tooltip: "+20 tier 1, 100 fragment, 10k gold",
    checked: checkedTier,
    onChange: setCheckedTier,
  };

  const getCalc = () => (
    <RangeCalculatorPanel
      rangeSlider={{
        value: erosionData,
        onChange: (value) => setErosionData(value as [number, number]),
        max: 20,
        marks,
      }}
      selects={[
        {
          key: "grade",
          label: "Jade Tier",
          value: jadeTier,
          onChange: (val) => setJadeTier(val as number),
          options: tierOptions,
        },
      ]}
      // Keeps Settings beside the slider when the Tier 2 warnings show.
      shrinkSettings
      flags={[
        {
          show: t2Enhancing,
          message:
            "Tier 2 enhancement can fail (15% down to 5% success), and a failed attempt still uses up the materials",
          type: "warning",
        },
        {
          show: t2Enhancing,
          message: "Mats assume no failed attempt",
          type: "info",
        },
      ]}
      toggles={
        isT2
          ? [evolveToggle]
          : [
              {
                key: "craft",
                label: "Include 1st shop Mats",
                tooltip: "10 fragment, 10k gold",
                checked: checkedCraft,
                onChange: setCheckedCraft,
              },
              evolveToggle,
            ]
      }
      mats={{ data: matsData, footer: isT2 ? T2_FOOTER : undefined }}
      todo={
        <TodoSaveButton
          tabKey={TAB_KEY.jadeErosion}
          loaded={loaded}
          materials={matsData}
          state={{
            range: erosionData,
            craft: checkedCraft,
            tier: checkedTier,
            grade: jadeTier,
          }}
        />
      }
    />
  );

  const items: CollapseProps["items"] = [
    {
      key: "1",
      label: "Erosion Conqueror Tier 1 Table",
      children: (
        <div style={{ display: "flex", flexDirection: "row" }}>
          <div style={{ width: 250, marginRight: 10 }}>
            <Table
              rowKey="encLevel"
              size={"small"}
              dataSource={ErosionConquerorJadeMaterialTable}
              columns={columnsMats}
              pagination={false}
              bordered
            />
          </div>
        </div>
      ),
    },
    {
      key: "3",
      label: "Erosion Conqueror Tier 2 Table",
      children: (
        <div style={{ width: 420, maxWidth: "100%" }}>
          <Table
            rowKey="encLevel"
            size={"small"}
            dataSource={ErosionConquerorJadeT2MaterialTable}
            columns={columnsT2Mats}
            pagination={false}
            bordered
            footer={() => T2_FOOTER}
          />
        </div>
      ),
    },
    {
      key: "2",
      label: "Erosion Conqueror Calculator",
      children: getCalc(),
    },
  ];
  return (
    <div>
      <Collapse items={items} size="small" defaultActiveKey={["2"]} />
    </div>
  );
};

export default ErosionJadeContent;
