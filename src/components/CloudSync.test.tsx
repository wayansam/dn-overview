import { configureStore } from "@reduxjs/toolkit";
import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { StrictMode } from "react";
import { Provider } from "react-redux";
import { LS_KEYS } from "../constants/localStorage.constants";
import allReducers from "../slice";
import { setHasUnsavedChanges, setIsDarkMode } from "../slice/UIState.reducer";
import { page } from "../utils/backup.util";
import { emptyTaskStore } from "../utils/taskStorage.util";
import { getAllRewardNames } from "../utils/weeklyReward.util";
import { SyncError, syncClient } from "../utils/syncClient.util";
import { loadSyncState, saveSyncState } from "../utils/syncState.util";
import { CloudSyncProvider, SYNC_TIMING } from "./CloudSync";
import DataTransfer from "./DataTransfer";
import SyncPanel from "./SyncPanel";

// Syncing once signed in, shown through Setting's panel. Signing in is in
// SyncPanel.test.tsx.
const alice = { id: "u1", name: "Alice", provider: "discord" };
const gtag = vi.fn();
const timing = { ...SYNC_TIMING };
// A value the task loader keeps, to recognize the cloud's copy.
const REWARD = getAllRewardNames()[0];
const cloudTasks = JSON.stringify({
  ...emptyTaskStore(),
  shownRewards: [REWARD],
});

const renderPanel = () => {
  const store = configureStore({ reducer: allReducers });
  render(
    <StrictMode>
      <Provider store={store}>
        <CloudSyncProvider>
          <SyncPanel />
          <DataTransfer />
        </CloudSyncProvider>
      </Provider>
    </StrictMode>,
  );
  return store;
};

const click = async (name: string | RegExp) =>
  act(async () => {
    fireEvent.click(screen.getByRole("button", { name }));
  });

// Waits for the sync running in the background to finish.
const settle = () =>
  waitFor(() =>
    expect(screen.getByRole("button", { name: /Sign out/ })).toBeEnabled(),
  );

// Signed in on a device that has synced before; the start sync has run.
const renderSignedIn = async () => {
  vi.mocked(syncClient.mayBeSignedIn).mockReturnValue(true);
  vi.mocked(syncClient.getUser).mockResolvedValue(alice);
  saveSyncState({
    ...loadSyncState(alice.id),
    lastSyncedAt: "2026-12-18T08:00:00.000Z",
  });
  const store = renderPanel();
  await screen.findByText("Alice");
  await settle();
  return store;
};

beforeEach(() => {
  localStorage.clear();
  gtag.mockReset();
  window.gtag = gtag;
  SYNC_TIMING.uploadDelayMs = 0;
  vi.spyOn(page, "reload").mockImplementation(() => {});
  vi.spyOn(syncClient, "mayBeSignedIn").mockReturnValue(false);
  vi.spyOn(syncClient, "isSignInReturn").mockReturnValue(false);
  vi.spyOn(syncClient, "getUser").mockResolvedValue(null);
  vi.spyOn(syncClient, "signIn").mockResolvedValue();
  vi.spyOn(syncClient, "signInWithTestEmail").mockResolvedValue();
  vi.spyOn(syncClient, "signOut").mockResolvedValue();
  vi.spyOn(syncClient, "isConfigured").mockReturnValue(true);
  vi.spyOn(syncClient, "pull").mockResolvedValue([]);
  vi.spyOn(syncClient, "push").mockImplementation(async (changes) =>
    changes.map(({ key, base_revision }) => ({
      key,
      status: "ok",
      revision: base_revision + 1,
    })),
  );
});

afterEach(() => {
  delete window.gtag;
  Object.assign(SYNC_TIMING, timing);
  vi.restoreAllMocks();
});

describe("signed in", () => {
  test("syncs on start, uploading what changed while away", async () => {
    localStorage.setItem(LS_KEYS.todos, "{}");
    await renderSignedIn();
    expect(syncClient.pull).toHaveBeenCalledTimes(1);
    expect(syncClient.push).toHaveBeenCalledTimes(1);
    expect(screen.queryByText(/Not synced yet/)).not.toBeInTheDocument();
  });

  test("uploads a change by itself, without downloading", async () => {
    const store = await renderSignedIn();
    act(() => {
      localStorage.setItem(LS_KEYS.dark_mode, "true");
      store.dispatch(setIsDarkMode(true));
    });
    await waitFor(() =>
      expect(syncClient.push).toHaveBeenCalledWith([
        { key: LS_KEYS.dark_mode, value: "true", base_revision: 0 },
      ]),
    );
    expect(syncClient.pull).toHaveBeenCalledTimes(1);
    expect(gtag).toHaveBeenCalledWith("event", "sync_upload", {
      trigger: "auto",
      size_kb: 1,
    });
    expect(await screen.findByText("Saved to the cloud")).toBeInTheDocument();
  });

  test("says so while a slow sync runs", async () => {
    SYNC_TIMING.progressDelayMs = 0;
    const store = await renderSignedIn();
    let answer = () => {};
    vi.mocked(syncClient.push).mockReturnValue(
      new Promise((resolve) => {
        answer = () =>
          resolve([{ key: LS_KEYS.dark_mode, status: "ok", revision: 1 }]);
      }),
    );
    act(() => {
      localStorage.setItem(LS_KEYS.dark_mode, "true");
      store.dispatch(setIsDarkMode(true));
    });
    expect(
      await screen.findByText("Syncing with the cloud…"),
    ).toBeInTheDocument();
    await act(async () => answer());
    expect(await screen.findByText("Saved to the cloud")).toBeInTheDocument();
  });

  test("a check that finds nothing shows nothing", async () => {
    await renderSignedIn();
    expect(screen.queryByText(/the cloud/)).not.toBeInTheDocument();
  });

  test("uploads at once when the tab is hidden", async () => {
    SYNC_TIMING.uploadDelayMs = 60 * 60 * 1000;
    const store = await renderSignedIn();
    act(() => {
      localStorage.setItem(LS_KEYS.dark_mode, "true");
      store.dispatch(setIsDarkMode(true));
    });
    expect(syncClient.push).not.toHaveBeenCalled();
    const visibility = vi
      .spyOn(document, "visibilityState", "get")
      .mockReturnValue("hidden");
    act(() => {
      document.dispatchEvent(new Event("visibilitychange"));
    });
    visibility.mockRestore();
    await waitFor(() => expect(syncClient.push).toHaveBeenCalledTimes(1));
  });

  test("a store change that changed nothing sends nothing", async () => {
    const store = await renderSignedIn();
    act(() => {
      store.dispatch(setIsDarkMode(true));
    });
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(syncClient.push).not.toHaveBeenCalled();
  });

  test("shows a download without reloading", async () => {
    vi.mocked(syncClient.pull).mockResolvedValue([
      { key: LS_KEYS.tasks, value: cloudTasks, revision: 1 },
      { key: LS_KEYS.dark_mode, value: "true", revision: 1 },
    ]);
    const store = await renderSignedIn();
    expect(store.getState().Task.shownRewards).toEqual([REWARD]);
    expect(store.getState().UIState.isDarkMode).toBe(true);
    expect(page.reload).not.toHaveBeenCalled();
    expect(gtag).toHaveBeenCalledWith("event", "sync_download", {
      reason: "start",
      size_kb: 1,
    });
    expect(
      await screen.findByText("Updated from the cloud: Tasks, Settings"),
    ).toBeInTheDocument();
  });

  test("looks for changes when the tab is opened again", async () => {
    await renderSignedIn();
    act(() => {
      window.dispatchEvent(new Event("focus"));
    });
    // Too soon after the last check.
    expect(syncClient.pull).toHaveBeenCalledTimes(1);
    SYNC_TIMING.focusGapMs = 0;
    vi.mocked(syncClient.pull).mockResolvedValue([
      { key: LS_KEYS.dark_mode, value: "true", revision: 1 },
    ]);
    act(() => {
      window.dispatchEvent(new Event("focus"));
    });
    await waitFor(() =>
      expect(gtag).toHaveBeenCalledWith("event", "sync_download", {
        reason: "focus",
        size_kb: 1,
      }),
    );
  });

  test("waits for unsaved edits before replacing data", async () => {
    const store = await renderSignedIn();
    act(() => {
      store.dispatch(setHasUnsavedChanges(true));
    });
    vi.mocked(syncClient.pull).mockResolvedValue([
      { key: LS_KEYS.tasks, value: cloudTasks, revision: 1 },
    ]);
    await click(/Sync now/);
    await settle();
    expect(localStorage.getItem(LS_KEYS.tasks)).toBeNull();
    act(() => {
      store.dispatch(setHasUnsavedChanges(false));
    });
    await waitFor(() =>
      expect(store.getState().Task.shownRewards).toEqual([REWARD]),
    );
  });

  test("another tab's save shows here too", async () => {
    const store = renderPanel();
    localStorage.setItem(LS_KEYS.tasks, cloudTasks);
    act(() => {
      window.dispatchEvent(
        new StorageEvent("storage", {
          key: LS_KEYS.tasks,
          storageArea: localStorage,
        }),
      );
    });
    expect(store.getState().Task.shownRewards).toEqual([REWARD]);
  });

  test("an automatic sync asks about conflicts without interrupting", async () => {
    localStorage.setItem(LS_KEYS.tasks, '"device"');
    localStorage.setItem(LS_KEYS.todos, '"device"');
    vi.mocked(syncClient.pull).mockResolvedValue([
      { key: LS_KEYS.tasks, value: '"cloud"', revision: 4 },
    ]);
    await renderSignedIn();
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(
      screen.getByText("Waiting for your choice: Tasks"),
    ).toBeInTheDocument();
    expect(
      await screen.findByText("Cloud Sync needs your choice"),
    ).toBeInTheDocument();
    // The rest synced anyway.
    expect(syncClient.push).toHaveBeenCalledWith([
      { key: LS_KEYS.todos, value: '"device"', base_revision: 0 },
    ]);
    // Choose on the notice opens the question.
    const notice = screen
      .getByText("Cloud Sync needs your choice")
      .closest(".ant-notification-notice") as HTMLElement;
    await act(async () => {
      fireEvent.click(within(notice).getByRole("button", { name: "Choose" }));
    });
    expect(await screen.findByRole("dialog")).toHaveTextContent(
      "different versions of: Tasks.",
    );
  });

  test.each([
    ["Keep cloud", '"cloud"'],
    ["Keep this device", '"device"'],
    ["Close", '"device"'],
  ])("conflict: %s", async (button, kept) => {
    localStorage.setItem(LS_KEYS.tasks, '"device"');
    vi.mocked(syncClient.pull).mockResolvedValue([
      { key: LS_KEYS.tasks, value: '"cloud"', revision: 4 },
    ]);
    await renderSignedIn();
    await click(/Sync now/);
    const dialog = await screen.findByRole("dialog");
    expect(dialog).toHaveTextContent("different versions of: Tasks.");
    expect(
      within(dialog).getByRole("button", { name: /Export this device/ }),
    ).toBeInTheDocument();
    // Nothing is replaced before the answer.
    expect(localStorage.getItem(LS_KEYS.tasks)).toBe('"device"');
    await click(button);
    await settle();
    expect(localStorage.getItem(LS_KEYS.tasks)).toBe(kept);
    expect(page.reload).not.toHaveBeenCalled();
    expect(syncClient.push).toHaveBeenCalledTimes(
      button === "Keep this device" ? 1 : 0,
    );
    expect(
      screen.queryByText(/Waiting for your choice/) !== null,
    ).toBe(button === "Close");
  });

  test.each([
    ["offline", "Can't reach the sync server"],
    ["limit", "You've reached the sync limit"],
    ["blocked", "Sync is turned off for this account"],
  ] as const)("explains %s", async (code, text) => {
    await renderSignedIn();
    vi.mocked(syncClient.pull).mockRejectedValue(new SyncError(code));
    await click(/Sync now/);
    expect(await screen.findByText(new RegExp(text))).toBeInTheDocument();
    expect(
      screen.getByText("Your data is safe in this browser."),
    ).toBeInTheDocument();
    expect(gtag).toHaveBeenCalledWith("event", "sync_error", { code });
  });

  test("stays quiet when offline, and tries again when back online", async () => {
    vi.mocked(syncClient.pull).mockRejectedValue(new SyncError("offline"));
    await renderSignedIn();
    expect(
      screen.queryByText(/Can't reach the sync server/),
    ).not.toBeInTheDocument();
    expect(gtag).not.toHaveBeenCalledWith("event", "sync_error", {
      code: "offline",
    });
    vi.mocked(syncClient.pull).mockResolvedValue([]);
    act(() => {
      window.dispatchEvent(new Event("online"));
    });
    await waitFor(() => expect(syncClient.pull).toHaveBeenCalledTimes(2));
  });

  test("stops syncing by itself when blocked", async () => {
    vi.mocked(syncClient.pull).mockRejectedValue(new SyncError("blocked"));
    const store = await renderSignedIn();
    expect(
      screen.getByText(/Sync is turned off for this account/),
    ).toBeInTheDocument();
    act(() => {
      localStorage.setItem(LS_KEYS.dark_mode, "true");
      store.dispatch(setIsDarkMode(true));
    });
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(syncClient.push).not.toHaveBeenCalled();
  });

  test("an expired sign-in offers to sign in again", async () => {
    await renderSignedIn();
    vi.mocked(syncClient.pull).mockRejectedValue(new SyncError("signed_out"));
    await click(/Sync now/);
    expect(
      await screen.findByRole("button", { name: /Sign in to sync/ }),
    ).toBeInTheDocument();
  });

  test("names what was too large to upload", async () => {
    localStorage.setItem(LS_KEYS.todos, "{}");
    vi.mocked(syncClient.push).mockResolvedValue([
      { key: LS_KEYS.todos, status: "too_large", revision: null },
    ]);
    await renderSignedIn();
    expect(
      await screen.findByText("Could not upload: Todos"),
    ).toBeInTheDocument();
  });

  test("warns that an import replaces the synced data", async () => {
    await renderSignedIn();
    vi.mocked(syncClient.pull).mockClear();
    fireEvent.click(screen.getByRole("button", { name: /Import text/ }));
    fireEvent.change(screen.getByLabelText("Backup text to import"), {
      target: { value: '{"app":"dn-overview","version":1,"data":{}}' },
    });
    await click(/^Import$/);
    expect(
      await screen.findByText(/replaces the synced data on all your devices/),
    ).toBeInTheDocument();
  });

  test("signing out keeps the data", async () => {
    localStorage.setItem(LS_KEYS.todos, "{}");
    await renderSignedIn();
    await click(/Sign out/);
    expect(
      await screen.findByRole("button", { name: /Sign in to sync/ }),
    ).toBeInTheDocument();
    expect(localStorage.getItem(LS_KEYS.todos)).toBe("{}");
    expect(gtag).toHaveBeenCalledWith("event", "logout", {});
  });
});
