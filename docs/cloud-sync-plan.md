# Cloud sync: plan and handoff

Optional sign-in that syncs the app's localStorage data between devices, using Supabase. The app must keep working fully without it.

**Status (18 Dec 2026):** phases 1–3 are done on the `supabase` branch. **Phase 4 is next.** Nothing is on `main` or hosted yet.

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
- **Phase 3:** Cloud Sync section in Setting with sign-in, "Sync now", the conflict dialog and analytics events. One button replaced the planned Upload and Download, so nobody can press the wrong one. The page reloads after a download.

Not tested yet: real Discord and Google sign-in (phase 5).

## Phase 4: automatic sync (next)

- **Upload** a few seconds after the last change, grouped into one request.
- **Download** on start and when the tab regains focus, at most once every few minutes. Requests are the main cost on the free plan (5 GB of traffic a month).
- **No reload:** apply downloads through "replace" actions in the slices and the existing loaders. Settings (`UIState`, widget order, character columns) need the same.
- **Move sync out of `SyncPanel`** to app level. It now only runs while Setting is open, and stops if the user leaves it (`canApply`). The panel should show status and keep "Sync now".
- **Two tabs in one browser:** an old tab can save its outdated data over newer data, which then uploads as a change. Use the `storage` event to refresh other tabs.
- **Don't overwrite open work:** decide what happens when a download arrives while a form or dialog is open.
- **Conflicts:** ask without interrupting, e.g. a notice that opens the dialog.
- **Backup import while signed in:** warn that it also replaces the synced data on all devices. The upload itself already works, since imports count as changes.
- **Errors:** stay quiet when offline and retry later. Stop retrying on `blocked` and `limit`.
- **Events:** `sync_upload` gets `trigger: "auto"`, `sync_download` gets `reason: "focus"`.
- **Done when:** tests pass and two browsers stay in step without pressing anything.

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
