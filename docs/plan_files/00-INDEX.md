# Implementation plans — Index and overall roadmap

This folder contains one plan for each missing or broken item identified in [PROJECT_GUIDE.md](../../PROJECT_GUIDE.md).
Files are numbered in the **recommended order of execution**: each plan lists its own prerequisites.

## Conventions shared by all plans

- **Target folder structure** (introduced by plan 03 and used by all the others):
  ```
  app/            routes only (screens and _layout)
  components/     reusable UI components (TrackRow, MiniPlayer, …)
  hooks/          custom hooks (useTracks, useRoomSync, …)
  stores/         Zustand stores (playerStore, settingsStore)
  providers/      React providers (Auth, Theme, Query)
  lib/            Supabase client, types, utilities
  lib/api/        data-access functions (one per domain)
  supabase/       SQL migrations, seed, Supabase CLI config
  ```
- **Installing packages**: always `npx expo install <package>` (the project uses npm, there is a `package-lock.json`).
- **Before closing any plan**: `npx tsc --noEmit` and `npx expo lint` with no errors (rule from [AGENTS.md](../../AGENTS.md)).
- **Expo APIs**: the project is on **SDK 58**; the reference documentation is `https://docs.expo.dev/versions/v58.0.0/`. Do not trust examples found online for older SDKs.
- Each plan has: problem, goal and completion criteria, prerequisites, files involved, phases with checkable steps, verification, risks.
- **Size**: S = a few hours, M = 1–3 days, L = more than 3 days (rough estimate, for one person).

## List of plans

| # | Plan | Size | Prerequisites |
|---|---|---|---|
| 01 | [Baseline quality: install, typecheck, lint, CI](01-quality-typecheck-lint-ci.md) | M | — |
| 02 | [Configuration and dependency cleanup](02-config-and-dependency-cleanup.md) | S | 01 |
| 03 | [Move providers out of `app/` and new folder structure](03-providers-out-of-app.md) | S | 01 |
| 04 | [Database schema, RLS, Storage, seed and generated types](04-database-schema-rls-storage.md) | M | — |
| 05 | [Fix artist/album relations ("Unknown Artist")](05-fix-artist-album-relations.md) | S | 03, 04 |
| 06 | [Persistent session and correct startup](06-persistent-session-and-startup.md) | S | 03 |
| 07 | [Authentication: mobile OAuth, password recovery, email confirmation](07-auth-oauth-and-password-recovery.md) | M | 04, 06 |
| 08 | [Form validation with Zod + React Hook Form](08-validation-zod-react-hook-form.md) | S | 07 |
| 09 | [Global player with Zustand, mini-player and full controls](09-global-player-zustand.md) | L | 03, 05 |
| 10 | [Background audio, lock screen and interruptions](10-background-audio-and-interruptions.md) | M | 09 |
| 11 | [Recording listening history (`play_history`)](11-listening-history-play-history.md) | S | 04, 09 |
| 12 | [Home: scrolling, greeting, refresh, active rooms](12-home-feed.md) | M | 05, 11 (17 for rooms) |
| 13 | [Search: debounce, albums, genres, real recent searches](13-search.md) | M | 05 |
| 14 | [Library: playlists, favorites, saved albums/artists](14-library-playlists-favorites.md) | L | 04, 09 |
| 15 | [Artist and album pages](15-artist-and-album-pages.md) | M | 05, 09 |
| 16 | [Settings and profile](16-settings-and-profile.md) | L | 04, 07, 08 |
| 17 | [Rooms: creation, listing, access, invites](17-rooms-creation-and-access.md) | M | 04, 09 |
| 18 | [Rooms: realtime sync and drift compensation](18-rooms-realtime-sync-and-drift.md) | L | 17, 10 |
| 19 | [Rooms: member presence and leadership handover](19-rooms-member-presence.md) | M | 18 |
| 20 | [Offline cache, offline mode and data saver](20-offline-cache-and-data-saver.md) | L | 09, 16 |
| 21 | [Move the database to a Supabase cloud project](21-supabase-cloud-deployment.md) | S | 04 |

## Roadmap by phase

```
PHASE 0 — Foundations (the project compiles, has a DB, is tidy)
  01 → 02 → 03        04 (in parallel)

PHASE 1 — Basic correctness (what exists actually works)
  05, 06 → 07 → 08

PHASE 2 — Solo listening experience
  09 → 10 → 11 → 12, 13, 14, 15

PHASE 3 — Account and preferences
  16

PHASE 4 — Shared listening (Sonora's distinctive feature)
  17 → 18 → 19

PHASE 5 — Robustness
  20

CLOUD (can be done any time after 04; needed before 07 OAuth on real devices and before sharing builds)
  21
```

At the end of **Phase 2** you have a complete solo streaming app; at the end of **Phase 4** the app delivers what the README promises.

## Problem → plan map

| Problem (from PROJECT_GUIDE.md) | Plan |
|---|---|
| Wrong relation names → "Unknown Artist" | 05 |
| Non-persistent session, race condition on `loading` | 06 |
| Providers inside `app/` | 03 |
| Rooms without realtime/audio/drift | 18 |
| No presence/heartbeat | 19 |
| No way to create/open rooms | 17 |
| Incomplete OAuth, orphaned LinkedIn, missing forgot-password | 07 |
| Non-existent routes (artist, album, playlist, settings/…) | 14, 15, 16 |
| Zustand unused, local player, fake shuffle/seek/volume | 09 |
| Zod / React Hook Form unused | 08 |
| Background audio and interruptions | 10 |
| `play_history` never written | 11 |
| Home not scrollable, hard-coded name | 12 |
| Search without debounce, fake content | 13 |
| Offline cache, fake switches | 20 |
| No DB schema / RLS | 04 |
| Database only local (Docker), no cloud backend | 21 |
| Unused dependencies, leftover files, wrong permissions, bundle ID | 02 |
| Typecheck/lint never run, no tests | 01 |
