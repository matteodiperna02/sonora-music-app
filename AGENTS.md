This is an Expo/React Native mobile application. Prioritize mobile-first patterns, performance, and cross-platform compatibility.

## Expo has changed — do not trust your training data

Expo ships breaking changes every SDK release. APIs you remember are likely renamed, moved, or removed. Before writing any code that touches an Expo, EAS, or React Native API:

1. Read the major version of the `expo` package in `package.json`.
2. Fetch the matching versioned docs: `https://docs.expo.dev/versions/v<major>.0.0/`
3. For anything else, fetch https://docs.expo.dev/llms.txt — an index of all Expo docs with corrections to common LLM misconceptions. Follow its links to the specific page you need; never answer from memory.

## Commands

Use `bunx` instead of `npx` if the project uses bun (`bun.lock` present).

```bash
npx expo install <package>  # ALWAYS use instead of npm/yarn/pnpm/bun add — resolves SDK-compatible versions
npx expo start              # start the dev server
npx expo lint               # lint
npx tsc --noEmit            # typecheck
npx expo-doctor             # diagnose dependency and config issues
npx expo install --fix      # fix incompatible package versions
```

Run lint, typecheck and tests before declaring any task done: `npm run typecheck && npm run lint && npm test` (the same checks run in CI).

## Project workflow

- The project uses **npm** (`package-lock.json`); Node `^22.13 || ^24.3 || >=26`.
- Product: a **rooms-first** app (see the product vision in `docs/plan_files/00-INDEX.md`): protected rooms, one owner, participants request songs, the owner approves. Work is organised in plans: `docs/plan_files/00-INDEX.md` (archived plans of the old idea in `docs/plan_files/archive/`). One branch per plan; record every implementation in `IMPROVEMENTS.md` (plan status + log entry).
- `TODO(plan NN)` comments mark code that a later plan rewrites.
- Backend: local Supabase stack in Docker (`npm run db:start`); the database is local-only until plan 18 (cloud). Every schema change is a new migration in `supabase/migrations/`, then `npm run db:types` (regenerates `lib/database.types.ts`, never edit it by hand) and `npm run db:test` (RLS tests). Never put the secret/service_role key in `EXPO_PUBLIC_*` variables.

## Navigation & Routing

- Use **Expo Router** for all navigation. Routes live in `app/` — every file there is a screen, `_layout.tsx` files define navigators. Keep non-route code (components, hooks, utils) outside `app/`.
- Folder convention (introduced by plan 03; `stores/` and `supabase/` are created by later plans):
  ```
  app/          routes only (screens and _layout files)
  components/   reusable UI components
  hooks/        custom hooks
  stores/       Zustand stores
  providers/    React providers (auth, theme)
  lib/          Supabase client, types, utilities
  lib/api/      data-access functions, one file per domain
  supabase/     SQL migrations, seed, Supabase CLI config
  ```
- Import with the `@/` alias (`@/lib/...`, `@/components/...`); screens use hooks from `hooks/` or functions from `lib/api/`, never `supabase.from(...)` directly. Tests go in `__tests__/` next to the code.
- Import `Link`, `router`, and `useLocalSearchParams` from `expo-router`.
- Docs: https://docs.expo.dev/router/introduction.md

## Building with EAS

Use EAS to build, sign, and submit the app in the cloud (`eas build`, `eas submit`) and to ship over-the-air updates (`eas update`) — no local Xcode or Android Studio required. Run EAS CLI as `bunx eas-cli <command>` in Bun projects, or `npx eas-cli@latest <command>` otherwise; substitute that for bare `eas` in docs examples.
Docs: https://docs.expo.dev/eas/index.md

## Rules

- If `ios/` and `android/` directories do not exist, they are generated (Continuous Native Generation). Never create or edit them by hand — configure native behavior in `app.json` and config plugins.
- Expo Go only includes its bundled native modules. After adding a library with native code, the app needs a development build: `npx expo run:ios|android` locally, or `eas build --profile development`.
- Prefer recommended Expo modules over third-party libraries, and check your available skills before adding dependencies. Docs: https://docs.expo.dev/versions/latest/index.md
