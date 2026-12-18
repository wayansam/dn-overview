const auth = {
  getSession: vi.fn(),
  signInWithOAuth: vi.fn(),
  signInWithPassword: vi.fn(),
  signUp: vi.fn(),
  signOut: vi.fn(),
};
const rpc = vi.fn();
const createClient = vi.fn(() => ({ auth, rpc }));
vi.mock("@supabase/supabase-js", () => ({ createClient }));

vi.stubEnv("VITE_SUPABASE_URL", "http://supabase.test");
vi.stubEnv("VITE_SUPABASE_PUBLISHABLE_KEY", "key");
const { SESSION_KEY, syncClient } = await import("./syncClient.util");

const goTo = (path: string) => window.history.replaceState(null, "", path);
const session = {
  user: {
    id: "u1",
    email: "a@test.local",
    user_metadata: { full_name: "Alice" },
    app_metadata: { provider: "discord" },
  },
};

beforeEach(() => {
  vi.resetAllMocks();
  createClient.mockReturnValue({ auth, rpc });
  localStorage.clear();
  goTo("/");
});

test("only looks for a user after a sign-in on this browser", () => {
  expect(syncClient.isConfigured()).toBe(true);
  expect(syncClient.mayBeSignedIn()).toBe(false);
  localStorage.setItem(SESSION_KEY, "{}");
  expect(syncClient.mayBeSignedIn()).toBe(true);
  localStorage.clear();
  goTo("/?code=abc");
  expect(syncClient.mayBeSignedIn()).toBe(true);
});

describe("getUser", () => {
  test("returns the signed-in user, with the email when there is no name", async () => {
    auth.getSession.mockResolvedValue({ data: { session }, error: null });
    expect(await syncClient.getUser()).toEqual({
      id: "u1",
      name: "Alice",
      provider: "discord",
    });
    auth.getSession.mockResolvedValue({
      data: { session: { user: { ...session.user, user_metadata: {} } } },
      error: null,
    });
    expect((await syncClient.getUser())?.name).toBe("a@test.local");
  });

  test("returns null when nobody is signed in", async () => {
    auth.getSession.mockResolvedValue({ data: { session: null }, error: null });
    expect(await syncClient.getUser()).toBeNull();
  });

  test("being offline is not the same as signed out", async () => {
    auth.getSession.mockResolvedValue({
      data: { session: null },
      error: { name: "AuthRetryableFetchError" },
    });
    await expect(syncClient.getUser()).rejects.toMatchObject({
      code: "offline",
    });
  });

  test.each(["/?error=access_denied&error_description=No", "/?code=used"])(
    "a sign-in that failed (%s) is reported once",
    async (path) => {
      goTo(path);
      auth.getSession.mockResolvedValue({
        data: { session: null },
        error: null,
      });
      await expect(syncClient.getUser()).rejects.toMatchObject({
        code: "sign_in_failed",
      });
      expect(syncClient.isSignInReturn()).toBe(false);
    },
  );
});

test("signing in comes back to the app's own address", async () => {
  auth.signInWithOAuth.mockResolvedValue({ error: null });
  await syncClient.signIn("google");
  expect(auth.signInWithOAuth).toHaveBeenCalledWith({
    provider: "google",
    options: { redirectTo: window.location.origin + import.meta.env.BASE_URL },
  });
  auth.signInWithOAuth.mockResolvedValue({ error: {} });
  await expect(syncClient.signIn("google")).rejects.toMatchObject({
    code: "sign_in_failed",
  });
});

test("the test account is created the first time", async () => {
  auth.signInWithPassword.mockResolvedValue({ error: {} });
  auth.signUp.mockResolvedValue({ error: null });
  await syncClient.signInWithTestEmail("a@test.local");
  expect(auth.signUp).toHaveBeenCalledTimes(1);
  auth.signUp.mockResolvedValue({ error: {} });
  await expect(
    syncClient.signInWithTestEmail("a@test.local"),
  ).rejects.toMatchObject({ code: "sign_in_failed" });

  // No answer from the server: no point in trying to create the account.
  auth.signUp.mockClear();
  auth.signInWithPassword.mockResolvedValue({
    error: { name: "AuthRetryableFetchError" },
  });
  await expect(
    syncClient.signInWithTestEmail("a@test.local"),
  ).rejects.toMatchObject({ code: "offline" });
  expect(auth.signUp).not.toHaveBeenCalled();
});

test("signs out of this browser only", async () => {
  auth.signOut.mockResolvedValue({ error: null });
  await syncClient.signOut();
  expect(auth.signOut).toHaveBeenCalledWith({ scope: "local" });
  auth.signOut.mockResolvedValue({ error: {} });
  await expect(syncClient.signOut()).rejects.toMatchObject({ code: "offline" });
});

describe("requests", () => {
  test("pull and push call their database functions", async () => {
    rpc.mockResolvedValue({ data: [], error: null, status: 200 });
    expect(await syncClient.pull({ TASKS_DN: 1 })).toEqual([]);
    expect(rpc).toHaveBeenLastCalledWith("sync_pull", {
      known: { TASKS_DN: 1 },
    });
    await syncClient.push([]);
    expect(rpc).toHaveBeenLastCalledWith("sync_push", { changes: [] });
  });

  test.each([
    ["PT401", 401, "signed_out"],
    ["PGRST301", 401, "signed_out"],
    ["PT403", 403, "blocked"],
    ["PT429", 429, "limit"],
    ["", 540, "unavailable"],
    ["", 0, "offline"],
  ])("%s with status %i means %s", async (code, status, expected) => {
    rpc.mockResolvedValue({ data: null, error: { code }, status });
    await expect(syncClient.pull({})).rejects.toMatchObject({ code: expected });
  });
});
