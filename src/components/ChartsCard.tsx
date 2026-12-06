import { Line } from "@ant-design/charts";
import { Card, Divider, Grid, Select } from "antd";
import { useEffect, useMemo } from "react";
import { EQUIPMENT } from "../constants/InGame.constants";
import { useAppSelector } from "../hooks";
import { getAllStatDesc } from "../utils/common.util";

const { useBreakpoint } = Grid;

export const CHARTS_OPT = {
  TOTAL: "total",
  STEP: "step",
};

const previewOpt = [
  { label: "by Total Change", value: CHARTS_OPT.TOTAL },
  { label: "by Step Difference", value: CHARTS_OPT.STEP },
];

export interface ChartItem {
  enhance: string;
  total: number;
  step: number;
  type: EQUIPMENT;
  // Absolute level index (e.g. the 0=Buy..19=Legend+7 scheme used by the
  // conversion screens) for this point. AntV's Line chart infers its
  // categorical x-axis order from first appearance in `data`, so without an
  // explicit sort here, ticking equipment/rows in a different order can
  // scramble the axis instead of leaving it in level order. Optional so
  // callers that don't have (or need) a meaningful level ordering can omit
  // it and keep whatever order they push points in.
  order?: number;
}
interface ChartsCardProps {
  title?: string;
  keyId?: string;
  data: Array<ChartItem>;
  statVal?: { label: string; value: string };
  setStatVal?: (s?: { label: string; value: string }) => void;
  statPrev?: { label: string; value: string };
  setStatPrev?: (s?: { label: string; value: string }) => void;
}

const ChartsCard = ({
  title,
  keyId,
  data,
  statVal,
  setStatVal,
  statPrev,
  setStatPrev,
}: ChartsCardProps) => {
  const screens = useBreakpoint();
  const isDarkMode = useAppSelector((state) => state.UIState.isDarkMode);

  const sortedData = useMemo(
    () =>
      data.every((it) => it.order !== undefined)
        ? [...data].sort((a, b) => (a.order as number) - (b.order as number))
        : data,
    [data]
  );

  const config = useMemo(
    () => ({
      data: sortedData,
      height: 500,
      xField: "enhance",
      yField:
        statPrev?.value === CHARTS_OPT.STEP
          ? CHARTS_OPT.STEP
          : CHARTS_OPT.TOTAL,
      point: {
        shapeField: "square",
        sizeField: 4,
      },
      interaction: {
        tooltip: {
          marker: false,
        },
      },
      style: {
        lineWidth: 2,
      },
      theme: { type: isDarkMode ? "dark" : "light" },
      colorField: "type",
    }),
    [sortedData, isDarkMode, statPrev]
  );

  const allDesc = useMemo(
    () =>
      Object.entries(getAllStatDesc())
        .map(([key, value]) => ({
          label: value.long,
          value: key,
        }))
        .filter((it) => it.label !== "-"),
    []
  );

  useEffect(() => {
    if (allDesc.length > 0) {
      const stat = allDesc[0];
      setStatVal?.(stat);
    }
    setStatPrev?.(previewOpt[0]);
  }, [allDesc, setStatVal, setStatPrev]);
  return (
    <div key={keyId} style={{ minWidth: screens?.xs ? 200 : 400 }}>
      {title && (
        <Divider key={`title-${keyId}`} orientation="left">
          {title}
        </Divider>
      )}
      <div style={{ marginBottom: 4 }}>
        Stat:
        <Divider type="vertical" />
        <Select
          aria-label="Chart stat"
          value={statVal?.label}
          style={{ width: 200 }}
          onChange={(val) => {
            const found = allDesc.find((it) => it.value === val);
            setStatVal?.(found);
          }}
          options={allDesc}
        />
      </div>
      <div style={{ marginBottom: 4 }}>
        Preview:
        <Divider type="vertical" />
        <Select
          aria-label="Chart preview"
          value={statPrev?.label}
          style={{ width: 200 }}
          onChange={(val) => {
            const found = previewOpt.find((it) => it.value === val);
            setStatPrev?.(found);
          }}
          options={previewOpt}
        />
      </div>
      <Card key={`card-${keyId}`} size="small" style={{ marginTop: 4 }}>
        <Line {...config} />
      </Card>
    </div>
  );
};

export default ChartsCard;
