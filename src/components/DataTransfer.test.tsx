import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { LS_KEYS } from "../constants/localStorage.constants";
import { backupToText, createBackup, page } from "../utils/backup.util";
import DataTransfer from "./DataTransfer";

const characters = JSON.stringify({
  version: 1,
  characters: [{ id: "c1" }, { id: "c2" }],
  groups: [{ id: "g1" }],
});

let reload: ReturnType<typeof vi.spyOn>;
let writeText: ReturnType<typeof vi.fn>;

beforeEach(() => {
  localStorage.clear();
  reload = vi.spyOn(page, "reload").mockImplementation(() => {});
  writeText = vi.fn().mockResolvedValue(undefined);
  Object.defineProperty(navigator, "clipboard", {
    value: { writeText },
    configurable: true,
  });
});

afterEach(() => {
  vi.restoreAllMocks();
});

// A backup made in "another browser", then this browser's data reset.
const backupText = () => {
  localStorage.setItem(LS_KEYS.characters, characters);
  localStorage.setItem(LS_KEYS.tasks, '{"entries":[{}, {}, {}]}');
  localStorage.setItem(LS_KEYS.todos, '{"entries":[{}]}');
  const text = backupToText(createBackup());
  localStorage.clear();
  localStorage.setItem(LS_KEYS.dark_mode, "true");
  return text;
};

const confirmDialog = () =>
  waitFor(() => {
    const dialog = document.querySelector<HTMLElement>(".ant-modal-confirm");
    expect(dialog).toHaveTextContent("Replace the data in this browser?");
    return dialog!;
  });

const chooseFile = async (content: string) => {
  const input = screen.getByLabelText("Backup file") as HTMLInputElement;
  const file = new File([content], "backup.json", { type: "application/json" });
  await act(async () => {
    fireEvent.change(input, { target: { files: [file] } });
  });
  return input;
};

const openPaste = (text: string) => {
  fireEvent.click(screen.getByRole("button", { name: /Import text/ }));
  fireEvent.change(screen.getByLabelText("Backup text to import"), {
    target: { value: text },
  });
};

const pasteDialog = () =>
  screen.getByText("Paste the text from Export as text.").closest(
    ".ant-modal",
  ) as HTMLElement;

describe("export", () => {
  test("downloads a dated JSON file of the saved data", async () => {
    localStorage.setItem(LS_KEYS.characters, characters);
    let blob: Blob | undefined;
    const createObjectURL = vi.fn((value: Blob) => {
      blob = value;
      return "blob:backup";
    });
    const revokeObjectURL = vi.fn();
    Object.assign(URL, { createObjectURL, revokeObjectURL });
    const click = vi
      .spyOn(HTMLAnchorElement.prototype, "click")
      .mockImplementation(() => {});

    render(<DataTransfer />);
    fireEvent.click(screen.getByRole("button", { name: /Export file/ }));

    expect(click).toHaveBeenCalledTimes(1);
    const link = click.mock.contexts[0] as HTMLAnchorElement;
    expect(link.download).toMatch(/^dn-overview-backup-\d{4}-\d{2}-\d{2}\.json$/);
    expect(link.href).toBe("blob:backup");
    expect(revokeObjectURL).toHaveBeenCalledWith("blob:backup");
    expect(blob?.type).toBe("application/json");
    const saved = JSON.parse(await blob!.text());
    expect(saved.data[LS_KEYS.characters]).toBe(characters);
  });

  test("shows the backup as text and copies it", async () => {
    localStorage.setItem(LS_KEYS.characters, characters);
    render(<DataTransfer />);
    fireEvent.click(screen.getByRole("button", { name: /Export as text/ }));

    const text = (screen.getByLabelText("Backup text") as HTMLTextAreaElement)
      .value;
    expect(JSON.parse(text).data[LS_KEYS.characters]).toBe(characters);

    fireEvent.click(screen.getByRole("button", { name: /Copy/ }));
    expect(writeText).toHaveBeenCalledWith(text);
    expect(await screen.findByText("Copied")).toBeInTheDocument();
  });

  test("tells the user to select the text when copying is blocked", async () => {
    writeText.mockRejectedValue(new Error("denied"));
    render(<DataTransfer />);
    fireEvent.click(screen.getByRole("button", { name: /Export as text/ }));
    fireEvent.click(screen.getByRole("button", { name: /Copy/ }));
    expect(
      await screen.findByText(
        "Copy blocked by the browser, select the text instead",
      ),
    ).toBeInTheDocument();
  });
});

describe("import file", () => {
  test("the button opens the file picker", () => {
    render(<DataTransfer />);
    const click = vi.spyOn(
      screen.getByLabelText("Backup file") as HTMLInputElement,
      "click",
    );
    fireEvent.click(screen.getByRole("button", { name: /Import file/ }));
    expect(click).toHaveBeenCalledTimes(1);
  });

  test("asks first, then replaces the data and reloads", async () => {
    const text = backupText();
    render(<DataTransfer />);
    const input = await chooseFile(text);
    // Cleared so choosing the same file again still triggers a change.
    expect(input.value).toBe("");

    const dialog = await confirmDialog();
    expect(dialog).toHaveTextContent(
      "2 character(s), 1 ID(s), 3 Weekly [Account] task(s), 1 todo(s)",
    );
    // Nothing is replaced until confirmed.
    expect(localStorage.getItem(LS_KEYS.characters)).toBeNull();

    fireEvent.click(within(dialog).getByRole("button", { name: "Import" }));
    await waitFor(() => expect(reload).toHaveBeenCalledTimes(1));
    expect(localStorage.getItem(LS_KEYS.characters)).toBe(characters);
    // Not in the backup, so removed.
    expect(localStorage.getItem(LS_KEYS.dark_mode)).toBeNull();
  });

  test("cancelling the confirmation keeps the data", async () => {
    const text = backupText();
    render(<DataTransfer />);
    await chooseFile(text);
    const dialog = await confirmDialog();
    fireEvent.click(within(dialog).getByRole("button", { name: "Cancel" }));

    // Let antd run its close handlers.
    await act(async () => {});
    expect(reload).not.toHaveBeenCalled();
    expect(localStorage.getItem(LS_KEYS.dark_mode)).toBe("true");
    expect(localStorage.getItem(LS_KEYS.characters)).toBeNull();
  });

  test.each([
    ["not JSON", "{oops", "This is not a DN Overview backup (not valid JSON)."],
    ["another app's file", '{"app":"other"}', "This is not a DN Overview backup."],
    [
      "a newer version",
      '{"app":"dn-overview","version":999,"data":{}}',
      "This backup was made by a newer version, reload the page and try again.",
    ],
    ["no data", '{"app":"dn-overview","version":1}', "This backup has no data."],
  ])("shows an error for %s and changes nothing", async (_, content, error) => {
    localStorage.setItem(LS_KEYS.dark_mode, "true");
    render(<DataTransfer />);
    await chooseFile(content);
    expect(await screen.findByText(error)).toBeInTheDocument();
    expect(
      document.querySelector(".ant-modal-confirm"),
    ).toBeNull();
    expect(localStorage.getItem(LS_KEYS.dark_mode)).toBe("true");
  });

  test("ignores closing the picker without a file", async () => {
    render(<DataTransfer />);
    const input = screen.getByLabelText("Backup file");
    await act(async () => {
      fireEvent.change(input, { target: { files: [] } });
    });
    expect(
      document.querySelector(".ant-modal-confirm"),
    ).toBeNull();
  });
});

describe("import text", () => {
  test("Import stays disabled until something is pasted", () => {
    render(<DataTransfer />);
    openPaste("   ");
    expect(
      within(pasteDialog()).getByRole("button", { name: "Import" }),
    ).toBeDisabled();
  });

  test("valid text goes to the same confirmation", async () => {
    const text = backupText();
    render(<DataTransfer />);
    openPaste(text);
    fireEvent.click(within(pasteDialog()).getByRole("button", { name: "Import" }));

    const dialog = await confirmDialog();
    fireEvent.click(within(dialog).getByRole("button", { name: "Import" }));
    await waitFor(() => expect(reload).toHaveBeenCalledTimes(1));
    expect(localStorage.getItem(LS_KEYS.characters)).toBe(characters);
  });

  test("invalid text shows the error in place until the text is edited", () => {
    render(<DataTransfer />);
    openPaste("not a backup");
    fireEvent.click(within(pasteDialog()).getByRole("button", { name: "Import" }));

    const error = "This is not a DN Overview backup (not valid JSON).";
    expect(within(pasteDialog()).getByText(error)).toBeInTheDocument();
    expect(
      document.querySelector(".ant-modal-confirm"),
    ).toBeNull();

    fireEvent.change(screen.getByLabelText("Backup text to import"), {
      target: { value: "not a backup!" },
    });
    expect(screen.queryByText(error)).not.toBeInTheDocument();
  });

  test("reopening starts with an empty box and no error", () => {
    render(<DataTransfer />);
    openPaste("not a backup");
    fireEvent.click(within(pasteDialog()).getByRole("button", { name: "Import" }));
    fireEvent.click(within(pasteDialog()).getByRole("button", { name: "Cancel" }));

    fireEvent.click(screen.getByRole("button", { name: /Import text/ }));
    expect(
      (screen.getByLabelText("Backup text to import") as HTMLTextAreaElement)
        .value,
    ).toBe("");
    expect(
      screen.queryByText("This is not a DN Overview backup (not valid JSON)."),
    ).not.toBeInTheDocument();
  });
});
