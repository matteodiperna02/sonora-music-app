# 02 — Cleanup of configuration, dependencies and leftover files

**Size**: S · **Prerequisites**: 01 · **Reference**: PROJECT_GUIDE.md §8, §9 items 11-12

## Problem
- Template files that are never used: [App.js](../../App.js), [index.js](../../index.js), [global.css](../../global.css).
- Installed but useless dependencies: `react-native-vector-icons` (duplicate of `@expo/vector-icons`), `@react-navigation/stack` (Expo Router uses the native stack); `@react-navigation/bottom-tabs` and `@react-navigation/native` should be kept only if required by Expo Router SDK 58.
- [app.json](../../app.json): unnecessary Android `RECORD_AUDIO` (microphone) permission; invalid `"background"` value in `UIBackgroundModes`; bundle ID `com.venkatesh.sonora` belonging to the original author.
- Personal references to the author: "Venkatesh" greeting on Home (handled by plan 12), clone URL in the README.
- [AGENTS.md](../../AGENTS.md) points to `src/app/` but the project uses `app/`.

## Goal / completion criteria
- [ ] No unused files in the root.
- [ ] Only dependencies that are actually used or planned (zustand, zod, react-hook-form, async-storage and expo-image-picker **stay**: they are needed by plans 06, 08, 09, 16).
- [ ] `app.json` with your own identifiers and minimal permissions.
- [ ] README and AGENTS.md consistent with the project.

## Roadmap

### Phase 1 — Leftover files
1. [ ] Check that `package.json` has `"main": "expo-router/entry"`; then delete `App.js` and `index.js`.
2. [ ] Delete `global.css` (no Tailwind/NativeWind installed). If you want NativeWind in the future, add it with a dedicated plan.
3. [ ] Start the app and confirm it runs as before.

### Phase 2 — Dependencies
4. [ ] `grep -r "react-native-vector-icons" app lib` → no results → `npm uninstall react-native-vector-icons`.
5. [ ] `npm uninstall @react-navigation/stack` (not imported anywhere).
6. [ ] For `@react-navigation/native` and `@react-navigation/bottom-tabs`: check with `npx expo-doctor` whether Expo Router SDK 58 requires them as peer dependencies; remove them only if not required.
7. [ ] Note in a PR comment which "unused" packages stay because they are planned (zustand → 09, zod/react-hook-form → 08, async-storage → 06, expo-image-picker → 16).

### Phase 3 — app.json
8. [ ] Change `ios.bundleIdentifier` and `android.package` to your own identifier (e.g. `com.<yourname>.sonora`). This must be done **before** the first EAS build: it cannot be changed after publishing.
9. [ ] Remove `android.permission.RECORD_AUDIO` from the permissions. Configure the `expo-audio` plugin with explicit options, e.g. `["expo-audio", { "recordAudioAndroid": false }]` (check the option names in the v58 docs), so the plugin doesn't re-add the microphone permission.
10. [ ] Remove `"background"` from `UIBackgroundModes` (the correct configuration for background audio is in plan 10).
11. [ ] Evaluate `MODIFY_AUDIO_SETTINGS`: keep it only if needed for audio focus handling (check in plan 10).
12. [ ] Add `icon` and `splash` (the assets already exist in `assets/` but are not referenced).
13. [ ] `npx expo prebuild --clean` in a temporary folder to check that the generated Android manifest and Info.plist are as expected, then delete the generated folders (they are in `.gitignore`).

### Phase 4 — Documentation
14. [ ] README: fix the clone URL, add a "Project status" section linking to `docs/plan_files/00-INDEX.md`, remove untrue claims until the plans are completed (or mark them as "planned").
15. [ ] AGENTS.md: replace `src/app/` with `app/` and add the folder convention defined in plan 03.
16. [ ] Update the license/copyright if you redistribute the project (the MIT license requires keeping the original author's notice).

## Verification
- `npx expo-doctor`, `npx tsc --noEmit`, `npx expo lint` green.
- The app starts; the generated manifest does not contain `RECORD_AUDIO`.

## Risks and notes
- Removing React Navigation packages required by Expo Router breaks navigation: proceed one at a time and start the app after each.
