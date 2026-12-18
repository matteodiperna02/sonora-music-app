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
| 01 | [Baseline quality: install, typecheck, lint, CI](docs/plan_files/01-quality-typecheck-lint-ci.md) | 0 | ⬜ |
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
