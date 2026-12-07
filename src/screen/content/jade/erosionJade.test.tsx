// Erosion Conqueror Dragon Jade: Tier 1 and Tier 2 enhancement costs.
import { act, fireEvent, screen } from "@testing-library/react";
import { TAB_KEY } from "../../../constants/Common.constants";
import {
  chooseOption,
  getSelectByLabel,
  renderScreen,
} from "../../../testUtils";

// Amount on the materials list row named `name`, or undefined if hidden.
const amountOf = (container: HTMLElement, name: string) => {
  const cell = Array.from(container.querySelectorAll("tbody tr td")).find(
    (td) => td.textContent?.trim() === name
  );
  const amount = cell?.nextElementSibling?.textContent;
  return amount === undefined ? undefined : Number(amount.replace(/\D/g, ""));
};

const toggle = (label: string) =>
  act(() => {
    fireEvent.click(screen.getByRole("checkbox", { name: label }));
  });

beforeEach(() => localStorage.clear());

test("Tier 1 keeps its costs (+0 to +10 by default)", () => {
  const { container } = renderScreen(TAB_KEY.jadeErosion);
  expect(amountOf(container, "Erosion Fragment")).toBe(123);
  expect(amountOf(container, "Gold Lotus Crown")).toBe(16000);
  expect(amountOf(container, "Gold")).toBe(50000);
});

test("Tier 2 uses Concentrated Erosion Fragments", () => {
  const { container } = renderScreen(TAB_KEY.jadeErosion);
  chooseOption(getSelectByLabel(container, "Jade Tier"), "Tier 2");

  // v81: 10 CEF, 300 GLC, 5,000 gold per level, +1..+10.
  expect(amountOf(container, "Concentrated Erosion Fragment")).toBe(100);
  expect(amountOf(container, "Gold Lotus Crown")).toBe(3000);
  expect(amountOf(container, "Gold")).toBe(50000);
  expect(amountOf(container, "Erosion Fragment")).toBeUndefined();
  // The shop purchase is a Tier 1 cost.
  expect(
    screen.queryByRole("checkbox", { name: "Include 1st shop Mats" })
  ).not.toBeInTheDocument();

  toggle("Include Tier 2 evolve");
  expect(amountOf(container, "Erosion Fragment")).toBe(100);
  expect(amountOf(container, "Gold")).toBe(60000);
});

test("Tier 2 warns that it can fail and counts one attempt per level", () => {
  const { container } = renderScreen(TAB_KEY.jadeErosion);
  chooseOption(getSelectByLabel(container, "Jade Tier"), "Tier 2");

  // Raise the upper handle from +10 to +20.
  const upper = screen.getAllByRole("slider").pop()!;
  for (let i = 0; i < 10; i++) {
    act(() => {
      fireEvent.keyDown(upper, { key: "ArrowRight", keyCode: 39 });
    });
  }
  act(() => {
    fireEvent.keyUp(upper, { key: "ArrowRight", keyCode: 39 });
  });

  expect(screen.getByText(/Tier 2 enhancement can fail/)).toBeInTheDocument();
  expect(screen.getByText("Mats assume no failed attempt")).toBeInTheDocument();
  // +1..+15 then +16..+20, one attempt each.
  expect(amountOf(container, "Concentrated Erosion Fragment")).toBe(315);
  expect(amountOf(container, "Gold Lotus Crown")).toBe(6000);
  expect(amountOf(container, "Gold")).toBe(125000);
});

test("Tier 1 has no fail warning", () => {
  renderScreen(TAB_KEY.jadeErosion);
  expect(screen.queryByText(/can fail/)).not.toBeInTheDocument();
});
