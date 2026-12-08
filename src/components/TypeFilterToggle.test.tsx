import { fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import TypeFilterToggle, { TypeFilterOption } from "./TypeFilterToggle";

const options: TypeFilterOption[] = [
  { label: "Weapon", keys: ["main", "sub"] },
  { label: "Armor", keys: ["helm", "body", "sub"] },
  { label: "Empty", keys: [] },
];

const setup = (selectedRowKeys: React.Key[] = [], label?: string) => {
  const onChange = vi.fn();
  render(
    <TypeFilterToggle
      label={label}
      options={options}
      selectedRowKeys={selectedRowKeys}
      onChange={onChange}
    />,
  );
  return onChange;
};

const tag = (name: string) =>
  screen.getByText(name).closest(".ant-tag") as HTMLElement;
const isChecked = (name: string) =>
  tag(name).classList.contains("ant-tag-checkable-checked");

test("shows the default label", () => {
  setup();
  expect(screen.getByText("Specific Type")).toBeInTheDocument();
});

test("shows a custom label", () => {
  setup([], "Part");
  expect(screen.getByText("Part")).toBeInTheDocument();
  expect(screen.queryByText("Specific Type")).not.toBeInTheDocument();
});

test("an option is checked only when all of its keys are selected", () => {
  setup(["main", "helm"]);
  expect(isChecked("Weapon")).toBe(false);
  expect(isChecked("Armor")).toBe(false);
});

test("checked state follows the selection", () => {
  setup(["main", "sub", "helm"]);
  expect(isChecked("Weapon")).toBe(true);
  expect(isChecked("Armor")).toBe(false);
});

test("an option with no keys is never checked", () => {
  setup(["main", "sub", "helm", "body"]);
  expect(isChecked("Empty")).toBe(false);
});

test("checking adds the option's keys to the selection, without duplicates", () => {
  const onChange = setup(["helm", "sub"]);
  fireEvent.click(tag("Weapon"));
  expect(onChange).toHaveBeenCalledWith(["helm", "sub", "main"]);
});

test("unchecking removes only that option's keys", () => {
  const onChange = setup(["main", "sub", "helm", "other"]);
  fireEvent.click(tag("Weapon"));
  expect(onChange).toHaveBeenCalledWith(["helm", "other"]);
});

test("unchecking removes keys shared with another option too", () => {
  // "sub" is in both; unchecking Armor drops it, so Weapon unchecks as well.
  const Harness = () => {
    const [keys, setKeys] = useState<React.Key[]>([
      "main",
      "sub",
      "helm",
      "body",
    ]);
    return (
      <TypeFilterToggle
        options={options}
        selectedRowKeys={keys}
        onChange={setKeys}
      />
    );
  };
  render(<Harness />);
  expect(isChecked("Weapon")).toBe(true);
  expect(isChecked("Armor")).toBe(true);
  fireEvent.click(tag("Armor"));
  expect(isChecked("Armor")).toBe(false);
  expect(isChecked("Weapon")).toBe(false);
  fireEvent.click(tag("Weapon"));
  expect(isChecked("Weapon")).toBe(true);
});
