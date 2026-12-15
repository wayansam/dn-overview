// Behaviour of the screens built on EquipmentTable: picking equipment and an
// enhancement range produces a material list, and a narrower range costs less.
import { act, fireEvent, screen } from "@testing-library/react";
import { TAB_KEY } from "../../constants/Common.constants";
import {
  chooseOption,
  chooseOptionAt,
  getSelectByLabel,
  materialAmounts,
  renderScreen,
  selectAllRows,
  visitAllTabs,
} from "../../testUtils";

vi.mock("@ant-design/plots", () => ({
  Line: () => <div data-testid="chart" />,
}));

const DEFAULT_INVALID = "From cannot exceed the To option";

// `invalidMessage` is shown for an inverted From/To range; null means the
// screen has no From/To pickers (the range is edited per row instead).
const screens: { key: string; invalidMessage: string | null }[] = [
  { key: TAB_KEY.eqAncient, invalidMessage: DEFAULT_INVALID },
  { key: TAB_KEY.eqKilos, invalidMessage: DEFAULT_INVALID },
  { key: TAB_KEY.eqNamedEOD, invalidMessage: null },
  { key: TAB_KEY.eqBoneDragon, invalidMessage: DEFAULT_INVALID },
  { key: TAB_KEY.eqGoldDragon, invalidMessage: DEFAULT_INVALID },
  { key: TAB_KEY.eqEmpressDragon, invalidMessage: DEFAULT_INVALID },
  { key: TAB_KEY.eqIonaAcc, invalidMessage: DEFAULT_INVALID },
  { key: TAB_KEY.eqRubinartAcc, invalidMessage: DEFAULT_INVALID },
  // From === To is allowed on these two (craft only), hence their own message.
  { key: TAB_KEY.eqSpunGold, invalidMessage: "To cannot be lower than From" },
  { key: TAB_KEY.jadeGoldDragon, invalidMessage: "To cannot be lower than From" },
  { key: TAB_KEY.miscConversion, invalidMessage: DEFAULT_INVALID },
];
const withRange = screens.filter(
  (item): item is { key: string; invalidMessage: string } =>
    item.invalidMessage !== null
);

const total = (container: HTMLElement) =>
  materialAmounts(container).reduce((sum, amount) => sum + amount, 0);

const setRange = (
  container: HTMLElement,
  from: number | "last",
  to: number | "last"
) => {
  chooseOptionAt(getSelectByLabel(container, "From"), from);
  chooseOptionAt(getSelectByLabel(container, "To"), to);
};

beforeEach(() => localStorage.clear());

describe.each(screens)("$key", ({ key }) => {
  test("costs nothing until equipment is selected", () => {
    const { container } = renderScreen(key);
    expect(total(container)).toBe(0);
  });

  test("asks for equipment to be ticked until some is", () => {
    const { container } = renderScreen(key);
    const hint = "Tick the equipment you want to calculate";
    expect(screen.getByText(hint)).toBeInTheDocument();

    selectAllRows(container);
    expect(screen.queryByText(hint)).not.toBeInTheDocument();
  });

  test("every tab renders", () => {
    const { container } = renderScreen(key);
    for (const label of visitAllTabs(container)) {
      expect(
        container.querySelector(".ant-tabs-tabpane-active"),
        label
      ).not.toBeEmptyDOMElement();
    }
  });
});

describe.each(withRange)("$key", ({ key, invalidMessage }) => {
  test("selecting all equipment over the full range lists materials", () => {
    const { container } = renderScreen(key);
    selectAllRows(container);
    setRange(container, 0, "last");

    expect(total(container)).toBeGreaterThan(0);
    expect(screen.queryByText(invalidMessage)).not.toBeInTheDocument();
  });

  test("a narrower range costs less", () => {
    const { container } = renderScreen(key);
    selectAllRows(container);
    setRange(container, 0, "last");
    const full = total(container);

    chooseOptionAt(getSelectByLabel(container, "From"), 1);
    expect(total(container)).toBeLessThan(full);
  });

  test("an inverted range is flagged instead of calculated", () => {
    const { container } = renderScreen(key);
    selectAllRows(container);
    setRange(container, "last", 0);

    expect(screen.getByText(invalidMessage)).toBeInTheDocument();
  });
});

// Both ring rows are the same kind of accessory, so each must be calculated,
// and cost the same. Ancient once listed its second ring as "Ring 1"; renaming
// it broke the calculation because the ring checks only knew Ring 1.
const click = (element: Element) =>
  act(() => {
    fireEvent.click(element);
  });

const selectRow = (container: HTMLElement, equipment: string) => {
  const row = Array.from(container.querySelectorAll("tbody tr")).find(
    (tr) => tr.querySelector("td:nth-child(2)")?.textContent?.trim() === equipment
  );
  const box = row?.querySelector(".ant-checkbox-input");
  if (!box) throw new Error(`No selectable row for ${equipment}`);
  act(() => {
    fireEvent.click(box);
  });
};

describe.each([
  TAB_KEY.eqAncient,
  TAB_KEY.eqIonaAcc,
  TAB_KEY.eqRubinartAcc,
  TAB_KEY.miscConversion,
])("%s", (key) => {
  test("Ring 2 is calculated like Ring 1", () => {
    const ring1 = renderScreen(key);
    setRange(ring1.container, 0, "last");
    selectRow(ring1.container, "Ring 1");
    const ring1Total = total(ring1.container);
    ring1.unmount();

    const ring2 = renderScreen(key);
    setRange(ring2.container, 0, "last");
    selectRow(ring2.container, "Ring 2");

    expect(ring1Total).toBeGreaterThan(0);
    expect(total(ring2.container)).toBe(ring1Total);
  });
});

// Spun Gold and Gold Dragon's Jade default to +0 → +0 so a player can price
// crafting the item without enhancing it.
describe.each([TAB_KEY.eqSpunGold, TAB_KEY.jadeGoldDragon])("%s", (key) => {
  test("crafting without enhancing (From = To) costs the craft materials", () => {
    const { container } = renderScreen(key);
    selectRow(container, "Helm");
    expect(total(container)).toBe(0);

    if (key === TAB_KEY.eqSpunGold) {
      chooseOption(getSelectByLabel(container, "Craft"), "Tier 1");
    } else {
      click(screen.getByText("Include Craft mats"));
    }

    expect(total(container)).toBeGreaterThan(0);
    expect(
      screen.queryByText("To cannot be lower than From")
    ).not.toBeInTheDocument();
  });
});

// Amount on the materials list row named `name`, or undefined if hidden.
const amountOf = (container: HTMLElement, name: string) => {
  const cell = Array.from(container.querySelectorAll("tbody tr td")).find(
    (td) => td.textContent?.trim() === name
  );
  const amount = cell?.nextElementSibling?.textContent;
  return amount === undefined ? undefined : Number(amount.replace(/\D/g, ""));
};

describe("Spun Gold Tier 2", () => {
  test("costs the Tier 2 table and stops at +5", () => {
    const { container } = renderScreen(TAB_KEY.eqSpunGold);
    chooseOption(getSelectByLabel(container, "Spun Gold"), "Tier 2 (+0 ~ +5)");
    selectRow(container, "Helm");
    setRange(container, 0, "last");

    // v180: +1..+5 armor, one piece.
    expect(amountOf(container, "Shattered Armor Crystal")).toBe(3000);
    expect(amountOf(container, "Foundation Stone")).toBe(3500);
    expect(amountOf(container, "Dim. Vestige")).toBe(9500);
    expect(amountOf(container, "Collapsed Dimension Energy")).toBe(5);
    expect(amountOf(container, "Gold")).toBe(500000);
    // Crafting Tier 1 doesn't apply to Tier 2.
    expect(() => getSelectByLabel(container, "Craft")).toThrow();
  });

  test("Tier 1 has no Collapsed Dimension Energy", () => {
    const { container } = renderScreen(TAB_KEY.eqSpunGold);
    selectRow(container, "Main Weapon");
    setRange(container, 0, "last");
    expect(amountOf(container, "Shattered Weapon Crystal")).toBe(3000);
    expect(amountOf(container, "Collapsed Dimension Energy")).toBeUndefined();
  });
});

test("Named EOD lists materials once equipment is selected", () => {
  const { container } = renderScreen(TAB_KEY.eqNamedEOD);
  selectAllRows(container);
  expect(total(container)).toBeGreaterThan(0);
});
