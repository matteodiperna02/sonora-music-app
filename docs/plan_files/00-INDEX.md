# Implementation plans — Index and roadmap

## Product vision

**Sonora lets people who are not physically together listen to the same music at the same time, in rooms.**

- A **room** is protected: you enter it with its **join code** and, if the owner set one, a **password**.
- Every room has one **owner** and several **participants**.
- **Participants request songs** for the queue.
- **The owner** chooses songs, **approves or rejects requests**, orders the queue and controls playback; everyone hears the same song at the same point.

This replaces the original idea of the upstream project (a Spotify-like streaming app — catalog, playlists, favorites, artist pages — with listening rooms as an extra). The roadmap was rewritten on 2026-12-20 around rooms; plans that only served the old idea are in [archive/](archive/README.md).

**Music source**: the prototype uses the app's **own catalog** (local songs in Supabase Storage). **Open point**: integrations with YouTube and/or Spotify, to be decided later — see [plan 10](10-music-source-decision.md) and the [decision record](../decisions/0001-music-source.md).

**Room access**: every room has a generated **join code** plus an optional **password** (decided 2026-12-20, [plan 08](08-rooms-data-model-access-and-queue.md)).

## Conventions shared by all plans

- **Folder structure** (introduced by plan 03):
  ```
  app/            routes only (screens and _layout)
  components/     reusable UI components
  hooks/          custom hooks
  stores/         Zustand stores
  providers/      React providers (Auth, Theme)
  lib/            Supabase client, types, utilities
  lib/api/        data-access functions (one per domain)
  supabase/       SQL migrations, seed, tests, Supabase CLI config
  ```
- **Installing packages**: always `npx expo install <package>` (npm project).
- **Before closing any plan**: `npm run typecheck && npm run lint && npm test` (and `npm run db:test` when the database changes) — same checks as CI.
- **Database changes**: a new migration, `npm run db:types`, pgTAP tests. Business rules for rooms live in RPC functions, not in the client.
- **Expo APIs**: the project is on **SDK 58**; reference docs `https://docs.expo.dev/versions/v58.0.0/`.
- Each plan has: problem, goal and completion criteria, prerequisites, files involved, phases with checkable steps, verification, risks.
- **Size**: S = a few hours, M = 1–3 days, L = more than 3 days (rough estimate, for one person).

## List of plans

| # | Plan | Size | Prerequisites | Status |
|---|---|---|---|---|
| 01 | [Baseline quality: install, typecheck, lint, CI](01-quality-typecheck-lint-ci.md) | M | — | ✅ |
| 02 | [Configuration and dependency cleanup](02-config-and-dependency-cleanup.md) | S | 01 | ✅ |
| 03 | [Providers out of `app/` and new folder structure](03-providers-out-of-app.md) | S | 01 | ✅ |
| 04 | [Database schema, RLS, Storage, seed and generated types](04-database-schema-rls-storage.md) | M | — | ✅ (local) |
| 05 | [Fix artist/album relations ("Unknown Artist")](05-fix-artist-album-relations.md) | S | 03, 04 | ✅ |
| 06 | [Persistent session and correct startup](06-persistent-session-and-startup.md) | S | 03 | ✅ |
| 07 | [Auth essentials (password recovery, e-mail confirmation) and form validation](07-auth-essentials-and-form-validation.md) | M | 04, 06 | ⬜ |
| 08 | [Rooms data model: owner, protected access, song queue and requests](08-rooms-data-model-access-and-queue.md) | M | 04, 06 | ⬜ |
| 09 | [Rooms: create, join, share and manage](09-rooms-create-join-and-manage.md) | M | 07, 08 | ⬜ |
| 10 | [Music source: decision and abstraction](10-music-source-decision.md) | S (+M) | — | 🟨 decided: own catalog; YouTube/Spotify open |
| 11 | [Global player with Zustand and mini-player](11-global-player-zustand.md) | L | 03, 05 | ⬜ |
| 12 | [Room queue and song requests](12-room-queue-and-song-requests.md) | L | 08, 09, 10, 11 | ⬜ |
| 13 | [Rooms: synchronized playback and drift compensation](13-room-synchronized-playback.md) | L | 08, 11, 12 | ⬜ |
| 14 | [Background audio, lock screen and interruptions](14-background-audio-and-interruptions.md) | M | 11 | ⬜ |
| 15 | [Rooms: member presence and ownership handover](15-room-presence-and-ownership.md) | M | 13 | ⬜ |
| 16 | [Home as rooms hub and navigation cleanup](16-home-rooms-hub.md) | M | 09, 12 | ⬜ |
| 17 | [Settings and profile](17-settings-and-profile.md) | M | 04, 07 | ⬜ |
| 18 | [Move the database to a Supabase cloud project](18-supabase-cloud-deployment.md) | S | 04 | ⬜ |
| 19 | [Social login (OAuth) — optional](19-social-login-oauth.md) | M | 07, 18 | ⬜ |

## Roadmap by phase

```
PHASE 0 — Foundations                         ✅ done
  01 → 02 → 03        04 → 05        06

PHASE 1 — Accounts that work
  07

PHASE 2 — Rooms (the product)
  08 → 09                      10 (decide the music source; can run in parallel)

PHASE 3 — Listening together
  11 → 12 → 13 → 14 → 15

PHASE 4 — Product polish
  16, 17

PHASE 5 — Going public
  18 (cloud: needed before testing with friends on their own phones and before shipping builds)
  19 (optional)
```

At the end of **Phase 2** people can create and join protected rooms; at the end of **Phase 3** they can request songs, the owner approves them, and everyone hears the same music in sync.

**Tip**: plan 18 (cloud) can be done earlier, at any time after plan 04, if you want to try rooms with friends on their own phones before Phase 5.

## Problem → plan map

| Problem | Plan |
|---|---|
| No password recovery / e-mail confirmation; manual form validation; dead login buttons | 07 |
| No room protection (code + password), no queue, no requests, room rules in the client | 08 |
| Rooms cannot be created, joined, shared or managed from the app | 09 |
| Music source abstraction; YouTube/Spotify integrations (open point) | 10 |
| Player local to one screen, Zustand unused, fake shuffle/seek/volume | 11 |
| Participants cannot request songs; owner cannot approve/reject; no live queue | 12 |
| Rooms without realtime sync / drift compensation | 13 |
| Background audio and interruptions | 14 |
| No presence, no ownership handover | 15 |
| Home/tabs built for the old catalog idea; hard-coded name; dead links | 16 |
| Settings screens missing, fake switches | 17 |
| Database only local (Docker) | 18 |
| Google / Apple / other social logins not working | 19 |
