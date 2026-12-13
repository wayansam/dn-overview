import { ConfigProvider, Select, Switch, theme } from "antd";
import { CheckboxProps } from "antd/es/checkbox";
import Table, { ColumnGroupType, ColumnType } from "antd/es/table";
import React from "react";
import { useEffect, useState } from "react";
import { EQUIPMENT } from "../constants/InGame.constants";

export interface EquipmentTableCalculator {
  key: string;
  min: number;
  max: number;
  from: number;
  to: number;
  equipment: EQUIPMENT;
}

export interface BasicOpt {
  option: Array<{ label: string; value: number }>;
  key: EQUIPMENT[];
}

export interface SelectColumnConfig<T> {
  type: "select";
  dataIndex: keyof T;
  label: string;
  getOptions: (record: T) => Array<{ label: string; value: number }>;
}

export interface SwitchColumnConfig<T> {
  type: "switch";
  dataIndex: keyof T;
  label: string;
}

export type ExtraColumnConfig<T> = SelectColumnConfig<T> | SwitchColumnConfig<T>;

// Builds a select-column config from a per-equipment option list, e.g. craft tiers.
export const makeEquipmentSelectColumn = <T extends EquipmentTableCalculator>(
  dataIndex: keyof T,
  label: string,
  list: BasicOpt[]
): SelectColumnConfig<T> => ({
  type: "select",
  dataIndex,
  label,
  getOptions: (record) =>
    list.find((it) => it.key.includes(record.equipment))?.option ?? [],
});

interface EquipmentTableProps<T extends EquipmentTableCalculator> {
  selectedRowKeys: React.Key[];
  setSelectedRowKeys: React.Dispatch<React.SetStateAction<React.Key[]>>;
  dataSource: T[];
  setDataSource: React.Dispatch<React.SetStateAction<T[]>>;
  customLabeling?: (item: number) => string;
  // Opt-in columns beyond Equipment/From/To — e.g. a craft tier select or a boolean toggle.
  // Items only appear on tables whose data actually provides the field, so older
  // equipment calculators are unaffected unless they opt in.
  extraColumns?: ExtraColumnConfig<T>[];
  // Treat From === To as valid (nothing to enhance) instead of an error, for
  // tables where a row can still be meaningful without enhancing, e.g. craft-only.
  allowSameRange?: boolean;
  // Phones: smaller cells, so Equipment, From and To fit without scrolling
  // the table sideways.
  compact?: boolean;
}

const getLabel = (item: number) => {
  return `+${item}`;
};

export const getListOpt = (
  start: number,
  end: number,
  customLabeling?: (item: number) => string
) =>
  Array.from({ length: end + 1 - start }, (_, k) => k + start).map((item) => ({
    label: customLabeling ? customLabeling(item) : getLabel(item),
    value: item,
  }));

type RangeKind = "from" | "to";

interface EditableCellProps<T extends EquipmentTableCalculator> {
  title: React.ReactNode;
  editable: boolean;
  children: React.ReactNode;
  dataIndex: keyof T;
  record: T;
  handleSave: (record: T) => void;
  rangeKind?: RangeKind;
  selectConfig?: SelectColumnConfig<T>;
  isSwitch?: boolean;
  customLabeling?: (item: number) => string;
  isBadRange: (from: number, to: number) => boolean;
  compact?: boolean;
}

// Defined outside EquipmentTable so React keeps the same cell component
// between renders; inside, every change rebuilt every cell. The table's
// labelling and range rule come in through onCell.
const EditableCell = <T extends EquipmentTableCalculator>({
  title,
  editable,
  children,
  dataIndex,
  record,
  handleSave,
  rangeKind,
  selectConfig,
  isSwitch,
  customLabeling,
  isBadRange,
  compact,
  ...restProps
}: EditableCellProps<T>) => {
  const { token } = theme.useToken();
  const [editing, setEditing] = useState(false);
  const [selectItem, setSelectItem] = useState<number>(0);

  useEffect(() => {
    if (rangeKind === "from") {
      setSelectItem(record.from);
    }
    if (rangeKind === "to") {
      setSelectItem(record.to);
    }
    if (selectConfig) {
      setSelectItem(Number(record[selectConfig.dataIndex]) || 0);
    }
  }, [record, rangeKind, selectConfig]);

  const toggleEdit = () => setEditing(!editing);

  const handleChange = (value: number) => {
    setSelectItem(value);
  };

  const saveSelect = () => {
    toggleEdit();
    handleSave({ ...record, [dataIndex]: selectItem });
  };

  let childNode = children;
  // e.g. "From Helm", so screen readers know which row a control belongs to.
  const controlLabel = `${title} ${record?.equipment}`;

  const findFr = record?.from ?? 0;
  const findTo = record?.to ?? 0;

  const renderCustom = (cust: any) => {
    if (Array.isArray(cust) && cust.length > 0 && typeof cust[1] === "number") {
      if (selectConfig) {
        const found = selectConfig
          .getOptions(record)
          .find((it) => it.value === cust[1]);
        return found ? found.label : "No Option";
      }
      if (rangeKind) {
        return customLabeling ? customLabeling(cust[1]) : getLabel(cust[1]);
      }
    }
    return cust;
  };

  const selectWidth = compact ? 96 : 120;

  if (isSwitch) {
    childNode = (
      <Switch
        aria-label={controlLabel}
        size={compact ? "small" : "default"}
        checked={!!record[dataIndex]}
        onChange={(checked) =>
          handleSave({ ...record, [dataIndex]: checked } as T)
        }
      />
    );
  } else if (editable) {
    childNode = editing ? (
      <Select
        aria-label={controlLabel}
        defaultValue={selectItem}
        style={{ width: selectWidth }}
        // Wide enough for the longest option ("Legend +10") even when the
        // select is narrow. A number, not false: false turns off antd's
        // virtual list and with it the themed scrollbar.
        popupMatchSelectWidth={120}
        onChange={handleChange}
        options={
          rangeKind
            ? getListOpt(record.min, record.max, customLabeling)
            : selectConfig?.getOptions(record)
        }
        onBlur={saveSelect}
        autoFocus
        status={
          rangeKind && isBadRange(findFr, findTo) ? "error" : undefined
        }
        size="small"
      ></Select>
    ) : (
      <div
        className="editable-cell-value-wrap"
        style={{
          paddingRight: compact ? 4 : 24,
          color:
            rangeKind && isBadRange(findFr, findTo)
              ? token.colorErrorTextActive
              : "unset",
          // Same width as the Select it turns into, so opening a cell doesn't
          // change the column's width and reflow the whole table.
          minWidth: selectWidth,
          paddingTop: 1,
          paddingBottom: 1,
        }}
        onClick={toggleEdit}
      >
        {renderCustom(children)}
      </div>
    );
  }

  return <td {...restProps}>{childNode}</td>;
};

const EquipmentTable = <T extends EquipmentTableCalculator>({
  selectedRowKeys,
  setSelectedRowKeys,
  dataSource,
  setDataSource,
  customLabeling,
  extraColumns = [],
  allowSameRange = false,
  compact = false,
}: EquipmentTableProps<T>) => {
  const isBadRange = (from: number, to: number) =>
    allowSameRange ? to < from : to <= from;


  type ColumnTypes = (ColumnGroupType<T> | ColumnType<T>)[];

  const onSelectChange = (
    newSelectedRowKeys: React.Key[],
    selectedRows: T[]
  ) => {
    setSelectedRowKeys(newSelectedRowKeys);
  };

  const rowSelection = {
    selectedRowKeys,
    onChange: onSelectChange,
    // antd's CheckboxProps type has no aria-* fields, but rc-checkbox passes
    // unknown props through to the <input>, which is what screen readers read.
    getCheckboxProps: (record: T) =>
      ({ "aria-label": `Select ${record.equipment}` }) as Partial<CheckboxProps>,
  };

  const components = {
    body: {
      cell: EditableCell,
    },
  };

  interface ColDef {
    title: React.ReactNode;
    dataIndex: string;
    editable?: boolean;
    rangeKind?: RangeKind;
    selectConfig?: SelectColumnConfig<T>;
    isSwitch?: boolean;
  }

  const columnsCalculator: ColDef[] = [
    {
      title: "Equipment",
      dataIndex: "equipment",
    },
    ...extraColumns.map(
      (col): ColDef =>
        col.type === "select"
          ? {
              title: col.label,
              dataIndex: col.dataIndex as string,
              editable: true,
              selectConfig: col,
            }
          : {
              title: col.label,
              dataIndex: col.dataIndex as string,
              editable: true,
              isSwitch: true,
            }
    ),
    {
      title: "From",
      dataIndex: "from",
      editable: true,
      rangeKind: "from",
    },
    {
      title: "To",
      dataIndex: "to",
      editable: true,
      rangeKind: "to",
    },
  ];

  const handleSave = (row: T) => {
    const newData = [...dataSource];
    const index = newData.findIndex((item) => row.key === item.key);
    const item = newData[index];
    newData.splice(index, 1, {
      ...item,
      ...row,
    });
    setDataSource(newData);
  };

  const columns = columnsCalculator.map((col) => {
    if (!col.editable) {
      return col;
    }
    return {
      ...col,
      onCell: (record: T) => ({
        record,
        editable: col.editable,
        dataIndex: col.dataIndex,
        title: col.title,
        handleSave,
        rangeKind: col.rangeKind,
        selectConfig: col.selectConfig,
        isSwitch: col.isSwitch,
        customLabeling,
        isBadRange,
        compact,
      }),
    };
  });

  const table = (
    <Table
      rowSelection={{
        type: "checkbox",
        ...rowSelection,
      }}
      components={components}
      rowClassName={() => "editable-row"}
      bordered
      size={compact ? "small" : undefined}
      dataSource={dataSource}
      columns={columns as ColumnTypes}
      pagination={false}
    />
  );

  // Half the usual cell padding on phones: with five or six columns, that's
  // what lets From and To fit beside Equipment.
  return compact ? (
    <ConfigProvider theme={{ components: { Table: { cellPaddingInlineSM: 4 } } }}>
      {table}
    </ConfigProvider>
  ) : (
    table
  );
};

export default EquipmentTable;
