import { Divider } from "antd";
import Table from "antd/es/table";
import { columnsResource } from "../utils/common.util";

interface MaterialListTableProps {
  // Any plain object mapping material name -> amount (e.g. TableMaterialList).
  data: object;
  hideZero?: boolean;
  footer?: string;
  // When set, renders as the Table's own title bar instead of the default
  // "Material List" divider — for screens that group several of these
  // side-by-side under their own labels (e.g. Conversion's Enhancement/Evo
  // Legend/Enhancement Legend tables).
  title?: string;
  // Shown at the end of the header, e.g. the Save to Todo button.
  extra?: React.ReactNode;
}

// The "Material List" divider, with room for an action at its end so it
// stays next to the totals it acts on.
export const MaterialListHeader = ({
  title = "Material List",
  extra,
}: {
  title?: React.ReactNode;
  extra?: React.ReactNode;
}) => (
  <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
    <Divider orientation="left" style={{ flex: 1, minWidth: 0 }}>
      {title}
    </Divider>
    {extra}
  </div>
);

// The repeated "Material List" divider + resource Table used by every
// equipment calculator.
const MaterialListTable: React.FC<MaterialListTableProps> = ({
  data,
  hideZero,
  footer,
  title,
  extra,
}) => (
  <>
    {!title && <MaterialListHeader extra={extra} />}
    <Table
      size={"small"}
      title={
        title
          ? () => (
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  gap: 8,
                }}
              >
                {title}
                {extra}
              </div>
            )
          : undefined
      }
      dataSource={(Object.entries(data) as [string, number][])
        .filter(([, value]) => !hideZero || value !== 0)
        .map(([key, value]) => ({
          mats: key,
          amount: value,
        }))}
      rowKey={"mats"}
      columns={columnsResource}
      pagination={false}
      bordered
      footer={footer ? () => footer : undefined}
    />
  </>
);

export default MaterialListTable;
