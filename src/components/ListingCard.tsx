import { Card, Divider, Space, Typography } from "antd";
const { Text } = Typography;

export interface ItemList {
  title: string;
  isHeader?: boolean;
  suffix?: string;
  value?: string | number;
  format?: boolean;
  children?: React.ReactNode;
  removeWidth?: boolean;
  // Not shown here: warnings a calculator saves with a todo (rateSummary.tsx).
  warnings?: string[];
}
interface ListingCardProps {
  title?: string;
  keyId?: string;
  data: Array<ItemList>;
}

const ListingCard = ({ title, keyId, data }: ListingCardProps) => {
  const getStatRender = (
    { title, suffix, value, format, isHeader, children, removeWidth }: ItemList,
    idx: number
  ) => {
    if (isHeader) {
      return (
        <div
          key={`item-container-${title}-${idx}`}
          // Up to 400px wide, but shrink to fit narrow screens.
          style={removeWidth ? undefined : { width: "100%", maxWidth: 400 }}
        >
          <Text strong key={`item-${title}-${idx}`}>
            {title}
          </Text>
          {children}
        </div>
      );
    }
    if (!value) {
      return;
    }
    const sign = typeof value !== "number" || value < 0 ? "" : "+";

    const tempValue = format
      ? value.toLocaleString()
      : typeof value === "number"
      ? value.toFixed(2)
      : value;
    return (
      <div key={`item-container-${title}-${idx}`}>
        <Text key={`item-${title}-${idx}`}>{`${title} ${sign}${tempValue}${
          suffix ?? ""
        }`}</Text>
        {children}
      </div>
    );
  };
  // Items without a value aren't shown; if that's all of them, say so
  // instead of leaving an empty box.
  const hasContent = data.some((item) => item.isHeader || item.value);
  return (
    <div key={keyId}>
      {title && (
        <Divider key={`title-${keyId}`} orientation="left">
          {title}
        </Divider>
      )}
      <Card key={`card-${keyId}`} size="small" style={{ marginTop: 4 }}>
        <Space direction="vertical" style={{ width: "100%" }}>
          {hasContent ? (
            data.map((item, idx) => getStatRender(item, idx))
          ) : (
            <Text type="secondary">Nothing to show yet</Text>
          )}
        </Space>
      </Card>
    </div>
  );
};

export default ListingCard;
