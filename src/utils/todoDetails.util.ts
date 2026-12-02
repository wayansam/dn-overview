import { SliderMarks } from "antd/es/slider";
import type {
  EquipmentModuleSelect,
  EquipmentModuleToggle,
} from "../components/EquipmentCalculatorPanel";
import type {
  EquipmentTableCalculator,
  ExtraColumnConfig,
} from "../components/EquipmentTable";
import type {
  JadeEnhanceGroup,
  JadeEnhanceListItem,
} from "../hooks/useJadeCalculator";

// Lines describing what a calculator is set to, saved with a todo (its
// `details`). Only plain-text labels are used; a label that is an element
// is left out rather than guessed.

const asText = (node: unknown) =>
  typeof node === "string" || typeof node === "number"
    ? String(node).trim()
    : undefined;

const plusLabel = (value: number) => `+${value}`;

export const describeRange = (
  from: number,
  to: number,
  label: (value: number) => string = plusLabel,
) => `${label(from)} → ${label(to)}`;

// A slider's mark for a value ("Lv.4", "+10"), or "+N" between marks.
export const markLabel = (marks?: SliderMarks) => (value: number) => {
  const mark = marks?.[value];
  const text =
    asText(mark) ??
    (typeof mark === "object" && mark && "label" in mark
      ? asText(mark.label)
      : undefined);
  return text || plusLabel(value);
};

// "Version: New" for each dropdown.
export const describeSelects = (selects: EquipmentModuleSelect[]) =>
  selects.flatMap((select) => {
    const label = asText(select.label);
    const option = select.options.find((it) => it.value === select.value);
    return label && option ? [`${label}: ${option.label}`] : [];
  });

// The label of each ticked checkbox, e.g. "Include Craft mats".
export const describeToggles = (toggles: EquipmentModuleToggle[]) =>
  toggles.flatMap((toggle) => {
    const label = asText(toggle.label);
    return toggle.checked && label ? [label] : [];
  });

// The selected rows, grouped when they share a range and options:
// "Necklace, Earring: +0 → White Dragon +20 (Craft)".
export const describeRows = <T extends EquipmentTableCalculator>(
  rows: T[],
  selectedKeys: React.Key[],
  label: (value: number) => string = plusLabel,
  extraColumns: ExtraColumnConfig<T>[] = [],
) => {
  const groups = new Map<string, string[]>();
  rows
    .filter((row) => selectedKeys.includes(row.key))
    .forEach((row) => {
      const extras = extraColumns.flatMap((column) => {
        const value = row[column.dataIndex];
        if (column.type === "switch") return value ? [column.label] : [];
        const option = column
          .getOptions(row)
          .find((it) => it.value === value);
        return option ? [`${column.label}: ${option.label}`] : [];
      });
      const text =
        describeRange(row.from, row.to, label) +
        (extras.length ? ` (${extras.join(", ")})` : "");
      groups.set(text, [...(groups.get(text) ?? []), row.equipment]);
    });
  return Array.from(groups, ([text, names]) => `${names.join(", ")}: ${text}`);
};

// The jade "Enhance List" form: "Attack: 2× +0 → +10 (Craft)" per row with
// an amount; `toggle` names the row checkbox and how to show it when ticked.
export const describeEnhanceGroups = <TItem extends JadeEnhanceListItem>(
  groups: Array<JadeEnhanceGroup<TItem>> = [],
  toggle?: { name: keyof TItem; label: string },
) =>
  groups.flatMap((group) =>
    group?.type
      ? (group.listEnhance ?? []).flatMap((item) => {
          if (!item?.amt) return [];
          const range = item.range ? ` ${describeRange(...item.range)}` : "";
          const ticked =
            toggle && item[toggle.name] ? ` (${toggle.label})` : "";
          return [`${group.type}: ${item.amt}×${range}${ticked}`];
        })
      : [],
  );
