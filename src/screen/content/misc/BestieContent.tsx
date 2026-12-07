import {
  Alert,
  Button,
  Card,
  Collapse,
  CollapseProps,
  Divider,
  Form,
  Grid,
  Radio,
  Select,
  Space,
  Typography,
} from "antd";
import FormRadioGroup from "../../../components/FormRadioGroup";
import { isEnhanceListUntouched } from "../../../hooks/useJadeCalculator";
import { CloseOutlined } from "@ant-design/icons";
import React, { useEffect, useMemo, useState } from "react";
import {
  BestieGrowthTableMats,
  BestieMountP2TableStats,
  BestieMountV1TableStats,
  BestieMountV2TableStats,
  BestieP2GrowthTableMats,
  BestieSpiritP2TableStats,
  BestieSpiritV1TableStats,
  BestieSpiritV2TableStats,
} from "../../../data/misc/BestieCalculatorData";
import { CommonItemStats } from "../../../interface/ItemStat.interface";
import { EmptyCommonnStat, TAB_KEY } from "../../../constants/Common.constants";
import {
  combineEqStats,
  getComparedData,
  getStatDif,
} from "../../../utils/common.util";
import CustomSlider from "../../../components/CustomSlider";
import { BESTIE_TYPE } from "../../../constants/InGame.constants";
import ListingCard from "../../../components/ListingCard";
import MaterialListTable from "../../../components/MaterialListTable";
import MatsReferenceTables from "../../../components/MatsReferenceTables";
import StatReferenceTables from "../../../components/StatReferenceTables";
import TodoSaveButton from "../../../components/TodoSaveButton";
import { useTodoLoad } from "../../../hooks/useTodoCalculator";
import { describeRange } from "../../../utils/todoDetails.util";
import {
  readEnhanceGroups,
  readOption,
} from "../../../utils/todoState.util";
const { Text } = Typography;
const { useBreakpoint } = Grid;

interface FormEnhance {
  type: BESTIE_TYPE | null;
  listEnhance: Array<{
    range?: [number, number] | null;
    version: string;
  }> | null;
}

// v1..v4: the four stars on Page 1 of the Bestie Star Album (Lv 1 to 30).
// p2v1, p2v2: the two stars on Page 2 (v184, v202; Lv 1 to 10).
const BestieVersion = ["v1", "v2", "v3", "v4", "p2v1", "p2v2"];
const versionLabel = (version: string) =>
  version.startsWith("p2")
    ? `P2 ${version.slice(2).toUpperCase()}`
    : version.toUpperCase();
const isPage2 = (version?: string | null) => !!version?.startsWith("p2");
const PAGE1_MAX = 30;
const PAGE2_MAX = 10;
const page1Marks = { 0: "+0", 10: "+10", 20: "+20", 30: "+30" };
const page2Marks = { 0: "+0", 5: "+5", 10: "+10" };

interface GrowthMaterialList {
  "Faded Bestie Star": number;
  "Shining Bestie Star": number;
  "Unbeatable Bestie Star": number;
  "Brilliant Bestie Star": number;
  "Unbeatable Bestie Star (Page 2)": number;
}

// Growth uses one star type, so a todo counts only the one picked.
const STAR_TYPES = [
  "Faded Bestie Star",
  "Shining Bestie Star",
  "Unbeatable Bestie Star",
] as const;
// Page 2 grows with Brilliant or Unbeatable instead.
const P2_STAR_TYPES = [
  "Brilliant Bestie Star",
  "Unbeatable Bestie Star",
] as const;

const GROWTH_FOOTER =
  "* Growth uses only one Bestie Star type, same for both Mount & Spirit: Faded, Shining or Unbeatable on Page 1; Brilliant or Unbeatable on Page 2";

type GrowItems = Array<FormEnhance> | undefined;

// One row shape for the Page 1 and Page 2 reference tables.
type BestieMatsRow = {
  encLevel: string;
  faded?: number;
  shining?: number;
  brilliant?: number;
  unbeatable: number;
};

// Page 2 stars stop at Lv 10, so a range picked on a Page 1 version (or
// restored from an old todo) is cut down to fit.
const clampPage2Range = (items: GrowItems) =>
  items?.map((group) =>
    group?.listEnhance
      ? {
          ...group,
          listEnhance: group.listEnhance.map((item) =>
            item && isPage2(item.version) && item.range
              ? {
                  ...item,
                  range: [
                    Math.min(item.range[0], PAGE2_MAX),
                    Math.min(item.range[1], PAGE2_MAX),
                  ] as [number, number],
                }
              : item
          ),
        }
      : group
  );

interface GrowthTableRes {
  growthData?: GrowthMaterialList;
  statsData?: CommonItemStats;
  errorDt?: string[];
}

const mountFlags = {
  phyMagAtkFlag: true,
  phyMagAtkPercentFlag: true,
  attAtkPercentFlag: true,
  crtFlag: true,
  cdmFlag: true,
  fdFlag: true,
  moveSpeedPercentFlag: true,
};
const spiritFlags = {
  phyMagAtkFlag: true,
  phyMagAtkPercentFlag: true,
  attAtkPercentFlag: true,
  fdFlag: true,
  hpFlag: true,
  hpPercentFlag: true,
};

const BestieContent = () => {
  const screens = useBreakpoint();
  const [formEnhance] = Form.useForm<{ items: Array<FormEnhance> }>();
  const loaded = useTodoLoad(TAB_KEY.miscBestie);
  const [initialItems] = useState(() =>
    clampPage2Range(
      readEnhanceGroups<NonNullable<FormEnhance["listEnhance"]>[number]>(
        loaded?.state.items,
        {
          types: Object.values(BESTIE_TYPE),
          rangeMax: PAGE1_MAX,
          amountMax: 0,
          choices: { version: BestieVersion },
        }
      ) as GrowItems
    )
  );
  // The form's values, kept for Save to Todo.
  const [growItems, setGrowItems] = useState(initialItems);
  const [todoStar, setTodoStar] = useState<string>(() =>
    readOption<string>(loaded?.state.star, STAR_TYPES, STAR_TYPES[0])
  );
  const [todoStarP2, setTodoStarP2] = useState<string>(() =>
    readOption<string>(loaded?.state.starP2, P2_STAR_TYPES, P2_STAR_TYPES[0])
  );
  const [enhanceDataSource, setEnhanceDataSource] = useState<GrowthTableRes>(
    {}
  );

  // Pure reference data — memoized so it isn't rebuilt (and reconciled,
  // since antd's Collapse keeps inactive panels mounted) on every keystroke
  // in the stateful "Grow" form below.
  const statsContent = useMemo(
    () => (
      <div style={{ display: "flex", flexDirection: "row", flexWrap: "wrap" }}>
        <Divider orientation="left">Mount</Divider>
        <StatReferenceTables
          entries={[
            {
              key: "1",
              label: "1st",
              dataSource: BestieMountV1TableStats,
              flags: mountFlags,
            },
            {
              key: "2",
              label: "2nd, 3rd & 4th",
              dataSource: BestieMountV2TableStats,
              flags: mountFlags,
            },
            {
              key: "3",
              label: "Page 2 (1st & 2nd)",
              dataSource: BestieMountP2TableStats,
              flags: { ...mountFlags, moveSpeedPercentFlag: false },
            },
          ]}
        />

        <Divider orientation="left">Spirit</Divider>
        <StatReferenceTables
          entries={[
            {
              key: "1",
              label: "1st",
              dataSource: BestieSpiritV1TableStats,
              flags: spiritFlags,
            },
            {
              key: "2",
              label: "2nd, 3rd & 4th",
              dataSource: BestieSpiritV2TableStats,
              flags: spiritFlags,
            },
            {
              key: "3",
              label: "Page 2 (1st & 2nd)",
              dataSource: BestieSpiritP2TableStats,
              flags: spiritFlags,
            },
          ]}
        />
      </div>
    ),
    []
  );

  const matsContent = useMemo(
    () => (
      <MatsReferenceTables<BestieMatsRow>
        entries={[
          {
            key: "1",
            label: "Bestie Star Growth",
            dataSource: BestieGrowthTableMats,
            fields: [
              { dataIndex: "faded", label: "Faded", shortLabel: "(Faded)" },
              { dataIndex: "shining", label: "Shining", shortLabel: "(Shining)" },
              {
                dataIndex: "unbeatable",
                label: "Unbeatable",
                shortLabel: "(Unbeatable)",
              },
            ],
            footer:
              "* Page 1 stars. Growth only use one of the Bestie Star type, same for both Mount & Spirit",
          },
          {
            key: "2",
            label: "Bestie Star Growth (Page 2)",
            dataSource: BestieP2GrowthTableMats,
            fields: [
              {
                dataIndex: "brilliant",
                label: "Brilliant",
                shortLabel: "(Brilliant)",
              },
              {
                dataIndex: "unbeatable",
                label: "Unbeatable",
                shortLabel: "(Unbeatable)",
              },
            ],
            footer:
              "* Page 2 stars (Lv 1 to 10). Growth uses Brilliant or Unbeatable Bestie Stars",
          },
        ]}
      />
    ),
    []
  );

  const calcEnhanceDataSource = (temp: Array<FormEnhance>) => {
    if (!temp || !Array.isArray(temp) || temp.length < 1) {
      return { errorDt: ["Empty List"] };
    }

    // mats
    let tempFaded = 0;
    let tempShining = 0;
    let tempUnbeat = 0;
    let tempBrilliant = 0;
    let tempUnbeatP2 = 0;

    // stats
    let statsAcc: CommonItemStats = { ...EmptyCommonnStat };

    let errorMsg: string[] = [];

    temp.forEach((enhItem, idx) => {
      if (!enhItem || (!enhItem?.type && !enhItem?.listEnhance)) {
        // Untouched: nothing to calculate yet, not an error (see
        // isEnhanceListUntouched).
        return;
      } else if (
        enhItem?.type &&
        enhItem?.listEnhance &&
        enhItem?.listEnhance.length > 0
      ) {
        enhItem?.listEnhance.forEach((item, i) => {
          if (!item || (!item?.version && !item?.range)) {
            errorMsg.push(
              `Nothing to calculate on Grow ${idx + 1} list ${i + 1}`
            );
          } else if (item?.version && item?.range) {
            const isMount = enhItem?.type === BESTIE_TYPE.MNT;

            // mats
            if (isPage2(item.version)) {
              BestieP2GrowthTableMats.slice(
                item.range[0],
                item.range[1]
              ).forEach((slicedItem) => {
                tempBrilliant += slicedItem.brilliant;
                tempUnbeatP2 += slicedItem.unbeatable;
              });
            } else {
              BestieGrowthTableMats.slice(
                item.range[0],
                item.range[1]
              ).forEach((slicedItem) => {
                tempFaded += slicedItem.faded;
                tempShining += slicedItem.shining;
                tempUnbeat += slicedItem.unbeatable;
              });
            }

            // stats
            let tempArrStats: CommonItemStats[] = [];

            switch (item?.version) {
              case BestieVersion[0]:
                tempArrStats = isMount
                  ? BestieMountV1TableStats
                  : BestieSpiritV1TableStats;
                break;
              case BestieVersion[1]:
              case BestieVersion[2]:
              case BestieVersion[3]:
                tempArrStats = isMount
                  ? BestieMountV2TableStats
                  : BestieSpiritV2TableStats;
                break;
              case BestieVersion[4]:
              case BestieVersion[5]:
                tempArrStats = isMount
                  ? BestieMountP2TableStats
                  : BestieSpiritP2TableStats;
                break;

              default:
                break;
            }

            const { dt1, dt2 } = getComparedData(
              tempArrStats,
              item.range[0],
              item.range[1]
            );
            if (dt2) {
              const dt = dt1 ? combineEqStats(dt2, dt1, "minus") : dt2;
              statsAcc = combineEqStats(statsAcc, dt, "add");
            }
          } else {
            let emsg = "";
            if (!item?.version) {
              emsg = "Version";
            } else if (!item?.range) {
              emsg = "Range";
            }
            errorMsg.push(
              `The ${emsg} in Grow ${idx + 1}, item ${
                i + 1
              } haven't inputted properly`
            );
          }
        });
      } else {
        let msg = "";
        if (!enhItem?.type) {
          msg = "Type";
        } else if (!enhItem?.listEnhance || enhItem?.listEnhance.length === 0) {
          msg = "List";
        }
        errorMsg.push(`Empty ${msg} in Grow ${idx + 1}`);
      }
    });

    return {
      growthData: {
        "Faded Bestie Star": tempFaded,
        "Shining Bestie Star": tempShining,
        "Unbeatable Bestie Star": tempUnbeat,
        "Brilliant Bestie Star": tempBrilliant,
        "Unbeatable Bestie Star (Page 2)": tempUnbeatP2,
      },
      statsData: { ...statsAcc, encLevel: "" },
      errorDt: errorMsg.length > 0 ? errorMsg : undefined,
    } as GrowthTableRes;
  };

  useEffect(() => {
    setEnhanceDataSource(
      calcEnhanceDataSource(
        (initialItems as FormEnhance[] | undefined) ?? [
          { type: null, listEnhance: null },
        ]
      )
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const onValuesChange = (_: any, allValues: { items: Array<FormEnhance> }) => {
    const items = clampPage2Range(allValues.items) ?? allValues.items;
    // Keep the form in step when a Page 2 pick cut the range down.
    items.forEach((group, gi) =>
      group?.listEnhance?.forEach((item, ii) => {
        const before = allValues.items[gi]?.listEnhance?.[ii]?.range;
        if (item?.range && before && item.range !== before) {
          formEnhance.setFieldValue(
            ["items", gi, "listEnhance", ii, "range"],
            item.range
          );
        }
      })
    );
    setGrowItems(items);
    setEnhanceDataSource(calcEnhanceDataSource(items));
  };

  const getWidthSetting = () => {
    if (screens.xs) {
      return 200;
    }
    return 400;
  };

  const hasPage2 = (growItems ?? []).some((group) =>
    group?.listEnhance?.some((item) => isPage2(item?.version))
  );

  const hasPage1 = (growItems ?? []).some((group) =>
    group?.listEnhance?.some(
      (item) => !!item?.version && !isPage2(item.version)
    )
  );

  // Page 1's star type applies unless only Page 2 stars are being grown
  // (a fresh screen counts as Page 1).
  const showPage1Star = hasPage1 || !hasPage2;

  // Only the rows for the pages in the grow list; Page 1 shows on a fresh
  // screen.
  const growthDisplay = (() => {
    const growth = enhanceDataSource.growthData;
    if (!growth) return {};
    const page1 = {
      "Faded Bestie Star": growth["Faded Bestie Star"],
      "Shining Bestie Star": growth["Shining Bestie Star"],
      "Unbeatable Bestie Star": growth["Unbeatable Bestie Star"],
    };
    const page2 = {
      "Brilliant Bestie Star": growth["Brilliant Bestie Star"],
      "Unbeatable Bestie Star (Page 2)":
        growth["Unbeatable Bestie Star (Page 2)"],
    };
    if (!hasPage2) return page1;
    return hasPage1 ? { ...page1, ...page2 } : page2;
  })();

  // One star type per page; Unbeatable works on both pages, so it adds up.
  const todoMaterials = (() => {
    const growth = enhanceDataSource.growthData;
    const page1 = growth?.[todoStar as keyof GrowthMaterialList] ?? 0;
    const page2 =
      todoStarP2 === "Brilliant Bestie Star"
        ? growth?.["Brilliant Bestie Star"] ?? 0
        : growth?.["Unbeatable Bestie Star (Page 2)"] ?? 0;
    const materials: Record<string, number> = showPage1Star
      ? { [todoStar]: page1 }
      : {};
    if (hasPage2) {
      materials[todoStarP2] = (materials[todoStarP2] ?? 0) + page2;
    }
    return materials;
  })();

  const getEnhanceCalculator = () => {
    return (
      <div style={{ display: "flex", flexDirection: "row", flexWrap: "wrap" }}>
        <div style={{ marginRight: 10, marginBottom: 10, overflowX: "auto" }}>
          <Divider orientation="left">Grow List</Divider>
          <Form
            labelCol={{ span: 5 }}
            wrapperCol={{ span: 19 }}
            form={formEnhance}
            name="dynamic_form_complex"
            style={{ maxWidth: 600 }}
            autoComplete="off"
            initialValues={{ items: initialItems ?? [{}] }}
            onValuesChange={onValuesChange}
          >
            <Form.List name="items">
              {(fields, { add, remove }) => (
                <div
                  style={{
                    display: "flex",
                    rowGap: 16,
                    flexDirection: "column",
                  }}
                >
                  {fields.map((field, index) => (
                    <Card
                      size="small"
                      title={`Grow ${field.name + 1}`}
                      style={{ minWidth: getWidthSetting() }}
                      key={field.key}
                      id={`${field.name}-card-${index}`}
                      extra={
                        <CloseOutlined
                          onClick={() => {
                            remove(field.name);
                          }}
                        />
                      }
                    >
                      <Form.Item
                        label="Type"
                        name={[field.name, "type"]}
                        rules={[{ required: true }]}
                        id={`${field.name}-type-${index}`}
                      >
                        <FormRadioGroup>
                          <Radio.Button value={BESTIE_TYPE.MNT}>
                            mount
                          </Radio.Button>
                          <Radio.Button value={BESTIE_TYPE.SPT}>
                            spirit
                          </Radio.Button>
                        </FormRadioGroup>
                      </Form.Item>

                      <Form.Item label="List">
                        <Form.List name={[field.name, "listEnhance"]}>
                          {(subFields, subOpt) => (
                            <div
                              style={{
                                display: "flex",
                                flexDirection: "column",
                                rowGap: 18,
                              }}
                            >
                              {subFields.map((subField, idx) => (
                                <Card
                                  key={subField.key}
                                  size="small"
                                  style={{ width: "100%" }}
                                  id={`${subField.name}-card-${idx}`}
                                >
                                  <Space
                                    direction="horizontal"
                                    style={{
                                      display: "flex",
                                      justifyContent: "space-between",
                                      flexDirection: "row",
                                      borderWidth: 1,
                                    }}
                                  >
                                    <Form.Item
                                      label="Version"
                                      name={[subField.name, "version"]}
                                      rules={[{ required: true }]}
                                      id={`${subField.name}-version-${idx}`}
                                    >
                                      <FormRadioGroup>
                                        {BestieVersion.map((it) => (
                                          <Radio.Button key={it} value={it}>
                                            {versionLabel(it)}
                                          </Radio.Button>
                                        ))}
                                      </FormRadioGroup>
                                    </Form.Item>

                                    <CloseOutlined
                                      onClick={() => {
                                        subOpt.remove(subField.name);
                                      }}
                                    />
                                  </Space>

                                  <Form.Item
                                    noStyle
                                    dependencies={[
                                      [
                                        "items",
                                        field.name,
                                        "listEnhance",
                                        subField.name,
                                        "version",
                                      ],
                                    ]}
                                  >
                                    {({ getFieldValue }) => {
                                      const page2 = isPage2(
                                        getFieldValue([
                                          "items",
                                          field.name,
                                          "listEnhance",
                                          subField.name,
                                          "version",
                                        ])
                                      );
                                      return (
                                        <Form.Item
                                          noStyle
                                          name={[subField.name, "range"]}
                                        >
                                          <CustomSlider
                                            // Remount so the slider picks up
                                            // the new max and clamped range.
                                            key={page2 ? "page2" : "page1"}
                                            id={`${subField.name}-range-${idx}`}
                                            max={page2 ? PAGE2_MAX : PAGE1_MAX}
                                            mark={
                                              page2 ? page2Marks : page1Marks
                                            }
                                          />
                                        </Form.Item>
                                      );
                                    }}
                                  </Form.Item>
                                </Card>
                              ))}
                              <Button
                                type="dashed"
                                onClick={() => subOpt.add()}
                                block
                                disabled={
                                  subFields &&
                                  subFields.length >= BestieVersion.length
                                }
                              >
                                + Add Enhancement
                              </Button>
                            </div>
                          )}
                        </Form.List>
                      </Form.Item>
                    </Card>
                  ))}

                  <Button
                    type="dashed"
                    onClick={() => add()}
                    block
                    disabled={fields && fields.length >= 2}
                  >
                    + Add Type
                  </Button>
                </div>
              )}
            </Form.List>
          </Form>
          {enhanceDataSource.errorDt &&
            enhanceDataSource.errorDt.length > 0 && (
              <div style={{ marginTop: 4, maxWidth: getWidthSetting() }}>
                <Space direction="vertical" size={"small"}>
                  {enhanceDataSource.errorDt.map((it, x) => (
                    <Text type="warning" key={`error-label-${x}`}>
                      {it}
                    </Text>
                  ))}
                </Space>
              </div>
            )}
        </div>

        <div style={{ marginRight: 10, marginBottom: 10, overflowX: "auto" }}>
          {enhanceDataSource.errorDt && (
            <div>
              <Alert
                banner
                message="Some of the item you input is not valid"
                type="warning"
              />
            </div>
          )}
          {isEnhanceListUntouched(growItems) && (
            <div>
              <Alert banner message="Pick a Type and add an enhancement to see the materials" type="info" />
            </div>
          )}
          <MaterialListTable
            title="Growth Material List"
            data={growthDisplay}
            footer={GROWTH_FOOTER}
            extra={
              <TodoSaveButton
                tabKey={TAB_KEY.miscBestie}
                loaded={loaded}
                materials={todoMaterials}
                state={{ items: growItems, star: todoStar, starP2: todoStarP2 }}
                details={[
                  // "Mount v2: +0 → +20" per filled row.
                  ...(growItems ?? []).flatMap((group) =>
                    group?.type
                      ? (group.listEnhance ?? []).flatMap((item) =>
                          item?.version && item.range
                            ? [
                                `${group.type} ${versionLabel(
                                  item.version
                                )}: ${describeRange(
                                  ...item.range
                                )}`,
                              ]
                            : []
                        )
                      : []
                  ),
                  ...(showPage1Star ? [`Counted as ${todoStar}`] : []),
                  ...(hasPage2 ? [`Page 2 counted as ${todoStarP2}`] : []),
                ]}
              />
            }
          />
          {showPage1Star && (
            <div style={{ marginTop: 8 }}>
              {hasPage2 ? "Count Page 1 in Todo as" : "Count in Todo as"}
              <Divider type="vertical" />
              <Select
                aria-label="Star type for Todo"
                value={todoStar}
                onChange={setTodoStar}
                style={{ width: 200 }}
                options={STAR_TYPES.map((name) => ({ label: name, value: name }))}
              />
            </div>
          )}
          {hasPage2 && (
            <div style={{ marginTop: 8 }}>
              {hasPage1 ? "Count Page 2 in Todo as" : "Count in Todo as"}
              <Divider type="vertical" />
              <Select
                aria-label="Page 2 star type for Todo"
                value={todoStarP2}
                onChange={setTodoStarP2}
                style={{ width: 200 }}
                options={P2_STAR_TYPES.map((name) => ({
                  label: name,
                  value: name,
                }))}
              />
            </div>
          )}
        </div>
        <div style={{ marginRight: 10, marginBottom: 10, overflowX: "auto" }}>
          <ListingCard
            title="Status Increase"
            data={getStatDif(enhanceDataSource.statsData)}
          />
        </div>
      </div>
    );
  };

  const items: CollapseProps["items"] = [
    {
      key: "1",
      label: "Stats",
      children: statsContent,
    },
    {
      key: "2",
      label: "Resource",
      children: matsContent,
    },
    {
      key: "3",
      label: "Grow",
      children: getEnhanceCalculator(),
    },
  ];

  return (
    <div>
      <Collapse items={items} size="small" defaultActiveKey={["3"]} />
    </div>
  );
};

export default BestieContent;
