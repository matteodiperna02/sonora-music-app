# 04 — Database schema, RLS, Storage, sample data and generated types

**Size**: M · **Prerequisites**: none (can run in parallel with 01-03) · **Reference**: PROJECT_GUIDE.md §7

> **Status**: done locally (2026-12-19). Cloud deployment (steps 5 and 29) moved to [plan 18](18-supabase-cloud-deployment.md) (was plan 21). Implementation notes: [IMPROVEMENTS.md](../../IMPROVEMENTS.md).

## Problem
The repo contains no SQL migrations, RLS policies, Storage buckets or sample data. Anyone cloning the project cannot recreate the backend, and the types in [lib/types.ts](../../lib/types.ts) are hand-written (they may diverge from the real DB).

## Goal / completion criteria
- [x] Versioned `supabase/` folder with migrations that recreate the whole schema from scratch.
- [x] RLS enabled on **all** tables, with tested policies.
- [x] Storage buckets for audio, artwork and avatars with their policies.
- [x] Seed with sample data (artists, albums, tracks with royalty-free audio).
- [x] TypeScript types generated from the DB and a typed Supabase client.
- [x] Local environment startable with `npx supabase start`.

## Files involved
New: `supabase/config.toml`, `supabase/migrations/*.sql`, `supabase/seed.sql`, `lib/database.types.ts`. Modified: [lib/supabase.ts](../../lib/supabase.ts), [lib/types.ts](../../lib/types.ts), `.env.example`, README.

## Roadmap

### Phase 1 — Supabase CLI setup
1. [x] Install Docker Desktop (needed for the local stack).
2. [x] `npx supabase init` → creates `supabase/config.toml`. *(Supabase CLI 3.x creates `supabase/config.jsonc` instead.)*
3. [x] `npx supabase start` → starts Postgres, Auth, Storage, Realtime locally and prints URLs and keys.
4. [x] Create `.env.local` (ignored by git) with the local keys; document in the README how to switch between local and cloud.
5. [ ] *(postponed to [plan 18](18-supabase-cloud-deployment.md) (was plan 21): the database is local-only for now)* Create the cloud project on supabase.com and link it: `npx supabase link --project-ref <ref>`.

### Phase 2 — Schema migration (`supabase/migrations/0001_schema.sql`)
6. [x] Catalog tables: `artists`, `albums`, `tracks` (with `genre`, `language`, `artwork_path`, `audio_path`, `rights_note`, `created_at`). Starting point: the schema in PROJECT_GUIDE.md §7.
7. [x] User tables: `profiles`, `playlists`, `playlist_tracks`, `favorites`, `play_history`.
8. [x] Room tables: `rooms`, `room_members`. For `rooms`, already add the fields needed by plans 17-19: `name text`, `is_public boolean default true`, `invite_code text unique`, `created_at`.
9. [x] Constraints: `check` on `rooms.status` *(done with the Postgres enum `room_status`, which also gives a union type in TypeScript)*, `on delete cascade` where it makes sense, `not null` on required fields.
10. [x] Indexes: `tracks(title)` with `pg_trgm` for `ILIKE` search (plan 13), `play_history(user_id, played_at desc)`, `favorites(user_id, created_at desc)`, `room_members(room_id)` *(covered by the primary key `(room_id, user_id)`, no separate index)*.
11. [x] `handle_new_user` trigger: when a row is created in `auth.users`, it automatically inserts the row in `profiles` (name from `raw_user_meta_data`). This allows removing `ensureProfile` from the client (plan 06/07) and avoids double inserts.
12. [x] Automatic `updated_at` trigger on `rooms`.

### Phase 3 — RLS (`0002_rls.sql`)
13. [x] `alter table ... enable row level security` on every table.
14. [x] Policies, following the "Table Definitions" table in the README:
    - `artists`, `albums`, `tracks`: `select` for `anon` and `authenticated`; no writes from the client.
    - `profiles`: `select` for all authenticated users; `update` only where `id = auth.uid()`.
    - `playlists`: `select` if `is_public` or `owner_id = auth.uid()`; `insert/update/delete` owner only.
    - `playlist_tracks`: all operations allowed if the parent playlist is accessible/owned (`exists` subquery).
    - `favorites`, `play_history`: all operations only on `user_id = auth.uid()`.
    - `rooms`: `select` for authenticated users (public rooms or rooms they are a member of); `insert` with `leader_id = auth.uid()`; `update` leader only.
    - `room_members`: `select` for room members; `insert/delete` on one's own row; `delete` also for the leader.
15. [x] Use the recommended `(select auth.uid())` form in policies (better performance).
16. [x] `grant select` to `authenticated` users on tables that will use Realtime (plan 18): without `select`, events are not delivered.

### Phase 4 — Storage (`0003_storage.sql`)
17. [x] `audio` bucket (public read, or private with signed URLs: decide here; public for the demo).
18. [x] `artwork` bucket (public).
19. [x] `avatars` bucket (public read; writes only into the `<user_id>/` folder), used by plan 16.
20. [x] Decide the format of `audio_path`/`artwork_path`: **recommended** to store the path within the bucket (e.g. `tracks/abc.mp3`) and convert it to a URL on the client with a `lib/storage.ts → getPublicUrl(bucket, path)` function. Update the player and artwork components accordingly.

### Phase 5 — Seed
21. [x] `supabase/seed.sql` with 3-5 artists, 5 albums, 20 tracks.
22. [x] Upload **freely licensed** audio files (Creative Commons / public domain) and record their license in `rights_note`. *(Done with original audio and artwork synthesized by `scripts/seed-storage.mjs`, CC0: no third-party files in the repo.)*
23. [x] `npx supabase db reset` must recreate everything from scratch (schema + seed).

### Phase 6 — Generated types
24. [x] `npx supabase gen types typescript --local > lib/database.types.ts` and an npm script `"db:types"`.
25. [x] `createClient<Database>(...)` in [lib/supabase.ts](../../lib/supabase.ts).
26. [x] Reduce [lib/types.ts](../../lib/types.ts) to derived types (`type Track = Database["public"]["Tables"]["tracks"]["Row"]`) plus domain types not tied to the DB (`PlaybackState`).

### Phase 7 — Policy tests
27. [x] SQL script or tests with two test users: check that user B **cannot** read A's favorites, cannot modify A's room, cannot read A's private playlists.
28. [x] Run `npx supabase db lint` (or the dashboard advisors) to find tables without RLS.

### Phase 8 — Deploy
29. [ ] *(postponed to [plan 18](18-supabase-cloud-deployment.md) (was plan 21))* `npx supabase db push` to the cloud project.
30. [x] Update README and `.env.example`. Note: the latest Supabase documentation uses the **publishable key** (`EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY`) instead of the anon key: consider renaming the variable.

## Verification
- `npx supabase db reset` without errors.
- The app, pointed at the local DB, shows the sample tracks on Home.
- Policy tests pass.

## Risks and notes
- Never put the `service_role` key in the app or in `EXPO_PUBLIC_*` variables.
- Every future schema change = a new migration, never manual changes from the dashboard without reflecting them in the files.
