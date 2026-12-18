// The only file that talks to Supabase. The library is loaded on first use, so
// people who don't sync never download it. Tests replace `syncClient` methods.
import type { SupabaseClient } from "@supabase/supabase-js";

// Why a request failed, as the user needs to know it.
export type SyncErrorCode =
  | "offline"
  | "signed_out"
  | "blocked"
  | "limit"
  | "sign_in_failed"
  | "storage_full"
  | "unavailable";

export class SyncError extends Error {
  code: SyncErrorCode;

  constructor(code: SyncErrorCode) {
    super(code);
    this.code = code;
  }
}

export interface SyncUser {
  id: string;
  // Shown on screen only, never sent anywhere.
  name: string;
  provider: string;
}

export type SyncProvider = "discord" | "google";

export interface CloudChange {
  key: string;
  // Null for a deleted key.
  value: string | null;
  revision: number;
}

export interface LocalChange {
  key: string;
  value: string | null;
  base_revision: number;
}

export interface PushResult {
  key: string;
  status: "ok" | "conflict" | "invalid_key" | "too_large";
  revision: number | null;
}

// Not in LS_KEYS: the session must never end up in a backup.
export const SESSION_KEY = "dn-overview-auth";

const url = import.meta.env.VITE_SUPABASE_URL;
const publishableKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;

let client: Promise<SupabaseClient> | undefined;
const getClient = () => {
  client ??= import("@supabase/supabase-js").then(
    ({ createClient }) =>
      // Absolute, as the dev server's is only a path (see vite.config.ts).
      createClient(new URL(url!, window.location.origin).href, publishableKey!, {
        auth: { flowType: "pkce", storageKey: SESSION_KEY },
      }),
    () => {
      // Let the next try download the library again.
      client = undefined;
      throw new SyncError("offline");
    },
  );
  return client;
};

const RPC_ERRORS: Record<string, SyncErrorCode> = {
  PT401: "signed_out",
  PGRST301: "signed_out",
  PGRST303: "signed_out",
  PT403: "blocked",
  PT429: "limit",
};

const rpc = async <T>(name: string, args: Record<string, unknown>) => {
  const { data, error, status } = await (await getClient()).rpc(name, args);
  if (error) {
    // No status: the request never got an answer.
    throw new SyncError(
      RPC_ERRORS[error.code] ?? (status ? "unavailable" : "offline"),
    );
  }
  return data as T;
};

// The sign-in server could not be reached.
const isNoAnswer = (error: { name?: string } | null) =>
  error?.name === "AuthRetryableFetchError";

const authParams = () => new URLSearchParams(window.location.search);

export const syncClient = {
  isConfigured: () => !!url && !!publishableKey,

  // Back from Discord or Google, signed in or refused.
  isSignInReturn: () => authParams().has("code") || authParams().has("error"),

  // Whether it's worth loading the library to look for a signed-in user.
  mayBeSignedIn: () =>
    syncClient.isSignInReturn() || localStorage.getItem(SESSION_KEY) !== null,

  // The signed-in user, or null. Finishes a sign-in that just came back.
  getUser: async (): Promise<SyncUser | null> => {
    const returning = syncClient.isSignInReturn();
    if (authParams().has("error")) {
      // Cancelled or refused by the provider: clean the address bar.
      window.history.replaceState(null, "", window.location.pathname);
      throw new SyncError("sign_in_failed");
    }
    const { auth } = await getClient();
    const { data, error } = await auth.getSession();
    if (!data.session) {
      if (isNoAnswer(error)) {
        throw new SyncError("offline");
      }
      if (returning) {
        window.history.replaceState(null, "", window.location.pathname);
        throw new SyncError("sign_in_failed");
      }
      return null;
    }
    const { id, email, user_metadata, app_metadata } = data.session.user;
    return {
      id,
      name:
        user_metadata?.full_name || user_metadata?.name || email || "Signed in",
      provider: app_metadata?.provider ?? "unknown",
    };
  },

  // Leaves the page for the provider, which sends the user back here.
  signIn: async (provider: SyncProvider) => {
    const { auth } = await getClient();
    const { error } = await auth.signInWithOAuth({
      provider,
      options: {
        redirectTo: window.location.origin + import.meta.env.BASE_URL,
      },
    });
    if (error) throw new SyncError("sign_in_failed");
  },

  // Local stack only, where Discord and Google are not set up. Creates the
  // account the first time.
  signInWithTestEmail: async (email: string) => {
    // Lets the production build drop the rest.
    if (!import.meta.env.DEV) return;
    const { auth } = await getClient();
    const credentials = { email, password: "local-test-password" };
    let { error } = await auth.signInWithPassword(credentials);
    if (error && !isNoAnswer(error)) {
      ({ error } = await auth.signUp(credentials));
    }
    if (error) {
      throw new SyncError(isNoAnswer(error) ? "offline" : "sign_in_failed");
    }
  },

  // This browser only: other devices stay signed in.
  signOut: async () => {
    const { auth } = await getClient();
    const { error } = await auth.signOut({ scope: "local" });
    // Still signed in here when the request got no answer.
    if (error) throw new SyncError("offline");
  },

  pull: (known: Record<string, number>) =>
    rpc<CloudChange[]>("sync_pull", { known }),

  push: (changes: LocalChange[]) =>
    rpc<PushResult[]>("sync_push", { changes }),
};
