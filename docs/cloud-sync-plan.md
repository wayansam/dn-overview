# Cloud sync: plan and handoff

Optional sign-in that syncs the app's localStorage data between devices, using Supabase. The app must keep working fully without it.

**Status (19 Dec 2026):** phases 1–3 are done on the `supabase` branch; phase 4 is built and waiting for the owner's review. Nothing is on `main` or hosted yet.

How the existing code works is in [CLAUDE.md](../CLAUDE.md) ("Local Supabase"). This file holds the decisions and what is left.

## Set up a new machine

1. Install Node.js 22.12+ and Docker, and start Docker.
2. `git switch supabase && npm install`
3. `npm run db:start` (the first run downloads several GB), then `npm run db:status` for the keys.
4. Create `.env.development.local` (git-ignored):
   ```
   VITE_SUPABASE_URL=/supabase
   VITE_SUPABASE_PUBLISHABLE_KEY=<PUBLISHABLE_KEY from db:status>
   ```
5. `npm start`, then Setting → Cloud Sync → Sign in to sync → Use test account.
6. Check: `npm run db:test`, `npx vitest run src/utils/sync src/components/SyncPanel.test.tsx`.

For two devices, use a normal and a private window with the same test email.

On Windows:
- Install Docker Desktop with the WSL 2 backend. If WSL is missing, run `wsl --install --no-distribution` in an administrator PowerShell and restart. An all-users install may be needed for WSL features.
- Start Docker Desktop before `npm run db:start`, and restart VS Code after installing it so the terminal finds `docker`.
- Create `.env.development.local` in VS Code: PowerShell can save it with a BOM, which breaks the first variable.
- Ignore the CLI's suggestion to switch to the experimental local stack: the `/supabase` proxy and sign-in redirects rely on the fixed ports in `supabase/config.jsonc`.

## Working agreements

- Sync work is committed to `supabase`. Everything else goes straight to `main`, so other releases don't wait for sync.
- Commit and push only when asked. Merge `main` into `supabase` at the start of each phase.
- `npm run deploy` publishes the current branch: deploy from `main` only.
- The owner reviews and tries out each phase before the next one starts.

## Decisions

| Topic | Decision |
|---|---|
| Backend | Supabase free plan, Singapore. Separate dev and production projects |
| Sign-in | Discord and Google only. Email only on the local stack |
| What syncs | `BACKUP_KEYS`. Device-only keys go in `DEVICE_KEYS` |
| Storage | One row per key with a revision. Readable JSON: no gzip, short keys or epoch timestamps, as the gain was small |
| Access | Only through `sync_pull`, `sync_push` and `delete_my_account`. Tables are in the unexposed `private` schema |
| Limits | 500,000 characters per key, 200 downloads a day (only pulls that return data), 100 uploads per 5 minutes |
| Abuse | `private.sync_usage` shows heavy users; a row in `private.sync_blocked` stops one at once |
| Conflicts | Per key, not merged: the user picks this device or the cloud |
| Analytics | Existing GA4 through `trackEvent()`, without personal details. No Firebase |
| Keys | `.env.production` is committed with the URL and publishable key only. Secret keys never go in the repo |

Accepted gap: a blocked user can delete their account and sign up again.

## Done

- **Phase 1:** local Supabase, `db:*` scripts.
- **Phase 2:** tables, functions, limits, pgTAP tests.
- **Phase 3:** Cloud Sync section in Setting with sign-in, "Sync now", the conflict dialog and analytics events. One button replaced the planned Upload and Download, so nobody can press the wrong one. (Phase 4 removed the reload after a download.)

Not tested yet: real Discord and Google sign-in (phase 5).

## Phase 4: automatic sync (built, in review)

What was built (`src/components/CloudSync.tsx` holds the logic):

- **Upload** 3 s after the last change (`SYNC_TIMING`), or at once when the tab is hidden. Push first without a pull: one request. A rejected push pulls and sorts it out.
- **Download** on start, when the tab is focused or shown again (at most every 30 seconds; 5 minutes was too slow when switching between two windows) and when the connection is back.
- **No reload:** `applyStoredKeys` reads downloaded keys through the loaders into `replace*Store` / `applySettings`; widget order and character columns follow through `useOrderSetting`. Loaded state is not saved back, so normalizing never looks like a change.
- **Sync is app-wide** (`CloudSyncProvider` in `MainPage`); `SyncPanel` shows status and keeps "Sync now".
- **Feedback:** a message at the top, which doesn't block anything: "Syncing with the cloud…" for syncs longer than 0.3 s, then "Saved to the cloud" or "Updated from the cloud: …". Checks that find nothing show nothing.
- **Two tabs:** the `storage` event applies the other tab's writes; a Web Lock (`navigator.locks`) lets one tab sync at a time.
- **Open work:** downloads wait while `hasUnsavedChanges` is set (the character form), then apply. Other dialogs edit by id, so a replaced store only loses an edit to something deleted elsewhere.
- **Conflicts:** automatic syncs skip the conflicting keys, sync the rest, and show a notice (and a panel alert) whose "Choose" opens the dialog. Closing the dialog also means "later" now.
- **Backup import while signed in:** the confirm dialog warns that it replaces the synced data on all devices.
- **Errors:** automatic syncs stay quiet on `offline` / `unavailable` and retry on the next change, focus or `online`. `blocked` and `limit` stop automatic syncs until "Sync now".
- **Events:** `sync_upload` `trigger: "auto" | "manual"`; `sync_download` `reason: "first_device" | "start" | "focus" | "change" | "manual"`.

Left for the owner: try two browsers (normal + private window) with the same test account and check they stay in step without pressing anything.

Known limits: an upload started while the tab closes may be cut off; it goes on the next start. The image form in Setting is refilled if its saved value is downloaded while being edited.

## Phase 5: hosted dev project and real sign-in

Needs the owner:

- [ ] Create the dev Supabase project (Singapore).
- [ ] Create a Discord app and a Google sign-in client. Their secrets go in the Supabase dashboard.
- [ ] Turn off email and anonymous sign-in, and allow only the redirect addresses in use (including the Codespace address if the app is opened there).

Then:

- [ ] `npx supabase db push`, and run the security advisor.
- [ ] Test on a phone and a PC, including cancelling sign-in and pausing the project.
- [ ] "Delete my account" button (`delete_my_account` exists).
- [ ] Privacy note: what is stored (including name and email from the provider), that it is in Singapore with Supabase, GA4, usage counting, how to delete.
- [ ] Help drawer text: official site address, never enter the game password.

The Supabase MCP may help here. Only connect it to the dev project, read-only.

## Phase 6: launch

- [ ] Production project with the same migrations, and `.env.production`.
- [ ] Owner turns on GitHub secret scanning push protection.
- [ ] Run the full test suite with `npm run coverage`, merge `supabase` into `main`, add a release note, deploy.
- [ ] First month: watch Supabase usage, `sync_usage` and the GA4 sync events.

Free projects pause after about a week with little database activity. Supabase emails a warning first, and the app keeps working from localStorage.

## Later

- Push notifications (a weekly reset reminder) are a separate plan after launch. To keep that possible:
  - Keep synced values readable on the server.
  - Keep `weeklyReset.util.ts` and `TaskData` free of React and antd.
  - Reference `auth.users` with `on delete cascade` in every user table.
  - Don't add an offline-caching service worker first.
  - The sender must compare `lastCleared` with the latest reset, as the cloud keeps last week's clears until the app opens.
- If usage grows: gzip in the sync code, smaller data, live updates, or the Pro plan.

## Pitfalls already hit

- **The app writes by itself.** A new browser saves an empty task list, and every device clears old ticks on Saturday. Both looked like user changes and could have replaced real data. Any new automatic write needs the same care (`DEFAULTS` and `settleTasks` in `syncState.util.ts`).
- **The browser may not run on the dev machine.** Never call `127.0.0.1:54321` from the app; the dev server proxies `/supabase`.
- **Codespaces:** Docker networking needed a firewall rule, added by `scripts/fix-docker-network.sh`. It does nothing elsewhere.
- **The sign-in session is not in `LS_KEYS`**, so it never ends up in a backup. Keep it that way.
