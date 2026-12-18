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
import { page } from "../utils/backup.util";
import { SyncError, syncClient } from "../utils/syncClient.util";
import { loadSyncState, saveSyncState } from "../utils/syncState.util";
import SyncPanel from "./SyncPanel";

const alice = { id: "u1", name: "Alice", provider: "discord" };
const gtag = vi.fn();

const renderPanel = () =>
  render(
    <StrictMode>
      <Provider store={configureStore({ reducer: allReducers })}>
        <SyncPanel />
      </Provider>
    </StrictMode>,
  );

const click = async (name: string | RegExp) =>
  act(async () => {
    fireEvent.click(screen.getByRole("button", { name }));
  });

const openSignIn = async () => {
  await click(/Sign in to sync/);
  return screen.getByRole("dialog");
};

// Signed in on a device that has synced before.
const renderSignedIn = async () => {
  vi.mocked(syncClient.mayBeSignedIn).mockReturnValue(true);
  vi.mocked(syncClient.getUser).mockResolvedValue(alice);
  saveSyncState({
    ...loadSyncState(alice.id),
    lastSyncedAt: "2026-12-18T08:00:00.000Z",
  });
  renderPanel();
  await screen.findByText("Alice");
};

beforeEach(() => {
  localStorage.clear();
  gtag.mockReset();
  window.gtag = gtag;
  vi.spyOn(page, "reload").mockImplementation(() => {});
  vi.spyOn(syncClient, "mayBeSignedIn").mockReturnValue(false);
  vi.spyOn(syncClient, "isSignInReturn").mockReturnValue(false);
  vi.spyOn(syncClient, "getUser").mockResolvedValue(null);
  vi.spyOn(syncClient, "signIn").mockResolvedValue();
  vi.spyOn(syncClient, "signInWithTestEmail").mockResolvedValue();
  vi.spyOn(syncClient, "signOut").mockResolvedValue();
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
  vi.restoreAllMocks();
});

describe("signed out", () => {
  test("does not contact the server", () => {
    renderPanel();
    expect(
      screen.getByRole("button", { name: /Sign in to sync/ }),
    ).toBeInTheDocument();
    expect(syncClient.getUser).not.toHaveBeenCalled();
  });

  test("the dialog warns about the game login before offering providers", async () => {
    renderPanel();
    const dialog = await openSignIn();
    expect(dialog).toHaveTextContent(
      "We never ask for your Dragon Nest login",
    );
    await click(/Continue with Discord/);
    expect(syncClient.signIn).toHaveBeenLastCalledWith("discord");
    // Both wait while the browser leaves for Discord.
    const google = screen.getByRole("button", { name: /Continue with Google/ });
    expect(google).toBeDisabled();
    // Back from Discord's page without signing in.
    act(() => {
      window.dispatchEvent(new Event("pageshow"));
    });
    expect(google).toBeEnabled();
    await click(/Continue with Google/);
    expect(syncClient.signIn).toHaveBeenLastCalledWith("google");
  });

  test("shows when signing in fails", async () => {
    vi.mocked(syncClient.signIn).mockRejectedValue(
      new SyncError("sign_in_failed"),
    );
    renderPanel();
    await openSignIn();
    await click(/Continue with Google/);
    expect(
      await screen.findByText(/Sign-in was cancelled or didn't work/),
    ).toBeInTheDocument();
  });

  test("a first sign-in syncs by itself, once", async () => {
    localStorage.setItem(LS_KEYS.tasks, "{}");
    vi.mocked(syncClient.mayBeSignedIn).mockReturnValue(true);
    vi.mocked(syncClient.isSignInReturn).mockReturnValue(true);
    vi.mocked(syncClient.getUser).mockResolvedValue(alice);
    renderPanel();
    expect(await screen.findByText(/Last synced on this device/)).toBeVisible();
    expect(syncClient.getUser).toHaveBeenCalledTimes(1);
    expect(syncClient.push).toHaveBeenCalledTimes(1);
    expect(page.reload).not.toHaveBeenCalled();
    expect(gtag).toHaveBeenCalledWith("event", "login", { method: "discord" });
    expect(gtag).toHaveBeenCalledWith("event", "sync_upload", {
      trigger: "manual",
      size_kb: 1,
    });
  });

  test("the local test account signs in too", async () => {
    vi.mocked(syncClient.getUser).mockResolvedValue(alice);
    renderPanel();
    await openSignIn();
    fireEvent.change(screen.getByLabelText("Test email"), {
      target: { value: " b@test.local " },
    });
    let finish = () => {};
    vi.mocked(syncClient.signInWithTestEmail).mockReturnValue(
      new Promise((resolve) => {
        finish = resolve;
      }),
    );
    await click(/Use test account/);
    // Something shows while the server answers.
    expect(screen.getByRole("status")).toHaveTextContent("Signing in…");
    await act(async () => finish());
    expect(syncClient.signInWithTestEmail).toHaveBeenCalledWith("b@test.local");
    expect(await screen.findByText("Alice")).toBeInTheDocument();
  });
});

describe("signed in", () => {
  test("does not sync by itself again", async () => {
    await renderSignedIn();
    expect(syncClient.pull).not.toHaveBeenCalled();
  });

  test("lists what is not synced yet, and uploads it", async () => {
    localStorage.setItem(LS_KEYS.todos, "{}");
    await renderSignedIn();
    expect(screen.getByText(/Not synced yet: Todos/)).toBeInTheDocument();
    await click(/Sync now/);
    await waitFor(() =>
      expect(screen.queryByText(/Not synced yet/)).not.toBeInTheDocument(),
    );
    expect(page.reload).not.toHaveBeenCalled();
  });

  test("reloads after a download", async () => {
    await renderSignedIn();
    vi.mocked(syncClient.pull).mockResolvedValue([
      { key: LS_KEYS.tasks, value: "{}", revision: 1 },
    ]);
    await click(/Sync now/);
    await waitFor(() => expect(page.reload).toHaveBeenCalledTimes(1));
    expect(localStorage.getItem(LS_KEYS.tasks)).toBe("{}");
  });

  test.each([
    ["Keep cloud", '"cloud"', 1],
    ["Keep this device", '"device"', 0],
    ["Close", '"device"', 0],
  ])("conflict: %s", async (button, kept, reloads) => {
    localStorage.setItem(LS_KEYS.tasks, '"device"');
    await renderSignedIn();
    vi.mocked(syncClient.pull).mockResolvedValue([
      { key: LS_KEYS.tasks, value: '"cloud"', revision: 4 },
    ]);
    await click(/Sync now/);
    const dialog = await screen.findByRole("dialog");
    expect(dialog).toHaveTextContent("different versions of: Tasks.");
    expect(
      within(dialog).getByRole("button", { name: /Export this device/ }),
    ).toBeInTheDocument();
    // Nothing is replaced before the answer.
    expect(localStorage.getItem(LS_KEYS.tasks)).toBe('"device"');
    await click(button);
    await waitFor(() =>
      expect(screen.getByRole("button", { name: /Sign out/ })).toBeEnabled(),
    );
    expect(localStorage.getItem(LS_KEYS.tasks)).toBe(kept);
    expect(page.reload).toHaveBeenCalledTimes(reloads);
    expect(syncClient.push).toHaveBeenCalledTimes(
      button === "Keep this device" ? 1 : 0,
    );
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
    await renderSignedIn();
    vi.mocked(syncClient.push).mockResolvedValue([
      { key: LS_KEYS.todos, status: "too_large", revision: null },
    ]);
    await click(/Sync now/);
    expect(
      await screen.findByText("Could not upload: Todos"),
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
