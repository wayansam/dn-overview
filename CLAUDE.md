# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project

DN Overview: client-only utility tools for Dragon Nest SEA (material/cost calculators, character and weekly task tracking). React 18 + TypeScript + Ant Design 5 + Redux Toolkit, built with Vite. Deployed to GitHub Pages at https://wayansam.github.io/dn-overview/. No backend: all user data lives in the browser's localStorage. Requires Node.js 20.19+ or 22.12+.

## Commands

- `npm start`: dev server at http://localhost:3000/dn-overview/ (note the `/dn-overview/` base path from `vite.config.ts`)
- `npm test`: Vitest in watch mode. `npx vitest run` for a single run.
- Single file / single test: `npx vitest run src/utils/backup.util.test.ts` or `npx vitest run -t "test name"`
- `npm run coverage`: fails below 80% lines/statements
- `npm run lint`: ESLint over `src` with `--max-warnings=0`, so any warning (including `react-hooks/exhaustive-deps` and unused vars) fails
- `npm run build`: `tsc --noEmit` then `vite build` into `build/`
- `npm run deploy`: builds and publishes `build/` to GitHub Pages
- `npm run db:start` / `db:stop` / `db:reset` / `db:test` / `db:status`: local Supabase for cloud sync (see below)

## Local Supabase (cloud sync, in progress)

Cloud sync uses Supabase. Develop against the local stack, never the hosted projects. Decisions, progress and next steps are in `docs/cloud-sync-plan.md`: read it before working on sync, and update it after each phase.
- `npm run db:start` runs it in Docker through the pinned Supabase CLI (`supabase` dev dependency). The first run downloads images. Stop it with `npm run db:stop` when not needed: the Codespace has little memory.
- `supabase/config.jsonc` turns off what sync doesn't use (Realtime, Storage, Edge Functions, log analytics). Sign-in redirects allow `http://localhost:3000/dn-overview/`.
- Studio (dashboard) is at http://localhost:54323, the API at http://localhost:54321, test emails at http://localhost:54324.
- `npm run db:reset` wipes the local database and rebuilds it from `supabase/migrations/` and the seed: use it whenever local data gets odd.
- Local URL and publishable key go in `.env.development.local` (git-ignored, key from `npm run db:status`). The local URL is `/supabase`, which the dev server proxies to port 54321, because the browser may not run on this machine (Codespaces). Only `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` may have the `VITE_` prefix: anything with it ends up in the public bundle. Secret / service_role keys, the database password and access tokens never go in the repo.
- Schema changes are SQL files in `supabase/migrations/`, never dashboard edits.
  Once a migration has been applied to a hosted project, add a new file instead of editing it.
- Tables live in the `private` schema, which the API does not expose. The app only calls the functions `sync_pull`, `sync_push` and `delete_my_account`. They are `security definer`, so every query in them must filter on the signed-in user.
- Every table with user data references `auth.users` with `on delete cascade`.
- A deleted key stays as a row with a null value, so other devices learn about the deletion.
- A new synced `LS_KEYS` value also needs a migration inserting it into `private.sync_keys` (`src/utils/syncKeys.test.ts` fails without it).
- `npm run db:test` runs the pgTAP tests in `supabase/tests/`: extend them with every change to the SQL.

App side (Cloud Sync in Setting, hidden when the two `VITE_` values are missing):
- `src/utils/syncClient.util.ts` is the only file that talks to Supabase. It loads the library on first use; tests spy on `syncClient` methods.
- `src/utils/syncState.util.ts` keeps the revision and a hash of each key as last synced (`LS_KEYS.sync_state`, device-only). A key whose hash differs has changed, so writers of localStorage don't report anything. What the app writes by itself (empty stores, the weekly reset) must not count as a change: see `DEFAULTS` and `settleTasks` there.
- `src/utils/sync.util.ts` (`syncNow`) pulls (optional), asks about keys changed on both sides ("later" skips just those), pushes, and replaces local data last.
- `src/components/CloudSync.tsx` (`CloudSyncProvider`, mounted in `MainPage`) runs sync app-wide: uploads a few seconds after a change, full sync on start and on focus (throttled), quiet retry when offline. Setting's `SyncPanel` only shows its state (`useCloudSync()`).
- Downloads and other tabs' writes (`storage` event) reach the running app through `applyStoredKeys` (`src/utils/storedState.util.ts`): `replace*Store` / `applySettings` actions, and the `STORAGE_REPLACED` event for screens with their own copy (`useOrderSetting`). State marked with `markFromStorage` is not saved back by `store.tsx`.
- A writer of a synced key outside the Redux store must call `notifyLocalChange()` so the upload is scheduled, and a screen that keeps its own copy of one must listen for `STORAGE_REPLACED`.
- The dev server's sign-in dialog has a "Use test account" field, as Discord and Google aren't set up locally.
- Send analytics with `trackEvent()`, never with personal details.

## Architecture

### Navigation is Redux state, not a router
There is no URL routing. The current screen is `UIState.selectedSideBar` (a `SideBarTab`: `key`, `name`, optional `payload`).
- `TAB_KEY` and `TAB_GROUP_LIST` in `src/constants/Common.constants.tsx` define every tab and the sidebar grouping.
- `src/screen/content/MainContent.tsx` switches on `selectedSideBar.key` to render the screen.
- `payload` (`ExtraPayload` in `src/interface/Common.interface.tsx`) passes cross-screen intent, such as opening a specific skill-jade panel, a character, or loading a saved todo (`todoLoad`).

**Adding a new calculator tab** touches: `TAB_KEY` + `TAB_GROUP_LIST`, a case in `MainContent.tsx`, a screen in `src/screen/content/<group>/`, its data in `src/data/<group>/`, help text in `src/screen/content/drawerHelp/<group>Help.tsx`, and usually an entry in `RELEASE_NOTES` (`src/constants/ReleaseNotes.constants.tsx`, dates as `DD-MM-YYYY`, sorted by date at render).

### Layering
- `src/data/<group>/`: static game tables (materials per enhance level, etc.). Calculators sum slices of these tables.
- `src/screen/content/<group>/`: one `*Content.tsx` per tab. The groups (equipment, jade, heraldry, talisman, brooch, paradox, stage, misc, main) are mirrored across `data/`, `screen/content/`, and `drawerHelp/`.
- `src/components/`: shared UI (calculator panels, material tables, modals, widgets).
- `src/hooks/`: calculator logic (`useEquipmentCalculator`, `useJadeCalculator`), navigation helpers, and todo loading (`useTodoCalculator`).
- `src/slice/`: Redux slices `UIState`, `Character`, `Task`, `Todo`. Use the typed `useAppSelector`/`useAppDispatch` from `src/hooks.tsx`. The saga middleware is wired up but `rootSaga` is empty.

### Persistence
- `src/store.tsx` subscribes to the store and saves the `Character`, `Task`, and `Todo` slices to localStorage whenever their reference changes, via `src/utils/{character,task,todo}Storage.util`.
- The loaders validate and migrate stored data defensively, with versioned stores such as `CHARACTER_STORE_VERSION`.
- All keys are in `LS_KEYS` (`src/constants/localStorage.constants.tsx`).
- Backup export/import (`src/utils/backup.util.ts`) and cloud sync cover every `LS_KEYS` value except the `DEVICE_KEYS` listed there. A new key is included automatically, so make sure its loader tolerates bad or old data, or add it to `DEVICE_KEYS` if it belongs to the device.

### Todos (saved calculator state)
Calculator screens can save their inputs as a todo (`TodoSaveButton`) and restore them when opened from the Todo tab.
- `useTodoLoad(tabKey, section?)` reads the todo once on mount.
- Restored values go through the `read*` helpers in `src/utils/todoState.util.ts`, which clamp or fall back to defaults because saved state may be old, from another device, or hand-edited.
- `useEffectUnlessLoaded` stops "copy screen-wide From/To into every row" effects from overwriting restored rows on mount. It also handles StrictMode's double mount.

## Testing

- Vitest + Testing Library + jsdom with globals enabled. Setup is in `src/setupTests.ts`.
- Screen-level tests use `renderScreen(TAB_KEY.x)` from `src/testUtils.tsx`. It mounts `MainContent` with a fresh store on that tab and includes helpers for driving antd Selects by their label.
- Full antd screens are slow, so `testTimeout` is 30s.
- Pin time with `vi.useFakeTimers({ toFake: ["Date"] })` when output depends on "today" (release notes, weekly reset / server time).
