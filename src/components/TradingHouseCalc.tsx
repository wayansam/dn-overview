import {
  Card,
  Divider,
  Flex,
  InputNumber,
  Typography,
  ProgressProps,
  Progress,
} from "antd";
import { useEffect, useMemo, useState } from "react";
const { Text } = Typography;

// A small caption above an input, so each number says what it is.
const Field = ({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) => (
  <Flex vertical gap={2}>
    <Text type="secondary" style={{ fontSize: 12 }}>
      {label}
    </Text>
    {children}
  </Flex>
);

const conicColors: ProgressProps["strokeColor"] = {
  "0%": "#ffccc7",
  "50%": "#ffe58f",
  "100%": "#87d068",
};

export interface CalcData {
  name: string;
  amt?: number;
  useCustomAmt?: boolean;
}
export interface CalcDataMapped extends CalcData {
  partialHave: number;
  price: number;
  customAmt: number;
}

interface TradingHouseCalcProps {
  customTitle?: string;
  data: CalcData[];
  additionalTotal?: number;
  disableFilter?: boolean;
  showProgress?: boolean;
  progressPercent?: number;
  copyFn?: (dt: CalcDataMapped[]) => void;
  additionalHeaderItem?: React.ReactNode;
}

const TradingHouseCalc = ({
  customTitle = "Buy from Trading House",
  data,
  additionalTotal = 0,
  disableFilter,
  showProgress,
  progressPercent,
  copyFn,
  additionalHeaderItem,
}: TradingHouseCalcProps) => {
  const [dt, setDt] = useState<CalcDataMapped[]>([]);

  useEffect(() => {
    setDt((prevDt) =>
      data.map((it) => {
        const found = prevDt.find((i) => i.name === it.name);
        return {
          ...it,
          price: found?.price ?? 0,
          partialHave: Math.min(found?.partialHave ?? 0, found?.amt ?? 0),
          customAmt: found?.customAmt ?? 0,
        };
      })
    );
  }, [data]);

  useEffect(() => {
    if (copyFn) {
      copyFn(dt);
    }
  }, [dt, copyFn]);

  const updateDt = (
    val: number | null,
    name: string,
    key: keyof CalcDataMapped
  ) => {
    const tempDt = dt.map((item) => {
      if (item.name !== name) {
        return item;
      }

      return {
        ...item,
        [key]: val ?? 0,
      };
    });
    setDt(tempDt);
  };

  const totalGold = useMemo(() => {
    const temp = dt.reduce((sum, a) => {
      const amt = a.useCustomAmt ? a.customAmt ?? 0 : a.amt ?? 0;
      return sum + (amt - a.partialHave) * a.price;
    }, 0);
    return temp + additionalTotal;
  }, [dt, additionalTotal]);

  return (
    <div style={{ flexGrow: 0.5 }}>
      <Divider orientation="left">{customTitle}</Divider>
      {showProgress && (
        // Padding on a wrapper, not margin on the full-width bar, so the
        // percentage at its end isn't pushed out and clipped.
        <div style={{ marginTop: 4, paddingInline: 8 }}>
          <Progress
            aria-label={`${customTitle} progress`}
            percent={progressPercent}
            strokeColor={conicColors}
          />
        </div>
      )}

      {additionalHeaderItem && (
        <div style={{ marginTop: 4, marginLeft: 8, marginRight: 8 }}>
          {additionalHeaderItem}
        </div>
      )}
      {dt
        .filter((item) => disableFilter || (item.amt && item.amt !== 0))
        .map((it) => {
          const toBuy = it.useCustomAmt
            ? it.customAmt
            : (it.amt ?? 0) - it.partialHave;
          return (
            <Card
              key={`th-calc-${it.name}`}
              size="small"
              style={{ marginTop: 4, marginLeft: 8, marginRight: 8 }}
            >
              <Flex justify="space-between" wrap gap={4}>
                <Text strong>{it.name}</Text>
                {!it.useCustomAmt && (
                  <Text type="secondary">
                    Need {(it.amt ?? 0).toLocaleString()}
                  </Text>
                )}
              </Flex>
              <Flex wrap gap="4px 12px" style={{ marginTop: 4 }}>
                {it.useCustomAmt ? (
                  <Field label="To buy">
                    <InputNumber
                      aria-label={`${it.name} amount to buy`}
                      min={0}
                      value={it.customAmt}
                      onChange={(val) => {
                        updateDt(val, it.name, "customAmt");
                      }}
                      style={{ width: 120 }}
                    />
                  </Field>
                ) : (
                  <Field label="Have">
                    <InputNumber
                      aria-label={`${it.name} you already have`}
                      min={0}
                      max={it.amt}
                      value={it.partialHave}
                      onChange={(val) => {
                        updateDt(val, it.name, "partialHave");
                      }}
                      style={{ width: 120 }}
                    />
                  </Field>
                )}
                <Field label="Price each">
                  <InputNumber
                    aria-label={`${it.name} price in gold`}
                    prefix="Gold"
                    min={0}
                    value={it.price}
                    onChange={(val) => {
                      updateDt(val, it.name, "price");
                    }}
                    style={{ width: 140 }}
                  />
                </Field>
              </Flex>
              <div style={{ marginTop: 4 }}>
                <Text
                  copyable={
                    it.useCustomAmt
                      ? false
                      : {
                          text: String(toBuy),
                          tooltips: ["Copy amount to buy", "Copied"],
                        }
                  }
                >
                  Buy {toBuy.toLocaleString()} ={" "}
                  <Text strong>{(toBuy * it.price).toLocaleString()} gold</Text>
                </Text>
              </div>
            </Card>
          );
        })}
      <div style={{ marginBottom: 4 }}>
        <Divider type="vertical" />
        <Text>
          Total gold needed: <Text strong>{totalGold.toLocaleString()}</Text>
        </Text>
      </div>
    </div>
  );
};

export default TradingHouseCalc;
