import { Alert, Card, Slider, Space, Table, Typography } from "antd";
import { SliderMarks } from "antd/es/slider";
import { useMemo, useState } from "react";
import { TAB_KEY } from "../constants/Common.constants";
import { useAppSelector } from "../hooks";
import { useTodoLoad } from "../hooks/useTodoCalculator";
import { SkillJadeEnhanceMaterial } from "../interface/Item.interface";
import { SkillJadeStat } from "../interface/ItemStat.interface";
import { columnsResource } from "../utils/common.util";
import { describeRange } from "../utils/todoDetails.util";
import { readRange } from "../utils/todoState.util";
import { MaterialListHeader } from "./MaterialListTable";
import TodoSaveButton from "./TodoSaveButton";
import TradingHouseCalc from "./TradingHouseCalc";

const { Text } = Typography;

const style: React.CSSProperties = {
  display: "inline-block",
  height: 300,
  marginLeft: 20,
  marginRight: 50,
  marginTop: 10,
  marginBottom: 30,
};

// +11 onward might fail. No single orange reaches 4.5:1 on both the light
// and the dark background, so each theme gets its own.
const RISKY_MARK_COLOR = { light: "#d4380d", dark: "#ff7a45" };

const getMarks = (riskyColor: string): SliderMarks => ({
  0: "+0",
  5: "+5",
  10: "+10",
  ...Object.fromEntries(
    [11, 12, 13, 14, 15].map((level) => [
      level,
      { style: { color: riskyColor }, label: <strong>+{level}</strong> },
    ])
  ),
});

const FAIL_WARNING = "From +11 onward, the enhancement might fail";

const getStatDiff = (arr: SkillJadeStat[], min: number, max: number) => {
  const dt1 = arr.length > min ? arr[min] : undefined;
  const dt2 = arr.length > max ? arr[max] : undefined;
  if (!dt1 || !dt2) {
    return {
      encLevel: 0,
      attackPercent: 0,
      cooldownPercent: 0,
      successRate: 0,
    };
  }
  return {
    encLevel: 0,
    attackPercent: dt2.attackPercent - dt1.attackPercent,
    cooldownPercent: dt2.cooldownPercent - dt1.cooldownPercent,
    successRate: 0,
  };
};

const getChanceDiff = (
  arr: SkillJadeStat[],
  min: number,
  max: number
): number[] => {
  const dt1 = arr.length > min ? arr[min] : undefined;
  const dt2 = arr.length > max ? arr[max] : undefined;
  if (!dt1 || !dt2) {
    return [];
  }
  const temp: number[] = [];
  for (let a = Math.max(min + 1, 11); a <= max; a++) {
    temp.push(arr[a].successRate);
  }
  return temp;
};

interface SkillJadeCalcCompProps {
  matsTable: SkillJadeEnhanceMaterial[];
  statsTable: SkillJadeStat[];
  lFragName: string;
  hFragName: string;
  hideCD?: boolean;
  hideTH?: boolean;
  // Which jade this is in the Skill Jade tab's todos, e.g. "Dreamy Dragon Jade".
  todoSection: string;
}

const SkillJadeCalcComp = ({
  matsTable,
  statsTable,
  lFragName,
  hFragName,
  hideCD,
  hideTH,
  todoSection,
}: SkillJadeCalcCompProps) => {
  const loaded = useTodoLoad(TAB_KEY.jadeSkill, todoSection);
  const isDarkMode = useAppSelector((state) => state.UIState.isDarkMode);
  const riskyColor = RISKY_MARK_COLOR[isDarkMode ? "dark" : "light"];
  const marks = useMemo(() => getMarks(riskyColor), [riskyColor]);
  const [data, setData] = useState<number[]>(() =>
    readRange(loaded?.state.range, [0, 10], 0, 15)
  );

  const showWarning = useMemo(() => {
    return data.some((dt) => dt > 10);
  }, [data]);

  interface TableMaterialList {
    lFragName: number;
    hFragName: number;
    Gold: number;
  }

  const dataSource: TableMaterialList = useMemo(() => {
    const tempSlice = matsTable.slice(data[0], data[1]);
    let tempHFrag = 0;
    let tempLFrag = 0;
    let tempGold = 0;

    tempSlice.forEach((slicedItem) => {
      tempHFrag += slicedItem.higherFragment;
      tempLFrag += slicedItem.lowerFragment;
      tempGold += slicedItem.gold;
    });
    const temp: TableMaterialList = {
      lFragName: tempLFrag,
      hFragName: tempHFrag,
      Gold: tempGold,
    };
    return temp;
  }, [data, matsTable]);

  const statRange: SkillJadeStat = useMemo(() => {
    return getStatDiff(statsTable, data[0], data[1]);
  }, [data, statsTable]);

  const succRange = useMemo(() => {
    return getChanceDiff(statsTable, data[0], data[1]);
  }, [data, statsTable]);

  const onAfterChange = (value: number[]) => {
    setData(value);
  };

  const successComp = (arr: number[]) => {
    return arr.length > 0 ? (
      <>
        <Text>Succes rate from the smaller enhancement</Text>
        <Text>{arr.map((it) => `${it}%`).join(", ")}</Text>
      </>
    ) : (
      <></>
    );
  };
  const getKeyName = (s: string) => {
    switch (s) {
      case "lFragName":
        return lFragName;
      case "hFragName":
        return hFragName;
      default:
        return s;
    }
  };

  return (
    <div style={{ display: "flex", flexDirection: "row", flexWrap: "wrap" }}>
      <div>
        <div style={style}>
          <Slider
            vertical
            range
            marks={marks}
            defaultValue={data}
            max={15}
            min={0}
            onChangeComplete={onAfterChange}
            ariaLabelForHandle={["From", "To"]}
          />
        </div>
        {/* Explains the coloured marks; the warning only shows once the
            range reaches them. */}
        <Text
          type="secondary"
          // Narrower than the slider column (two short lines) and with the
          // same right margin, so it keeps clear of the panel beside it.
          style={{
            display: "block",
            maxWidth: 80,
            fontSize: 12,
            marginLeft: 20,
            marginRight: 50,
          }}
        >
          <strong style={{ color: riskyColor }}>
            +11 to +15
          </strong>{" "}
          might fail
        </Text>
      </div>
      <div>
        <MaterialListHeader
          extra={
            <TodoSaveButton
              tabKey={TAB_KEY.jadeSkill}
              section={todoSection}
              loaded={loaded}
              materials={{
                [lFragName]: dataSource.lFragName,
                [hFragName]: dataSource.hFragName,
                Gold: dataSource.Gold,
              }}
              state={{ range: data }}
              details={[describeRange(data[0], data[1])]}
              warnings={showWarning ? [FAIL_WARNING] : []}
            />
          }
        />
        {showWarning && (
          <div>
            <Alert
              banner
              message={FAIL_WARNING}
              type="warning"
            />
          </div>
        )}
        <Table
          size={"small"}
          rowKey="mats"
          dataSource={Object.entries(dataSource).map(([key, value]) => ({
            mats: getKeyName(key),
            amount: value,
          }))}
          columns={columnsResource}
          pagination={false}
          bordered
        />
        {statRange && (
          <div>
            <Card size="small" style={{ marginTop: 4 }}>
              <Space direction="vertical">
                <Text>ATK +{statRange.attackPercent}%</Text>
                {!hideCD && (
                  <Text>Cooldown Decrease {statRange.cooldownPercent}%</Text>
                )}
                {successComp(succRange)}
              </Space>
            </Card>
          </div>
        )}
      </div>

      {!hideTH && (
        <TradingHouseCalc
          data={[
            {
              name: lFragName,
              amt: dataSource.lFragName,
            },
            {
              name: hFragName,
              amt: dataSource.hFragName,
              useCustomAmt: true,
            },
          ]}
          additionalTotal={dataSource.Gold}
        />
      )}
    </div>
  );
};

export default SkillJadeCalcComp;
