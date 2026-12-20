# 18 — Move the database to a Supabase cloud project

> Was plan 21 (renumbered in the rooms-first roadmap).

**Size**: S · **Prerequisites**: 04 · **Reference**: plan 04, phases 1 (step 5) and 8 (postponed here)

## Problem
Plan 04 created the whole backend (schema, RLS, Storage, seed, types) but runs it **only locally**, in Docker (`npm run db:start`). As a result:
- the app works only on the computer where the stack is running, or on devices on the same network (LAN IP);
- there is no backend for preview/production builds (EAS), for testers, or for OAuth providers, which need a public callback URL (plan 19);
- the demo audio and artwork exist only in the local Storage.

## Goal / completion criteria
- [ ] A Supabase cloud project for Sonora, linked to the repo (`npx supabase link`).
- [ ] All migrations in `supabase/migrations/` applied to the cloud with `npx supabase db push`: the cloud schema is identical to the local one.
- [ ] Storage buckets and policies present in the cloud; demo audio and artwork uploaded.
- [ ] The app can point at local **or** cloud just by changing the environment variables.
- [ ] Cloud keys never committed; the secret key never in the app.

## Files involved
Modified: `.env.example`, README (setup section), `supabase/config.jsonc` (auth URLs, if needed), `scripts/seed-storage.mjs` (only if it needs changes for the remote target), IMPROVEMENTS.md. New (not committed): `.env.production.local` or EAS environment variables.

## Roadmap

### Phase 1 — Cloud project
1. [ ] Create the project on supabase.com (free plan): choose the region closest to the users (e.g. Frankfurt / `eu-central-1`) and save the database password in a password manager.
2. [ ] `npx supabase login`, then `npx supabase link --project-ref <ref>`.
3. [ ] Check that the cloud Postgres major version matches `db.major_version` in `supabase/config.jsonc` (17).

### Phase 2 — Schema and data
4. [ ] `npx supabase db push --dry-run`, then `npx supabase db push`: applies the migrations in order.
5. [ ] Decide whether the cloud needs the sample catalog: `npx supabase db push --include-seed` (demo/staging) or no seed (a real catalog).
6. [ ] Upload the demo media: `SUPABASE_URL=<cloud url> SUPABASE_SERVICE_ROLE_KEY=<secret key> npm run db:seed-storage -- --allow-remote`. The secret key is used only from the terminal and never saved in the repo.
7. [ ] Check the dashboard: RLS enabled on every table, buckets `audio`/`artwork`/`avatars` present, Security and Performance Advisors with no warnings (`npx supabase db advisors --remote`).
8. [ ] Run the policy tests against the cloud too, or verify the main cases by hand with two test users (B cannot read A's favorites, cannot change A's room, cannot read A's private playlists).

### Phase 3 — Auth configuration
9. [ ] Dashboard → Authentication → URL Configuration: set the Site URL and the redirect URLs for the app (`sonora://**`, and the Expo Go / dev client URLs during development). Coordinate with plan 07.
10. [ ] Decide whether to require e-mail confirmation (enabled by default in the cloud, disabled locally) and configure a real SMTP provider: the built-in one has very low sending limits.
11. [ ] Configure the OAuth providers (Google, Apple…) with the cloud callback URL (plan 19).

### Phase 4 — App configuration
12. [ ] Create `.env.production.local` (ignored by git) or, better, EAS environment variables with `EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY` of the cloud project.
13. [ ] Document in the README how to switch between local (`.env.local`) and cloud, and which environment each EAS build profile uses.
14. [ ] Type generation keeps using the local stack (`npm run db:types`); optionally add a check that local and cloud schemas match (`npx supabase db diff --linked`).

### Phase 5 — Workflow
15. [ ] From now on: every schema change = new local migration → `npm run db:test` → commit → `npx supabase db push`. Never change the cloud schema from the dashboard only.
16. [ ] Optional: a GitHub Actions job that runs `supabase db push` on merge to `main`, with `SUPABASE_ACCESS_TOKEN` and the database password as repository secrets.

## Verification
- The app, pointed at the cloud project, shows the sample tracks on Home from a physical phone on mobile data (not on the same Wi-Fi).
- Sign-up creates the profile (trigger `handle_new_user`) in the cloud.
- `npx supabase db diff --linked` reports no differences.

## Risks and notes
- The `secret` / `service_role` key bypasses RLS: only in the terminal or in CI secrets, never in `EXPO_PUBLIC_*` variables or in the app.
- Free projects are paused after a period of inactivity: fine for a demo, not for production.
- The demo audio is public (public bucket). Real licensed music needs a private bucket and signed URLs (see plan 04, step 17).
