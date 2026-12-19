import { Tooltip } from "antd";
import { CSSProperties } from "react";
import { ITEM_RARITY } from "../constants/InGame.constants";
import { getItemById, getItemImage } from "../data/item/ItemData";
import { getColor } from "../utils/common.util";

interface ItemSlotProps {
  itemId?: string;
  // Overrides the registry rarity (border color).
  rarity?: ITEM_RARITY;
  // Stack size, shown bottom-right when above 1.
  amount?: number;
  // Enhancement level, shown top-left as "+N" when above 0.
  enhance?: number;
  size?: number;
  // Tooltip with the item name/description; on by default.
  showTooltip?: boolean;
  style?: CSSProperties;
}

// In-game style inventory slot: center image, rarity border,
// "+N" enhancement top-left and stack amount bottom-right.
const ItemSlot = ({
  itemId,
  rarity,
  amount,
  enhance,
  size = 48,
  showTooltip = true,
  style,
}: ItemSlotProps) => {
  const item = getItemById(itemId);
  const src = getItemImage(itemId);
  const name = item?.name ?? itemId ?? "Unknown item";
  const borderColor = getColor(
    rarity ?? item?.rarity ?? ITEM_RARITY.NORMAL,
    "#3a3a3a",
  );
  const fontSize = Math.max(10, Math.round(size * 0.24));
  const labelStyle: CSSProperties = {
    position: "absolute",
    fontSize,
    lineHeight: 1,
    fontWeight: 600,
    color: "#fff",
    textShadow:
      "-1px -1px 0 #000, 1px -1px 0 #000, -1px 1px 0 #000, 1px 1px 0 #000",
    pointerEvents: "none",
    whiteSpace: "nowrap",
  };

  const slot = (
    <div
      data-testid="item-slot"
      style={{
        position: "relative",
        width: size,
        height: size,
        flexShrink: 0,
        boxSizing: "border-box",
        borderRadius: size * 0.2,
        border: `2px solid ${borderColor}`,
        boxShadow: `inset 0 0 ${size * 0.15}px ${borderColor}`,
        background: "radial-gradient(circle, #2b2b30 0%, #121215 100%)",
        overflow: "hidden",
        ...style,
      }}
    >
      {src ? (
        <img
          src={src}
          alt={name}
          draggable={false}
          style={{ width: "100%", height: "100%", objectFit: "cover" }}
        />
      ) : (
        <span
          style={{
            ...labelStyle,
            inset: 0,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            color: "#888",
            fontSize: size * 0.4,
          }}
        >
          ?
        </span>
      )}
      {!!enhance && enhance > 0 && (
        <span style={{ ...labelStyle, top: 2, left: 3 }}>+{enhance}</span>
      )}
      {!!amount && amount > 1 && (
        <span style={{ ...labelStyle, bottom: 2, right: 3 }}>
          {amount.toLocaleString()}
        </span>
      )}
    </div>
  );

  if (!showTooltip) return slot;
  return (
    <Tooltip
      title={
        <div>
          <div style={{ fontWeight: 600 }}>
            {enhance ? `+${enhance} ` : ""}
            {name}
          </div>
          {item?.description && <div>{item.description}</div>}
        </div>
      }
    >
      {slot}
    </Tooltip>
  );
};

export default ItemSlot;
