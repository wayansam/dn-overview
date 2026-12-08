import { configureStore } from "@reduxjs/toolkit";
import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { Provider } from "react-redux";
import { TAB_KEY } from "../constants/Common.constants";
import { TodoEntry } from "../interface/Todo.interface";
import allReducers from "../slice";
import { importTodos } from "../slice/Todo.reducer";
import { todoExportToText } from "../utils/todoStorage.util";
import TodoTransfer from "./TodoTransfer";

const entry = (id: string): TodoEntry => ({
  id,
  title: `Todo ${id}`,
  tabKey: TAB_KEY.eqAncient,
  materials: { Gold: 10 },
  state: {},
  createdAt: "2026-11-30T10:00:00+08:00",
  updatedAt: "2026-11-30T10:00:00+08:00",
});

let writeText: ReturnType<typeof vi.fn>;

beforeEach(() => {
  localStorage.clear();
  writeText = vi.fn().mockResolvedValue(undefined);
  Object.defineProperty(navigator, "clipboard", {
    value: { writeText },
    configurable: true,
  });
});

afterEach(() => {
  vi.restoreAllMocks();
});

const setup = (existing: TodoEntry[] = [], compact = false) => {
  const store = configureStore({ reducer: allReducers });
  store.dispatch(importTodos({ entries: existing, mode: "replace" }));
  render(
    <Provider store={store}>
      <TodoTransfer compact={compact} />
    </Provider>,
  );
  const ids = () => store.getState().Todo.entries.map((item) => item.id);
  return { store, ids };
};

const openMenu = () =>
  fireEvent.click(screen.getByRole("button", { name: /Export \/ Import/ }));

const menuItem = (name: string) =>
  screen.getByRole("menuitem", { name: new RegExp(name) });

const chooseFile = async (content: string) => {
  const input = screen.getByLabelText("Import todo file") as HTMLInputElement;
  const file = new File([content], "todo.json", { type: "application/json" });
  await act(async () => {
    fireEvent.change(input, { target: { files: [file] } });
  });
  return input;
};

const importDialog = () =>
  waitFor(() => {
    const dialog = document.querySelector<HTMLElement>(".ant-modal-confirm");
    expect(dialog).toHaveTextContent("Import todos");
    return dialog!;
  });

const openPaste = (text: string) => {
  openMenu();
  fireEvent.click(menuItem("Import text"));
  fireEvent.change(screen.getByLabelText("Todo text to import"), {
    target: { value: text },
  });
};

const pasteDialog = () =>
  screen.getByText("Paste the text from Export as text.").closest(
    ".ant-modal",
  ) as HTMLElement;

describe("menu", () => {
  test("compact mode shows an icon button with the same menu", () => {
    setup([entry("a")], true);
    const button = screen.getByRole("button", { name: "Export / Import" });
    expect(button).not.toHaveTextContent("Export / Import");
    fireEvent.click(button);
    expect(menuItem("Export file")).toBeInTheDocument();
  });

  test("export is disabled with no todos, import is not", () => {
    setup();
    openMenu();
    expect(menuItem("Export file")).toHaveAttribute("aria-disabled", "true");
    expect(menuItem("Export as text")).toHaveAttribute("aria-disabled", "true");
    expect(menuItem("Import file")).not.toHaveAttribute("aria-disabled", "true");
    expect(menuItem("Import text")).not.toHaveAttribute("aria-disabled", "true");
  });
});

describe("export", () => {
  test("downloads a dated JSON file of the todos", async () => {
    let blob: Blob | undefined;
    const createObjectURL = vi.fn((value: Blob) => {
      blob = value;
      return "blob:todo";
    });
    const revokeObjectURL = vi.fn();
    Object.assign(URL, { createObjectURL, revokeObjectURL });
    const click = vi
      .spyOn(HTMLAnchorElement.prototype, "click")
      .mockImplementation(() => {});

    setup([entry("a"), entry("b")]);
    openMenu();
    fireEvent.click(menuItem("Export file"));

    expect(click).toHaveBeenCalledTimes(1);
    const link = click.mock.contexts[0] as HTMLAnchorElement;
    expect(link.download).toMatch(/^dn-overview-todo-\d{4}-\d{2}-\d{2}\.json$/);
    expect(link.href).toBe("blob:todo");
    expect(revokeObjectURL).toHaveBeenCalledWith("blob:todo");
    const saved = JSON.parse(await blob!.text());
    expect(saved.kind).toBe("dn-overview-todo");
    expect(saved.entries.map((item: TodoEntry) => item.id)).toEqual(["a", "b"]);
  });

  test("shows the todos as text and copies it", async () => {
    setup([entry("a")]);
    openMenu();
    fireEvent.click(menuItem("Export as text"));

    const text = (screen.getByLabelText("Todo text") as HTMLTextAreaElement)
      .value;
    expect(JSON.parse(text).entries[0].id).toBe("a");

    fireEvent.click(screen.getByRole("button", { name: /Copy/ }));
    expect(writeText).toHaveBeenCalledWith(text);
    expect(await screen.findByText("Copied")).toBeInTheDocument();
  });

  test("tells the user to select the text when copying is blocked", async () => {
    writeText.mockRejectedValue(new Error("denied"));
    setup([entry("a")]);
    openMenu();
    fireEvent.click(menuItem("Export as text"));
    fireEvent.click(screen.getByRole("button", { name: /Copy/ }));
    expect(
      await screen.findByText(
        "Copy blocked by the browser, select the text instead",
      ),
    ).toBeInTheDocument();
  });
});

describe("import file", () => {
  test("the menu item opens the file picker", () => {
    setup();
    const click = vi.spyOn(
      screen.getByLabelText("Import todo file") as HTMLInputElement,
      "click",
    );
    openMenu();
    fireEvent.click(menuItem("Import file"));
    expect(click).toHaveBeenCalledTimes(1);
  });

  test("Add keeps current todos, the imported one wins on the same id", async () => {
    const imported = { ...entry("b"), title: "Imported b" };
    const { store, ids } = setup([entry("a"), entry("b")]);
    const input = await chooseFile(todoExportToText([imported, entry("c")]));
    // Cleared so choosing the same file again still triggers a change.
    expect(input.value).toBe("");

    const dialog = await importDialog();
    expect(dialog).toHaveTextContent("2 todo(s).");
    expect(dialog).toHaveTextContent("Add keeps your 2 todo(s)");
    fireEvent.click(within(dialog).getByRole("button", { name: "Add" }));

    expect(ids()).toEqual(["b", "c", "a"]);
    expect(
      store.getState().Todo.entries.find((item) => item.id === "b")?.title,
    ).toBe("Imported b");
    expect(await screen.findByText("Imported 2 todo(s)")).toBeInTheDocument();
  });

  test("Replace removes current todos first", async () => {
    const { ids } = setup([entry("a"), entry("b")]);
    await chooseFile(todoExportToText([entry("c")]));
    const dialog = await importDialog();
    fireEvent.click(within(dialog).getByRole("button", { name: "Replace" }));
    expect(ids()).toEqual(["c"]);
    expect(await screen.findByText("Imported 1 todo(s)")).toBeInTheDocument();
  });

  test("Cancel keeps the todos as they are", async () => {
    const { ids } = setup([entry("a")]);
    await chooseFile(todoExportToText([entry("c")]));
    const dialog = await importDialog();
    fireEvent.click(within(dialog).getByRole("button", { name: "Cancel" }));
    await act(async () => {});
    expect(ids()).toEqual(["a"]);
  });

  test.each([
    ["not JSON", "{oops", "This is not a Todo export (not valid JSON)."],
    ["a full backup", '{"app":"dn-overview","version":1,"data":{}}', "This is not a Todo export."],
    [
      "a newer version",
      '{"kind":"dn-overview-todo","version":999,"entries":[]}',
      "This export was made by a newer version, reload the page and try again.",
    ],
    [
      "no usable todo",
      '{"kind":"dn-overview-todo","version":1,"entries":[{"id":"x","tabKey":"Gone"}]}',
      "This export has no todo.",
    ],
  ])("shows an error for %s and changes nothing", async (_, content, error) => {
    const { ids } = setup([entry("a")]);
    await chooseFile(content);
    expect(await screen.findByText(error)).toBeInTheDocument();
    expect(document.querySelector(".ant-modal-confirm")).toBeNull();
    expect(ids()).toEqual(["a"]);
  });

  test("ignores closing the picker without a file", async () => {
    setup();
    await act(async () => {
      fireEvent.change(screen.getByLabelText("Import todo file"), {
        target: { files: [] },
      });
    });
    expect(document.querySelector(".ant-modal-confirm")).toBeNull();
  });
});

describe("import text", () => {
  test("Import stays disabled until something is pasted", () => {
    setup();
    openPaste("   ");
    expect(
      within(pasteDialog()).getByRole("button", { name: "Import" }),
    ).toBeDisabled();
  });

  test("valid text goes to the same Add / Replace choice", async () => {
    const { ids } = setup([entry("a")]);
    openPaste(todoExportToText([entry("c")]));
    fireEvent.click(within(pasteDialog()).getByRole("button", { name: "Import" }));
    const dialog = await importDialog();
    fireEvent.click(within(dialog).getByRole("button", { name: "Add" }));
    expect(ids()).toEqual(["c", "a"]);
  });

  test("invalid text shows the error in place until the text is edited", () => {
    const { ids } = setup([entry("a")]);
    openPaste("not an export");
    fireEvent.click(within(pasteDialog()).getByRole("button", { name: "Import" }));

    const error = "This is not a Todo export (not valid JSON).";
    expect(within(pasteDialog()).getByText(error)).toBeInTheDocument();
    expect(document.querySelector(".ant-modal-confirm")).toBeNull();
    expect(ids()).toEqual(["a"]);

    fireEvent.change(screen.getByLabelText("Todo text to import"), {
      target: { value: "not an export!" },
    });
    expect(screen.queryByText(error)).not.toBeInTheDocument();
  });

  test("reopening starts with an empty box and no error", () => {
    setup();
    openPaste("not an export");
    fireEvent.click(within(pasteDialog()).getByRole("button", { name: "Import" }));
    fireEvent.click(within(pasteDialog()).getByRole("button", { name: "Cancel" }));

    openMenu();
    fireEvent.click(menuItem("Import text"));
    expect(
      (screen.getByLabelText("Todo text to import") as HTMLTextAreaElement)
        .value,
    ).toBe("");
    expect(
      screen.queryByText("This is not a Todo export (not valid JSON)."),
    ).not.toBeInTheDocument();
  });
});
