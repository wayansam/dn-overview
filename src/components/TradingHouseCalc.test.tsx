import { act, fireEvent, render, screen } from "@testing-library/react";
import TradingHouseCalc from "./TradingHouseCalc";

const type = (label: string, value: string) =>
  act(() => {
    fireEvent.change(screen.getByLabelText(label), { target: { value } });
  });

test("each material says what's needed, what to buy and what it costs", () => {
  render(<TradingHouseCalc data={[{ name: "Garnet", amt: 1376 }]} />);
  expect(screen.getByText("Need 1,376")).toBeInTheDocument();
  expect(screen.getByText("Have")).toBeInTheDocument();
  expect(screen.getByText("Price each")).toBeInTheDocument();

  type("Garnet you already have", "376");
  type("Garnet price in gold", "2");

  expect(screen.getByText(/^Buy 1,000 =/)).toBeInTheDocument();
  expect(screen.getByText("2,000 gold")).toBeInTheDocument();
  // The total under the list.
  expect(screen.getByText("2,000")).toBeInTheDocument();
});

test("a custom amount is bought as entered", () => {
  render(
    <TradingHouseCalc data={[{ name: "Blueprint", amt: 5, useCustomAmt: true }]} />
  );
  expect(screen.queryByText(/^Need/)).not.toBeInTheDocument();

  type("Blueprint amount to buy", "3");
  type("Blueprint price in gold", "10");

  expect(screen.getByText("30 gold")).toBeInTheDocument();
});
