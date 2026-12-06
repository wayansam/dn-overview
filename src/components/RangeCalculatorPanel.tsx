import { Checkbox, Divider, Select, Slider, Tooltip } from "antd";
import { SliderMarks } from "antd/es/slider";
import CalcCard from "./CalcCard";
import {
  EquipmentModuleFlag,
  EquipmentModuleSelect,
  EquipmentModuleToggle,
} from "./EquipmentCalculatorPanel";
import FlagAlert from "./FlagAlert";
import ListingCard, { ItemList } from "./ListingCard";
import MaterialListTable from "./MaterialListTable";
import RangeFromTo from "./RangeFromTo";
import { NARROW_QUERY, useMediaQuery } from "../hooks/useMediaQuery";
import { TodoPanelContext } from "./TodoSaveButton";
import TradingHouseCalc, { CalcData } from "./TradingHouseCalc";
import { CommonItemStats } from "../interface/ItemStat.interface";
import { getStatDif } from "../utils/common.util";
import {
  describeRange,
  describeSelects,
  describeToggles,
  markLabel,
} from "../utils/todoDetails.util";

const sliderStyle: React.CSSProperties = {
  display: "inline-block",
  height: 300,
  marginLeft: 20,
  marginRight: 50,
  marginTop: 10,
  marginBottom: 30,
};

// The single-range "Calculate" tab pattern used by jade, heraldry, and
// talisman screens alike: an enhancement-range picker next to a Settings
// card (toggles/selects/mats) plus whichever of stats/rateSummary/
// tradingHouse the item actually has. Sibling to EquipmentCalculatorPanel
// with the same optional-section rule — a section renders only when its
// data is passed in — but for a single implicit item instead of a
// multi-row equipment table, so there's no EquipmentTable/type-filter here,
// and it reuses the same toggle/select/flag shapes (EquipmentModule*) since
// those controls aren't equipment-specific.
//
// The range picker itself comes in the two shapes callers actually use:
// `rangeSlider` (a vertical two-handle Slider, e.g. Erosion Jade, Black
// Dragon's Talisman) or `rangeSelect` (a From/To Select pair via the same
// RangeFromTo Equipment screens use, e.g. DeeplyVar Jade's Legend/Ancient
// grade). Exactly one should be passed.
interface RangeCalculatorPanelProps {
  rangeSlider?: {
    value: [number, number];
    onChange: (value: number[]) => void;
    max: number;
    min?: number;
    marks: SliderMarks;
  };
  rangeSelect?: {
    from: number;
    to: number;
    onFromChange: (value: number) => void;
    onToChange: (value: number) => void;
    max: number;
    min?: number;
    customLabeling?: (item: number) => string;
  };

  invalid?: boolean;
  invalidMessage?: string;
  flags?: EquipmentModuleFlag[];
  toggles?: EquipmentModuleToggle[];
  selects?: EquipmentModuleSelect[];

  mats?: { data: object; hideZero?: boolean; footer?: string };
  // The "Save to Todo" button (TodoSaveButton), shown in the mats header.
  // It saves the warning/info flags showing at the time with the todo.
  todo?: React.ReactNode;
  stats?: { statDif: CommonItemStats };
  rateSummary?: { items: ItemList[] };
  tradingHouse?: {
    data: CalcData[];
    additionalTotal?: number;
    customTitle?: string;
  };
  extra?: React.ReactNode;
  // Lets the Settings card shrink to the space beside the slider (long
  // material names wrap inside the table) instead of wrapping below it once
  // its content gets wider, e.g. when the totals grow by a digit.
  shrinkSettings?: boolean;
}

const shrinkSettingsStyle: React.CSSProperties = {
  flex: "1 1 0",
  minWidth: 240,
  maxWidth: 420,
};

// Select-based panels (no slider) put Settings beside the Material List when
// there's room, instead of one narrow column on a wide screen.
const sideBySideStyle: React.CSSProperties = {
  display: "flex",
  flexWrap: "wrap",
  alignItems: "flex-start",
  columnGap: 32,
};

const RangeCalculatorPanel = ({
  rangeSlider,
  rangeSelect,
  invalid = false,
  invalidMessage = "From cannot exceed the To option",
  flags = [],
  toggles = [],
  selects = [],
  mats,
  todo,
  stats,
  rateSummary,
  tradingHouse,
  extra,
  shrinkSettings = false,
}: RangeCalculatorPanelProps) => {
  const isNarrow = useMediaQuery(NARROW_QUERY);
  const sideBySide = !rangeSlider && !!rangeSelect && !!mats && !isNarrow;
  const todoWarnings = [
    ...flags
      .filter(
        (flag) =>
          flag.show && (flag.type === "warning" || flag.type === "info")
      )
      .map((flag) => flag.message),
    // e.g. "Necklace, Earring might fail" from the rate summary's tags.
    ...(rateSummary?.items.flatMap((item) => item.warnings ?? []) ?? []),
  ];
  // e.g. "Lv.0 → Lv.4", "Heraldry: Attack", "Include expected failures".
  const todoDetails = [
    ...(rangeSlider
      ? [
          describeRange(
            rangeSlider.value[0],
            rangeSlider.value[1],
            markLabel(rangeSlider.marks)
          ),
        ]
      : []),
    ...(rangeSelect
      ? [
          describeRange(
            rangeSelect.from,
            rangeSelect.to,
            rangeSelect.customLabeling
          ),
        ]
      : []),
    ...describeSelects(selects),
    ...describeToggles(toggles),
  ];
  return (
    <div style={{ display: "flex", flexDirection: "row", flexWrap: "wrap" }}>
      {rangeSlider && (
        <div
          style={{
            ...sliderStyle,
            // At least 26px per step, so long ranges like Paradox's 16
            // stops aren't squeezed together.
            height: Math.max(
              sliderStyle.height as number,
              (Object.keys(rangeSlider.marks ?? {}).length - 1) * 26
            ),
          }}
        >
          <Slider
            vertical
            range
            marks={rangeSlider.marks}
            defaultValue={rangeSlider.value}
            max={rangeSlider.max}
            min={rangeSlider.min ?? 0}
            onChangeComplete={rangeSlider.onChange}
            ariaLabelForHandle={["From", "To"]}
          />
        </div>
      )}
      <CalcCard style={shrinkSettings ? shrinkSettingsStyle : undefined}>
        <FlagAlert show={invalid} message={invalidMessage} type="error" />
        {flags.map((flag, idx) => (
          <FlagAlert key={`extra-flag-${idx}`} {...flag} />
        ))}
        <div style={sideBySide ? sideBySideStyle : undefined}>
          <div>
            {(rangeSelect || selects.length > 0 || toggles.length > 0) && (
              <Divider orientation="left">Settings</Divider>
            )}
            {rangeSelect && (
              <RangeFromTo
                from={rangeSelect.from}
                to={rangeSelect.to}
                onFromChange={rangeSelect.onFromChange}
                onToChange={rangeSelect.onToChange}
                max={rangeSelect.max}
                min={rangeSelect.min}
                customLabeling={rangeSelect.customLabeling}
              />
            )}
            {selects.map((sel) => (
              <div key={sel.key} style={{ marginBottom: 4 }}>
                {sel.label}
                <Divider type="vertical" />
                <Select
                  aria-label={typeof sel.label === "string" ? sel.label : undefined}
                  defaultValue={sel.value}
                  style={{ width: sel.width ?? 120 }}
                  // Long option names stay readable in the list even when the
                  // closed select is narrower.
                  popupMatchSelectWidth={false}
                  onChange={sel.onChange}
                  options={sel.options}
                />
              </div>
            ))}
            {toggles.map((toggle) => (
              <div key={toggle.key} style={{ marginBottom: 4 }}>
                <Divider type="vertical" />
                <Checkbox
                  checked={toggle.checked}
                  onChange={(e) => toggle.onChange(e.target.checked)}
                >
                  {toggle.tooltip ? (
                    <Tooltip
                      title={toggle.tooltip}
                      trigger="hover"
                      color="blue"
                      placement="right"
                    >
                      {toggle.label}
                    </Tooltip>
                  ) : (
                    toggle.label
                  )}
                </Checkbox>
              </div>
            ))}
          </div>
          <div style={sideBySide ? { flex: "1 1 280px" } : undefined}>
            {mats && (
              <MaterialListTable
                data={mats.data}
                hideZero={mats.hideZero}
                footer={mats.footer}
                extra={
                  todo && (
                    <TodoPanelContext.Provider
                      value={{ warnings: todoWarnings, details: todoDetails }}
                    >
                      {todo}
                    </TodoPanelContext.Provider>
                  )
                }
              />
            )}
          </div>
        </div>
      </CalcCard>
      {rateSummary && (
        <CalcCard>
          <ListingCard keyId="extra-info" title="Extra Info" data={rateSummary.items} />
        </CalcCard>
      )}
      {stats && (
        <CalcCard>
          <ListingCard title="Status Increase" data={getStatDif(stats.statDif)} />
        </CalcCard>
      )}
      {tradingHouse && (
        <CalcCard>
          <TradingHouseCalc
            customTitle={tradingHouse.customTitle}
            data={tradingHouse.data}
            additionalTotal={tradingHouse.additionalTotal}
          />
        </CalcCard>
      )}
      {extra && <CalcCard>{extra}</CalcCard>}
    </div>
  );
};

export default RangeCalculatorPanel;
