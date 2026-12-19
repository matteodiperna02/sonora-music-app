# Fork improvements and implementations

This repository is a **fork** of [venkateshyadagiri468/sonora-music-app](https://github.com/venkateshyadagiri468/sonora-music-app).

The original project is a prototype: many features described in the [README](README.md) are not yet implemented in the code, including realtime room synchronization, persistent sessions, the global player and the database schema. This fork aims to complete them.

- **How the app works today and what's missing** → [PROJECT_GUIDE.md](PROJECT_GUIDE.md)
- **Implementation plans (full roadmap)** → [docs/plan_files/](docs/plan_files/00-INDEX.md)

This file records **every new implementation** in the fork.

---

## Plan status

Legend: ⬜ to do · 🟨 in progress · ✅ done

| # | Plan | Phase | Status |
|---|---|---|---|
| 01 | [Baseline quality: install, typecheck, lint, CI](docs/plan_files/01-quality-typecheck-lint-ci.md) | 0 | ✅ |
| 02 | [Configuration and dependency cleanup](docs/plan_files/02-config-and-dependency-cleanup.md) | 0 | ⬜ |
| 03 | [Providers out of `app/` and new folder structure](docs/plan_files/03-providers-out-of-app.md) | 0 | ⬜ |
| 04 | [Database schema, RLS, Storage, seed and types](docs/plan_files/04-database-schema-rls-storage.md) | 0 | ⬜ |
| 05 | [Fix artist/album relations](docs/plan_files/05-fix-artist-album-relations.md) | 1 | ⬜ |
| 06 | [Persistent session and startup](docs/plan_files/06-persistent-session-and-startup.md) | 1 | ⬜ |
| 07 | [Authentication: mobile OAuth and password recovery](docs/plan_files/07-auth-oauth-and-password-recovery.md) | 1 | ⬜ |
| 08 | [Validation with Zod + React Hook Form](docs/plan_files/08-validation-zod-react-hook-form.md) | 1 | ⬜ |
| 09 | [Global player with Zustand and mini-player](docs/plan_files/09-global-player-zustand.md) | 2 | ⬜ |
| 10 | [Background audio and interruptions](docs/plan_files/10-background-audio-and-interruptions.md) | 2 | ⬜ |
| 11 | [Listening history](docs/plan_files/11-listening-history-play-history.md) | 2 | ⬜ |
| 12 | [Home](docs/plan_files/12-home-feed.md) | 2 | ⬜ |
| 13 | [Search](docs/plan_files/13-search.md) | 2 | ⬜ |
| 14 | [Library, playlists and favorites](docs/plan_files/14-library-playlists-favorites.md) | 2 | ⬜ |
| 15 | [Artist and album pages](docs/plan_files/15-artist-and-album-pages.md) | 2 | ⬜ |
| 16 | [Settings and profile](docs/plan_files/16-settings-and-profile.md) | 3 | ⬜ |
| 17 | [Rooms: creation and access](docs/plan_files/17-rooms-creation-and-access.md) | 4 | ⬜ |
| 18 | [Rooms: realtime sync and drift](docs/plan_files/18-rooms-realtime-sync-and-drift.md) | 4 | ⬜ |
| 19 | [Rooms: presence and leadership](docs/plan_files/19-rooms-member-presence.md) | 4 | ⬜ |
| 20 | [Offline cache and data saver](docs/plan_files/20-offline-cache-and-data-saver.md) | 5 | ⬜ |

---

## Implementation log

Entries are in reverse chronological order (most recent at the top). For each new implementation add an entry in this format:

```markdown
### YYYY-MM-DD — Short title
- **Plan**: [NN — name](docs/plan_files/NN-....md) (steps X–Y)
- **What changes**: description for whoever uses or develops the app
- **Main files**: list
- **Verification**: how it was tested (typecheck, lint, tests, run on iOS/Android/web)
- **Notes**: decisions made, known limitations, things postponed
```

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
