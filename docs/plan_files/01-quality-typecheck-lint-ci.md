# 01 — Baseline quality: installation, typecheck, lint, tests and CI

**Size**: M · **Prerequisites**: none · **Reference**: PROJECT_GUIDE.md §9 (final note)

## Problem
The project has never been verified: `node_modules` is missing, `tsc` and `expo lint` have never been run, there are no tests and no CI. Some devDependencies look suspicious (Babel CLI 8, `@babel/plugin-transform-modules-commonjs`, TypeScript `^7`) and there is a script that modifies `node_modules` ([scripts/patch-expo.js](../../scripts/patch-expo.js)). Before changing anything we need a baseline that compiles and an automatic way to catch regressions.

## Goal / completion criteria
- [ ] `npm install` works on a clean machine.
- [ ] `npx expo-doctor` reports no blocking errors.
- [ ] `npx tsc --noEmit` passes with 0 errors.
- [ ] `npx expo lint` passes with 0 errors.
- [ ] The app starts on iOS, Android and web up to the Welcome screen.
- [ ] There is at least one automated test and a CI pipeline that runs typecheck, lint and tests on every push/PR.

## Files involved
`package.json`, `package-lock.json`, `tsconfig.json`, `scripts/patch-expo.js`, new `eslint.config.js`, new `jest.config.js` (or a section in package.json), new `.github/workflows/ci.yml`, all `.tsx` files with type errors.

## Roadmap

### Phase 1 — Installation and diagnosis
1. [ ] Check the Node version with `node -v` (Expo SDK 58 requires `^22.13 || ^24.3 || >=26`; Node 20 is end-of-life).
2. [ ] `npm install` and note warnings and errors.
3. [ ] `npx expo-doctor` and save the output: it will list packages with versions incompatible with SDK 58.
4. [ ] `npx expo install --fix` to align Expo/React Native package versions.
5. [ ] Evaluate the non-standard devDependencies:
   - `@babel/cli`, `@babel/plugin-transform-modules-commonjs`: not needed in an Expo project (Metro uses `babel-preset-expo`). Remove them.
   - `typescript ^7`: check the version recommended by Expo SDK 58 (`npx expo install typescript` shows the compatible one) and align with it.
   - Make sure `@types/react` is present and aligned with React 19.3.

### Phase 2 — Remove `patch-expo.js`
6. [ ] After steps 4-5, try removing `"postinstall": "node scripts/patch-expo.js"` from `package.json`, delete `node_modules` and reinstall.
7. [ ] Run `npx expo start` and open on iOS, Android and web.
8. [ ] If the app starts without errors → delete `scripts/patch-expo.js`. If errors show up in `expo-modules-core` (polyfill, `Platform`, `uuid`) → note the exact error, find the cause (usually a dependency or a Babel config forcing CommonJS) and fix it at the root; keep the script only as a last resort, with a comment explaining why.

### Phase 3 — Typecheck
9. [ ] `npx tsc --noEmit` and collect the errors.
10. [ ] Fix the errors without using `any` where possible. Expected errors: untyped `useQuery` results (`albums`, `artists` in [library.tsx](../../app/(tabs)/library.tsx)), `as any` casts on non-existent routes, `color as any` on icons.
11. [ ] The `as any` casts on non-existent routes (`/artist/...`, `/playlist/...`) should stay, with a `// TODO plan 14/15/16`, until those routes exist: with `typedRoutes` enabled, once the screens are created the casts can be removed.

### Phase 4 — Lint
12. [ ] `npx expo lint`: on first run it creates Expo's ESLint configuration (`eslint.config.js`). Accept.
13. [ ] Fix errors and warnings: unused imports (`Link`, `Alert`, `ScrollView`…), missing dependencies in `useEffect` arrays, unused variables (`newPosition` in [player.tsx](../../app/player.tsx)).
14. [ ] (Optional) Add Prettier with `eslint-config-prettier` for consistent formatting.

### Phase 5 — Tests
15. [ ] Install Expo's test preset: `npx expo install jest-expo jest @testing-library/react-native` and `@types/jest` as a devDependency.
16. [ ] Configure `"jest": { "preset": "jest-expo" }` and the `"test": "jest"` script in `package.json`.
17. [ ] First unit test on [lib/utils.ts](../../lib/utils.ts) (`formatDuration(0) === "0:00"`, `formatDuration(61000) === "1:01"`, `clamp`).
18. [ ] Prepare a mock of the Supabase client (`lib/__mocks__/supabase.ts`: Jest manual mocks for project modules live next to the module) to reuse in later plans.

### Phase 6 — CI
19. [ ] Create `.github/workflows/ci.yml` that, on `push` and `pull_request`, runs: checkout, setup Node 24 LTS, `npm ci`, `npx tsc --noEmit`, `npx expo lint`, `npm test`.
20. [ ] Add handy scripts to `package.json`: `"typecheck": "tsc --noEmit"`, `"lint": "expo lint"`.

## Verification
- Green CI on a test branch.
- App starts on the iOS simulator, Android emulator and browser up to Welcome.

## Risks and notes
- Removing `patch-expo.js` may break startup: do this step on a separate branch.
- Do not fix functional bugs here (they belong to later plans): the only goal is "it compiles, it is linted, it has CI".
