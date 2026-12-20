# Fork improvements and implementations

This repository is a **fork** of [venkateshyadagiri468/sonora-music-app](https://github.com/venkateshyadagiri468/sonora-music-app).

The original project is a prototype of a Spotify-like app with listening rooms. This fork turns it into a **rooms-first** app: people who are not together listen to the same music in protected rooms, participants request songs and the owner approves them (see the [product vision](docs/plan_files/00-INDEX.md#product-vision)).

- **How the app works today and what's missing** → [PROJECT_GUIDE.md](PROJECT_GUIDE.md)
- **Implementation plans (full roadmap)** → [docs/plan_files/](docs/plan_files/00-INDEX.md)

This file records **every new implementation** in the fork.

---

## Plan status

Legend: ⬜ to do · 🟨 in progress · ✅ done

| # | Plan | Phase | Status |
|---|---|---|---|
| 01 | [Baseline quality: install, typecheck, lint, CI](docs/plan_files/01-quality-typecheck-lint-ci.md) | 0 | ✅ |
| 02 | [Configuration and dependency cleanup](docs/plan_files/02-config-and-dependency-cleanup.md) | 0 | ✅ |
| 03 | [Providers out of `app/` and new folder structure](docs/plan_files/03-providers-out-of-app.md) | 0 | ✅ |
| 04 | [Database schema, RLS, Storage, seed and types](docs/plan_files/04-database-schema-rls-storage.md) | 0 | ✅ (local; cloud → 18) |
| 05 | [Fix artist/album relations](docs/plan_files/05-fix-artist-album-relations.md) | 0 | ✅ |
| 06 | [Persistent session and startup](docs/plan_files/06-persistent-session-and-startup.md) | 0 | ✅ |
| 07 | [Auth essentials and form validation](docs/plan_files/07-auth-essentials-and-form-validation.md) | 1 | ⬜ |
| 08 | [Rooms data model: protected access, queue, requests](docs/plan_files/08-rooms-data-model-access-and-queue.md) | 2 | ⬜ |
| 09 | [Rooms: create, join, share, manage](docs/plan_files/09-rooms-create-join-and-manage.md) | 2 | ⬜ |
| 10 | [Music source: decision and abstraction](docs/plan_files/10-music-source-decision.md) | 2 | 🟨 own catalog decided; YouTube/Spotify open |
| 11 | [Global player with Zustand and mini-player](docs/plan_files/11-global-player-zustand.md) | 3 | ⬜ |
| 12 | [Room queue and song requests](docs/plan_files/12-room-queue-and-song-requests.md) | 3 | ⬜ |
| 13 | [Rooms: synchronized playback and drift](docs/plan_files/13-room-synchronized-playback.md) | 3 | ⬜ |
| 14 | [Background audio and interruptions](docs/plan_files/14-background-audio-and-interruptions.md) | 3 | ⬜ |
| 15 | [Rooms: presence and ownership handover](docs/plan_files/15-room-presence-and-ownership.md) | 3 | ⬜ |
| 16 | [Home as rooms hub](docs/plan_files/16-home-rooms-hub.md) | 4 | ⬜ |
| 17 | [Settings and profile](docs/plan_files/17-settings-and-profile.md) | 4 | ⬜ |
| 18 | [Move the database to Supabase cloud](docs/plan_files/18-supabase-cloud-deployment.md) | 5 | ⬜ |
| 19 | [Social login (OAuth) — optional](docs/plan_files/19-social-login-oauth.md) | 5 | ⬜ |

Archived plans of the original idea (history, library, artist pages, offline…): [docs/plan_files/archive/](docs/plan_files/archive/README.md).

## Open points

- **Database in the cloud** — the Supabase backend currently runs **only locally** (Docker, `npm run db:start`). A future implementation plan will move it to a Supabase cloud project: [plan 18](docs/plan_files/18-supabase-cloud-deployment.md) (was plan 21). Until then the app works only on this computer or on devices on the same network.
- **YouTube / Spotify integrations** — the prototype uses the app's own catalog (local songs, decided 2026-12-20). Integrating YouTube and/or Spotify is to be decided later: [plan 10](docs/plan_files/10-music-source-decision.md), [decision record](docs/decisions/0001-music-source.md).
- **LICENSE** — the copyright line comes from the Expo template ("650 Industries"); the fork owner must decide the correct holder.

---

## Implementation log

Entries are in reverse chronological order (most recent at the top). Entries before 2026-12-20 use the **old plan numbering** (mapping in [archive/README.md](docs/plan_files/archive/README.md) and in the roadmap entry of 2026-12-20). For each new implementation add an entry in this format:

```markdown
### YYYY-MM-DD — Short title
- **Plan**: [NN — name](docs/plan_files/NN-....md) (steps X–Y)
- **What changes**: description for whoever uses or develops the app
- **Main files**: list
- **Verification**: how it was tested (typecheck, lint, tests, run on iOS/Android/web)
- **Notes**: decisions made, known limitations, things postponed
```

### 2026-12-20 — Decisions: room access and music source
- **Room access**: every room has a generated join code plus an optional password (plan 08).
- **Music source**: the prototype uses the app's own catalog (local songs). YouTube and/or Spotify integrations are an open point, to be decided later ([decision record](docs/decisions/0001-music-source.md), plan 10).
- **Main files**: `docs/decisions/0001-music-source.md`, plans 08 and 10, roadmap index.

### 2026-12-20 — Roadmap rewritten around listening rooms
- **What changes**: the project owner defined the product: rooms protected by code/password, one owner and several participants, participants request songs, the owner chooses songs and approves or rejects requests, everyone listens in sync. The roadmap was rewritten around this vision (plans 01–06 unchanged):
  - new plans: 07 auth essentials + form validation, 08 rooms data model (code + password, roles, queue, requests, RPCs), 09 rooms create/join/manage, 10 music source decision (open), 12 queue and song requests, 16 Home as rooms hub, 19 social login (optional);
  - kept and adapted: player 09 → 11, synchronized playback 18 → 13 (owner drives playback, queue statuses), background audio 10 → 14, presence 19 → 15 (ownership handover), settings 16 → 17 (trimmed), cloud 21 → 18;
  - archived (old idea): 07, 08 (merged into new 07/19), 11 history, 12 home feed, 13 search (folded into 12), 14 library, 15 artist/album pages, 17 rooms (replaced by 08/09), 20 offline — see [archive/README.md](docs/plan_files/archive/README.md).
  - `TODO(plan NN)` comments in the code updated to the new numbers.
- **Main files**: `docs/plan_files/` (index with the product vision, new and renumbered plans, `archive/`), IMPROVEMENTS.md, README, AGENTS.md, code comments.
- **Notes**: where the music comes from is still open (plan 10): own catalog (recommended for now), Spotify (developer access for public apps is reported to be very restricted) or YouTube (no background playback allowed). Decide before plan 11.

### 2026-12-20 — Login accepts e-mails with surrounding spaces
- **What changes**: sign-in and sign-up trim the e-mail before calling Supabase. A copy-pasted e-mail with a trailing space was rejected as "Invalid login credentials" (found during manual testing). The password is not trimmed on purpose.
- **Main files**: `providers/AuthProvider.tsx`.
- **Verification**: reproduced against the local Auth API (trailing space → `invalid_credentials`, trimmed → success); the user then signed in from the browser; typecheck and 36 tests pass.

### 2026-12-20 — Persistent session, protected routes and splash screen
- **Plan**: [06 — Persistent session and startup](docs/plan_files/06-persistent-session-and-startup.md) (all steps)
- **What changes**:
  - **You stay signed in**: the session is saved with AsyncStorage on iOS/Android (localStorage on web) and restored at startup. The token is refreshed only while the app is in the foreground (`AppState` listener registered once in `lib/supabase.ts`).
  - **No Welcome flash**: `loading` stays true until the stored session has been read; the native splash screen stays up meanwhile (`components/SplashScreenController.tsx`) and the navigator is mounted only then, so a deep link opened at startup (e.g. `/settings`) is not lost.
  - **Protected routes** with Expo Router's `Stack.Protected` in `app/_layout.tsx`: tabs, player and rooms exist only with a session, the sign-in flow only without. Signing out or an expired session returns to Welcome from any screen, and "back" cannot reopen the protected screens. `app/index.tsx` and the manual `router.replace("/(tabs)")` calls in the login screens are gone; the new `app/(auth)/_layout.tsx` makes Welcome the first screen of the sign-in flow.
  - **Profiles only from the database**: the client no longer creates profiles; sign-up passes the display name in the metadata and the `handle_new_user` trigger uses it. The profile is loaded with TanStack Query. New migration removes the profiles insert policy and the insert/delete privileges.
  - **Sign-out clears the cache** (`SIGNED_OUT` → `queryClient.clear()`), so the next user never sees the previous user's data.
  - **Sign out now works on web**: React Native Web ignores `Alert.alert` buttons, so the confirmation did nothing; `lib/confirm.ts` uses the browser dialog on web and `Alert` on native.
  - Without the Supabase environment variables the app shows a "Backend not configured" banner (`components/BackendStatusBanner.tsx`) instead of only a console warning. The unused `expo-constants` `extra` config read was removed.
- **Main files**: `lib/supabase.ts`, `providers/AuthProvider.tsx`, `app/_layout.tsx`, `app/(auth)/_layout.tsx`, `components/SplashScreenController.tsx`, `components/BackendStatusBanner.tsx`, `lib/confirm.ts`, `lib/api/profiles.ts`, `app/(tabs)/settings.tsx`, login screens, `supabase/migrations/20261219130000_profiles_created_by_trigger.sql`, `jest.setup.ts`.
- **Verification**: typecheck and lint clean; 36 Jest tests (4 new for the AuthProvider: loading until the session is read, signed-out start, cache cleared on `SIGNED_OUT`, display name passed to sign-up); 29 pgTAP tests (2 new: users cannot create or delete profiles). End-to-end in a headless browser against the local database: signed out `/` and deep link `/settings` → Welcome; sign in → Home with the seeded tracks; reload → still signed in; deep link `/settings` → Settings with the name set by the trigger; sign out → Welcome; browser back and reload stay on Welcome; no console errors.
- **Notes**:
  - Not tested on a physical phone or simulator: persistence on native relies on AsyncStorage (the setup recommended by Supabase). The splash screen is only visible in release builds (Expo Go and dev builds do not reproduce it).
  - AsyncStorage is not encrypted: evaluate `expo-secure-store` before publishing (see plan 06 risks).
  - The RLS tests no longer depend on data already in the database (they only look at their own fixture rows).
  - Settings' "About" still uses `Alert.alert`, which does nothing on web: plan 16 reworks Settings.

### 2026-12-19 — Artist and album shown everywhere (fix "Unknown Artist")
- **Plan**: [05 — Fix artist/album relations](docs/plan_files/05-fix-artist-album-relations.md) (all steps)
- **What changes**:
  - Home, Search, Library, Player, queue and Room now show the real artist and album instead of "Unknown Artist" / "Unknown Album". Recently played and favorites also carry artist and album.
  - One track select, `TRACK_SELECT = "*, artist:artists(*), album:albums(*)"` in `lib/api/tracks.ts`: the `alias:table(*)` syntax returns the relations as `artist` / `album`. History and favorites nest it (`track:tracks(...)`); albums use `artist:artists(*)`; room members use `profile:profiles(*)`, so the manual mapping in the Room screen is gone.
  - The result types are inferred from the select strings with the typed client (`QueryData`): `TrackWithRelations`, `AlbumWithArtist`, `RoomMemberWithProfile`. No `as` / `as unknown as` casts left in `lib/api`.
  - Read functions in `lib/api` now throw Supabase errors instead of returning `null`, so TanStack Query exposes them as `error` (the screens' error banners can finally show them). `getRoom` returns `null` for a missing or hidden room.
- **Main files**: `lib/api/tracks.ts`, `lib/api/library.ts`, `lib/api/rooms.ts`, `lib/types.ts`, `app/(tabs)/library.tsx`, `app/room/[id].tsx`, `lib/api/__tests__/api.test.ts`.
- **Verification**: typecheck and lint clean; 32 Jest tests (7 new: select strings, `extractTracks`, error propagation). The same queries run against the local database with the seed: new releases, recently played, favorites and albums return "title — artist · album" (e.g. "Faro — Orchestra del Mare · Canti di Marea"), room members return their profile.
- **Notes**: write functions (join/leave room, toggle playback) still ignore errors: plans 17–18 rewrite them.

### 2026-12-19 — Local database: schema, RLS, Storage, sample data and generated types
- **Plan**: [04 — Database schema, RLS, Storage, seed and types](docs/plan_files/04-database-schema-rls-storage.md) (all steps except 5 and 29, moved to [plan 18](docs/plan_files/18-supabase-cloud-deployment.md) (was plan 21))
- **What changes**:
  - The backend can now be recreated from the repo: `npm run db:start` starts Supabase locally in Docker and applies the migrations and the sample data; `npm run db:reset` rebuilds everything from scratch.
  - Migrations in `supabase/migrations/`: the 10 tables (catalog, users, rooms) with constraints, cascades and indexes (trigram indexes for search); `rooms` already has `name`, `is_public`, `invite_code`, `created_at` for plans 17–19; `rooms.status` is the enum `room_status`.
  - A trigger creates the profile at sign-up (`handle_new_user`, name from the metadata or the e-mail); a trigger keeps `rooms.updated_at` in server time.
  - RLS on every table, explicit privileges, policies with `(select auth.uid())`: catalog read-only; favorites and history private; playlists public/private; rooms visible if public, led or joined; members join public rooms themselves and the leader can remove them. Helper functions in the `private` schema avoid policy recursion.
  - Storage buckets `audio`, `artwork` (public, written only by the service role) and `avatars` (each user writes only in `<user_id>/`). The DB stores paths; `lib/storage.ts → getPublicUrl()` turns them into URLs (full URLs, e.g. OAuth avatars, pass through). Player, artwork, Home, Library, Settings and Room use it.
  - Sample catalog: 4 fictional artists, 5 albums, 20 tracks. Audio and artwork are **original, synthesized** by `scripts/seed-storage.mjs` (CC0, noted in `rights_note`) and uploaded with `npm run db:seed-storage`: no third-party files and no binaries in the repo.
  - Types generated from the DB (`lib/database.types.ts`, `npm run db:types`); typed client `createClient<Database>`; `lib/types.ts` now derives the row types from it.
  - The client reads `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (the old `..._ANON_KEY` still works). Local keys go in `.env.local` (ignored by git).
  - CI has a second job: starts Postgres, applies migrations and seed, runs the SQL lint, the RLS tests and checks that the generated types are up to date.
- **Main files**: `supabase/` (config.jsonc, migrations, seed.sql, tests/database/rls.test.sql), `scripts/seed-storage.mjs`, `lib/database.types.ts`, `lib/storage.ts`, `lib/supabase.ts`, `lib/types.ts`, `.env.example`, `.github/workflows/ci.yml`, README, AGENTS.md, new plan 21.
- **Verification**: `npm run db:reset` from scratch without errors; 27 pgTAP RLS tests pass (two users: B cannot read A's favorites/history/private playlists, cannot modify A's room or profile, cannot join private rooms or upload into A's avatar folder; anon cannot write the catalog or read profiles); `db lint` and Supabase advisors (security + performance) with no warnings; end-to-end check with the publishable key: sign-up → profile created by the trigger → 20 tracks with artist and album → favorite, history, room create/join/toggle → audio URL served (200, audio/wav); web dev server starts with the local configuration. typecheck, lint and 25 Jest tests (3 new for `getPublicUrl`) pass.
- **Notes**:
  - The database is local-only (user's choice): moving it to the cloud is [plan 18](docs/plan_files/18-supabase-cloud-deployment.md) (was plan 21).
  - The `profiles` insert policy keeps the current client-side profile creation working; plan 06 removes it now that the trigger exists.
  - The "Unknown Artist" bug (relations named `artists`/`albums`) is still there on purpose: plan 05.
  - `rooms.sequence_number` is still incremented by the client: plan 18 moves it server-side.
  - The Supabase CLI suggested its new experimental local stack: not enabled (standard stack kept).

### 2026-12-19 — Providers out of `app/` and new folder structure
- **Plan**: [03 — Providers out of `app/`](docs/plan_files/03-providers-out-of-app.md) (all steps)
- **What changes** (pure refactor, no behaviour or visual change):
  - `app/providers/*` moved out of the routes folder: `providers/AuthProvider.tsx` (was `SupabaseProvider`), `providers/ThemeProvider.tsx`, `lib/queryClient.ts`. Expo Router no longer treats them as routes; static web export no longer fails on them.
  - All imports use the `@/` alias (Metro and Jest resolve it).
  - Shared components in `components/`: `TrackArtwork`, `TrackRow`, `SectionHeader`, `EmptyState`, `ErrorBanner`, used by Home, Search, Library, the player queue, the room card and the auth screens.
  - Data layer: `lib/api/{tracks,library,rooms,profiles,session}.ts`, centralized `lib/queryKeys.ts`, hooks in `hooks/`. Screens no longer call `supabase.from(...)` or `useQuery` directly.
  - Room screen uses theme colors instead of duplicated constants.
  - Remaining `any` types removed (Library render items, Settings icons).
- **Main files**: `providers/`, `components/`, `hooks/`, `lib/api/`, `lib/queryKeys.ts`, all screens in `app/`, `package.json` (Jest alias), `README.md`, `AGENTS.md`
- **Verification**: typecheck, lint, 22 tests (new rendering tests for components and data-layer tests with the Supabase mock), iOS/Android bundles, web dev server (Welcome, Login, Search, Library, Settings) with no errors; static web export completes when the player is stubbed
- **Notes**:
  - Known bugs are kept on purpose and tagged in code: `artists(*)` relation naming → plan 05, client-side `sequence_number` → plan 18, whole-catalog albums/artists in Library → plan 14.
  - The large player artwork keeps its own markup (plan 09); the artwork fallback icon is not centered (kept as-is, plan 12).
  - Room styles read `palette.dark` at module level: they must become theme-aware when the light theme arrives (plan 16).

### 2026-12-19 — Configuration and dependency cleanup
- **Plan**: [02 — Configuration and dependency cleanup](docs/plan_files/02-config-and-dependency-cleanup.md) (steps 1–15; step 16, license, left to the owner)
- **What changes**:
  - Removed unused template files `App.js`, `index.js`, `global.css`.
  - Removed unused packages `@react-navigation/native`, `/bottom-tabs`, `/stack` (expo-router 58.1 ships its own navigation internals) and the deprecated `react-native-vector-icons`. Planned packages kept on purpose: zustand (09), zod + react-hook-form (08), async-storage (06), expo-image-picker (16).
  - `app.json`: app identifiers `com.matteodiperna.sonora`; no manual permissions or `UIBackgroundModes` (the expo-audio plugin adds what playback needs, dropping the invalid `"background"` value); microphone permission removed on both platforms; expo-image-picker limited to the photo library (camera and microphone blocked); icon, Android monochrome icon and splash wired; `expo-splash-screen` and `expo-system-ui` added.
  - **Bug fix**: conditions such as `{error && (...)}` rendered an empty string as a text node (React Native Web error "Unexpected text node"); fixed in the auth screens, search and player.
  - README marks unimplemented features as *(planned — plan NN)*, adds a Project Status section and correct setup instructions; AGENTS.md points to `app/` and documents the folder convention and workflow.
- **Main files**: `app.json`, `package.json`, `package-lock.json`, `README.md`, `AGENTS.md`, screens in `app/(auth)/`, `app/(tabs)/search.tsx`, `app/player.tsx`
- **Verification**: typecheck, lint, 9 tests, expo-doctor 20/20, iOS/Android bundles; `npx expo prebuild --clean --no-install` inspected (Android manifest removes `RECORD_AUDIO`/`CAMERA`, iOS has only the `audio` background mode and no microphone/camera strings), generated folders deleted; web dev server renders Welcome and the tab screens with no errors
- **Notes**:
  - `LICENSE` carries the Expo template copyright ("650 Industries, Inc."), not the original author's: the owner should decide the copyright notice for the fork.
  - Remaining Android permissions are Expo defaults or needed for background playback (`INTERNET`, `VIBRATE`, `SYSTEM_ALERT_WINDOW`, storage up to Android 12, foreground service media playback): to be reviewed in plan 10.
  - expo-image-picker's config plugin is applied automatically even when not listed in `app.json`; it was the source of `RECORD_AUDIO`.

### 2026-12-19 — Baseline quality: dependencies, typecheck, lint, tests, CI
- **Plan**: [01 — Baseline quality](docs/plan_files/01-quality-typecheck-lint-ci.md) (all steps; Prettier, step 14, skipped as optional)
- **What changes**:
  - Dependencies aligned with Expo SDK 58 (`npx expo install --fix`): expo 58.1.x, react-native 0.88.2, TypeScript 7 → ~6.0.3, @babel/core 8 → ^7, async-storage 3 → 2.2.0. `react-dom` added (fixes the `npm install` ERESOLVE failure). A clean `npm install` now works without flags; `expo-doctor` 20/20.
  - Removed unused `@babel/cli`, `@babel/plugin-transform-modules-commonjs` and the obsolete `scripts/patch-expo.js` postinstall (it patched files that no longer exist).
  - ESLint (`eslint-config-expo`) set up; 51 problems → 0 without functional changes. Code that later plans rewrite (player → plan 09, auth provider → plan 06) has scoped `eslint-disable` blocks tagged `TODO(plan NN)`.
  - Jest (`jest-expo`) with unit tests for `lib/utils.ts` and a typed Supabase client mock (`lib/__mocks__/supabase.ts`) for later plans.
  - GitHub Actions CI (Node 24): typecheck, lint, tests on pushes to `main` and on pull requests. New scripts: `npm run typecheck`, `npm run lint`, `npm test`.
- **Main files**: `package.json`, `package-lock.json`, `tsconfig.json`, `eslint.config.js`, `.github/workflows/ci.yml`, `lib/__tests__/`, `lib/__mocks__/supabase.ts`, screens in `app/` (lint fixes)
- **Verification**: `tsc` 0 errors, `expo lint` 0 problems, 9 tests passing, CI steps run locally from `npm ci`; `npx expo export` builds iOS and Android bundles; web dev server renders the Welcome screen
- **Notes**:
  - Static web export (`npx expo export --platform web`) fails: `player` (expo-audio during server rendering → plan 09) and `app/providers/*` treated as routes (→ plan 03).
  - Route types generated by Expo (`.expo/types`) are not present in CI, so typed-route checks only run locally.
  - `npm audit`: 6 advisories, all in transitive Expo tooling dependencies (none in the app runtime); not fixable without breaking SDK 58, left as is.
  - Node 20 is end-of-life: Expo SDK 58 needs Node ^22.13 || ^24.3 || >=26 (README still says 20.x → plan 02).

### 2026-12-18 — Documentation translated to English
- **Plan**: none (documentation)
- **What changes**: `PROJECT_GUIDE.md` (formerly `GUIDA_PROGETTO.md`), `IMPROVEMENTS.md` (formerly `MIGLIORIE.md`) and all plans in `docs/plan_files/` translated to English, with English file names. No changes to the app code.
- **Main files**: [PROJECT_GUIDE.md](PROJECT_GUIDE.md), [docs/plan_files/](docs/plan_files/00-INDEX.md), `IMPROVEMENTS.md`
- **Verification**: internal links checked
- **Notes**: —

### 2026-12-18 — Project analysis and roadmap
- **Plan**: none (preliminary documentation)
- **What changes**: added the full analysis of the original code and the 20 implementation plans. No changes to the app code.
- **Main files**: [PROJECT_GUIDE.md](PROJECT_GUIDE.md), [docs/plan_files/](docs/plan_files/00-INDEX.md), `IMPROVEMENTS.md`
- **Verification**: internal links checked
- **Notes**: typecheck and lint of the original code not yet run (scheduled in plan 01)
