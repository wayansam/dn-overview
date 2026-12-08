import { fireEvent, render, screen, within } from "@testing-library/react";
import ReorderListModal, { ReorderItem } from "./ReorderListModal";

const items: ReorderItem[] = [
  { id: "a", content: "Alpha" },
  { id: "b", content: "Bravo" },
  { id: "c", content: "Charlie" },
  { id: "d", content: "Delta" },
];

const setup = (props: Partial<Parameters<typeof ReorderListModal>[0]> = {}) => {
  const onSave = vi.fn();
  const onClose = vi.fn();
  const view = render(
    <ReorderListModal
      title="Reorder"
      open
      items={items}
      onSave={onSave}
      onClose={onClose}
      {...props}
    />,
  );
  return { onSave, onClose, ...view };
};

// The four move buttons of the row showing `text`: top, up, down, bottom.
const rowButtons = (text: string) => {
  const row = screen.getByText(text).closest(".ant-list-item") as HTMLElement;
  const [top, up, down, bottom] = within(row).getAllByRole("button");
  return { top, up, down, bottom };
};

const shownOrder = () =>
  Array.from(document.querySelectorAll(".ant-list-item")).map((row) =>
    row.textContent?.replace(/^\d+\./, ""),
  );

const save = () => fireEvent.click(screen.getByRole("button", { name: "Save" }));

test("shows the items numbered in the given order", () => {
  setup();
  expect(screen.getByText("Reorder")).toBeInTheDocument();
  expect(shownOrder()).toEqual(["Alpha", "Bravo", "Charlie", "Delta"]);
  expect(screen.getByText("1.")).toBeInTheDocument();
  expect(screen.getByText("4.")).toBeInTheDocument();
});

test("saving without changes keeps the order, then closes", () => {
  const { onSave, onClose } = setup();
  save();
  expect(onSave).toHaveBeenCalledWith(["a", "b", "c", "d"]);
  expect(onClose).toHaveBeenCalledTimes(1);
});

test("moves an item up and down one place", () => {
  const { onSave } = setup();
  fireEvent.click(rowButtons("Charlie").up);
  expect(shownOrder()).toEqual(["Alpha", "Charlie", "Bravo", "Delta"]);
  fireEvent.click(rowButtons("Alpha").down);
  expect(shownOrder()).toEqual(["Charlie", "Alpha", "Bravo", "Delta"]);
  save();
  expect(onSave).toHaveBeenCalledWith(["c", "a", "b", "d"]);
});

test("moves an item to the top and to the bottom", () => {
  const { onSave } = setup();
  fireEvent.click(rowButtons("Charlie").top);
  expect(shownOrder()).toEqual(["Charlie", "Alpha", "Bravo", "Delta"]);
  fireEvent.click(rowButtons("Alpha").bottom);
  expect(shownOrder()).toEqual(["Charlie", "Bravo", "Delta", "Alpha"]);
  save();
  expect(onSave).toHaveBeenCalledWith(["c", "b", "d", "a"]);
});

test("cannot move the first item up or the last item down", () => {
  setup();
  const first = rowButtons("Alpha");
  expect(first.top).toBeDisabled();
  expect(first.up).toBeDisabled();
  expect(first.down).toBeEnabled();
  expect(first.bottom).toBeEnabled();
  const last = rowButtons("Delta");
  expect(last.top).toBeEnabled();
  expect(last.up).toBeEnabled();
  expect(last.down).toBeDisabled();
  expect(last.bottom).toBeDisabled();
});

test("a single item cannot move at all", () => {
  setup({ items: [items[0]] });
  const { top, up, down, bottom } = rowButtons("Alpha");
  [top, up, down, bottom].forEach((button) => expect(button).toBeDisabled());
});

test("cancel closes without saving", () => {
  const { onSave, onClose } = setup();
  fireEvent.click(rowButtons("Delta").top);
  fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
  expect(onSave).not.toHaveBeenCalled();
  expect(onClose).toHaveBeenCalledTimes(1);
});

test("reopening drops unsaved moves and starts from the items given", () => {
  const { rerender, onSave, onClose } = setup();
  fireEvent.click(rowButtons("Delta").top);
  expect(shownOrder()[0]).toBe("Delta");

  const props = { title: "Reorder", items, onSave, onClose };
  rerender(<ReorderListModal {...props} open={false} />);
  rerender(<ReorderListModal {...props} open />);
  expect(shownOrder()).toEqual(["Alpha", "Bravo", "Charlie", "Delta"]);
});

test("picks up items that changed while closed", () => {
  const onSave = vi.fn();
  const props = { title: "Reorder", onSave, onClose: vi.fn() };
  const { rerender } = render(
    <ReorderListModal {...props} items={items} open={false} />,
  );
  const changed = [items[3], items[1]];
  rerender(<ReorderListModal {...props} items={changed} open />);
  expect(shownOrder()).toEqual(["Delta", "Bravo"]);
  save();
  expect(onSave).toHaveBeenCalledWith(["d", "b"]);
});
