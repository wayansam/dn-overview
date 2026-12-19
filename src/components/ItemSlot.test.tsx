import { render, screen } from "@testing-library/react";
import { ITEM_RARITY } from "../constants/InGame.constants";
import { ITEM_RARITY_COLOR } from "../constants/InGame.color.constants";
import { ItemData } from "../data/item/ItemData";
import ItemSlot from "./ItemSlot";

const toRgb = (hex: string) => {
  const n = parseInt(hex.slice(1), 16);
  return `rgb(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255})`;
};

beforeAll(() => {
  ItemData["test-item"] = {
    id: "test-item",
    name: "Test Item",
    rarity: ITEM_RARITY.EPIC,
  };
});

afterAll(() => {
  delete ItemData["test-item"];
});

describe("ItemSlot", () => {
  it("uses the registry rarity for the border by default", () => {
    render(<ItemSlot itemId="test-item" showTooltip={false} />);
    expect(screen.getByTestId("item-slot").style.border).toContain(
      toRgb(ITEM_RARITY_COLOR.EPIC),
    );
  });

  it("lets rarity be overridden", () => {
    render(
      <ItemSlot
        itemId="test-item"
        rarity={ITEM_RARITY.ANCIENT}
        showTooltip={false}
      />,
    );
    expect(screen.getByTestId("item-slot").style.border).toContain(
      toRgb(ITEM_RARITY_COLOR.ANCIENT),
    );
  });

  it("shows enhancement and amount only when meaningful", () => {
    const { rerender } = render(
      <ItemSlot itemId="test-item" enhance={10} amount={5025} showTooltip={false} />,
    );
    expect(screen.getByText("+10")).toBeInTheDocument();
    expect(screen.getByText((5025).toLocaleString())).toBeInTheDocument();

    rerender(
      <ItemSlot itemId="test-item" enhance={0} amount={1} showTooltip={false} />,
    );
    expect(screen.queryByText("+0")).not.toBeInTheDocument();
    expect(screen.queryByText("1")).not.toBeInTheDocument();
  });

  it("falls back to a placeholder for unknown items", () => {
    render(<ItemSlot itemId="does-not-exist" showTooltip={false} />);
    expect(screen.getByText("?")).toBeInTheDocument();
  });
});
