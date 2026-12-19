import { configureStore } from "@reduxjs/toolkit";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { StrictMode } from "react";
import { Provider } from "react-redux";
import { LS_KEYS } from "../constants/localStorage.constants";
import allReducers from "../slice";
import { page } from "../utils/backup.util";
import { SyncError, syncClient } from "../utils/syncClient.util";
import { CloudSyncProvider, SYNC_TIMING } from "./CloudSync";
import DataTransfer from "./DataTransfer";
import SyncPanel from "./SyncPanel";

// Signing in. What happens once signed in is in CloudSync.test.tsx.
const alice = { id: "u1", name: "Alice", provider: "discord" };
const gtag = vi.fn();
const timing = { ...SYNC_TIMING };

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

const openSignIn = async () => {
  await click(/Sign in to sync/);
  return screen.getByRole("dialog");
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
    expect(gtag).toHaveBeenCalledWith("event", "login", { method: "discord" });
    expect(gtag).toHaveBeenCalledWith("event", "sync_upload", {
      trigger: "auto",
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

  test("the import warning is only for signed-in users", async () => {
    renderPanel();
    expect(
      screen.queryByText(/replaces the synced data/),
    ).not.toBeInTheDocument();
  });
});
