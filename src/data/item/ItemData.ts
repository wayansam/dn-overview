import { ITEM_RARITY } from "../../constants/InGame.constants";

export interface ItemInfo {
  id: string;
  name: string;
  description?: string;
  // Default rarity (border color); ItemSlot can override it per use.
  rarity: ITEM_RARITY;
}

// Every image in assets/item is picked up automatically, keyed by file name
// (e.g. "lunar-jade-fragment.png" -> "lunar-jade-fragment"). Name the image
// after the item id below. Images are the cropped center only — the border,
// enhancement and amount are drawn by ItemSlot.
const imageModules = import.meta.glob<string>(
  "../../assets/item/*.{png,webp,jpg}",
  { eager: true, import: "default" },
);

export const ItemImage: Record<string, string> = Object.fromEntries(
  Object.entries(imageModules).map(([path, url]) => [
    path.slice(path.lastIndexOf("/") + 1, path.lastIndexOf(".")),
    url,
  ]),
);

// Item registry: add one entry per item, keyed by its id.
export const ItemData: Record<string, ItemInfo> = {};

export const getItemById = (itemId?: string): ItemInfo | undefined =>
  itemId ? ItemData[itemId] : undefined;

export const getItemImage = (itemId?: string): string | undefined =>
  itemId ? ItemImage[itemId] : undefined;
