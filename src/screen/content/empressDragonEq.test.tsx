// Empress Dragon Equipment (patch 205): enhancement totals and the optional
// seal craft. Numbers from https://patchnote.dragonnest.com/sea/205/c/3
import { act, fireEvent, screen } from "@testing-library/react";
import { TAB_KEY } from "../../constants/Common.constants";
import {
  chooseOptionAt,
  getSelectByLabel,
  renderScreen,
  selectAllRows,
} from "../../testUtils";

// Material name -> amount, from the "Materials / Amount" table.
const materials = (container: HTMLElement) =>
  Object.fromEntries(
    Array.from(container.querySelectorAll("table"))
      .filter((table) => {
        const headers = Array.from(table.querySelectorAll("th")).map(
          (th) => th.textContent,
        );
        return headers.includes("Materials") && headers.includes("Amount");
      })
      .flatMap((table) => Array.from(table.querySelectorAll("tbody tr")))
      .map((row) => {
        const [name, amount] = Array.from(row.querySelectorAll("td")).map(
          (td) => td.textContent ?? "",
        );
        return [name, Number(amount.replace(/\D/g, "") || 0)];
      }),
  );

beforeEach(() => localStorage.clear());

test("+0 to +1 on all 7 pieces", () => {
  const { container } = renderScreen(TAB_KEY.eqEmpressDragon);
  selectAllRows(container);
  expect(materials(container)).toMatchObject({
    "Violet Gem": 70,
    "Dimensional Vestige": 700,
    // 5 armor x 51,100 + 2 weapons x 57,904
    Gold: 371308,
  });
});

test("Include Seal craft adds one seal per piece", () => {
  const { container } = renderScreen(TAB_KEY.eqEmpressDragon);
  selectAllRows(container);
  act(() => {
    fireEvent.click(screen.getByLabelText(/Include Seal craft/));
  });
  expect(materials(container)).toMatchObject({
    "Violet Gem": 70 + 7 * 150,
    "Crimson Scale Fragment": 7 * 25,
    Gold: 371308 + 7 * 100000,
  });
});

test("warns that the +6 attempt can destroy the item", () => {
  const { container } = renderScreen(TAB_KEY.eqEmpressDragon);
  selectAllRows(container);
  const warning = /a failure can destroy the item/;
  chooseOptionAt(getSelectByLabel(container, "To"), 5);
  expect(screen.queryByText(warning)).toBeNull();
  chooseOptionAt(getSelectByLabel(container, "To"), 6);
  expect(screen.getByText(warning)).toBeInTheDocument();
});
