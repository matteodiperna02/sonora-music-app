# 17 — Settings and profile

> Adapted to the rooms-first roadmap (was plan 16). Items tied to archived plans (offline mode, data saver, streaming quality, listening history) are **out of scope** unless the project owner brings them back: remove those switches from Settings instead of implementing them.

**Size**: L · **Prerequisites**: 04, 07 · **Reference**: PROJECT_GUIDE.md §6 (Settings)

## Problem
In [app/(tabs)/settings.tsx](../../app/(tabs)/settings.tsx) almost no item has an action:
- Profile → `/settings/profile` and Subscription → `/settings/subscription`: non-existent routes;
- Connected accounts, Playback, Notifications, Language, Theme, Following, Followers, Blocked users, Storage: no action;
- "Data saver" and "Offline mode": local state that is lost when leaving the screen;
- links to `sonora.app/...`, an unverified domain;
- "Pro" badge on a non-existent subscription;
- version "1.0.0 (build 1)" hard-coded;
- `expo-image-picker` installed but unused (avatar can't be changed).

## Goal / completion criteria
- [ ] Every visible item does something real, or is hidden until it exists.
- [ ] Editable profile: name and avatar.
- [ ] Persisted preferences (on the device or on the server).
- [ ] Version read from the configuration.
- [ ] Account deletion (mandatory for the App Store and Google Play if sign-up is allowed).

## Preliminary decision: what to keep
| Item | Proposed decision |
|---|---|
| Profile | Implement (Phase 2) |
| Subscription | **Hide**: in-app payments are a separate project (StoreKit/Play Billing, e.g. via RevenueCat) |
| Connected accounts | Implement (Phase 3) |
| Playback | Implement: streaming quality, crossfade (optional), normalization (optional) |
| Notifications | Hide until push notifications exist (future plan with `expo-notifications`) |
| Language | Implement with i18n (Phase 5) |
| Theme | Hide or implement the light theme (Phase 6) |
| Following / Followers / Blocked | Hide until a social system exists (future plan: `follows`, `blocks` tables) |
| Data saver / Offline / Storage | Archived plan 20 (offline) |
| About, Help, Privacy, Terms | Implement with real URLs or in-app pages |

## Roadmap

### Phase 1 — Settings infrastructure
1. [ ] `stores/settingsStore.ts` (Zustand + `persist` on AsyncStorage): `streamingQuality`, `dataSaver`, `offlineMode`, `language`, `theme`, `privateSession`.
2. [ ] Migration: `user_settings` table (or a JSON column in `profiles`) to sync across devices the preferences that make sense server-side; the rest stays local.
3. [ ] Restructure `SETTINGS_SECTIONS` so that each item declares an `href` or `onPress` (no `switch` on strings) and a `visible` flag.
4. [ ] Turn the sub-pages into real routes: `app/settings/profile.tsx`, `app/settings/playback.tsx`, `app/settings/accounts.tsx`, `app/settings/language.tsx`, `app/settings/about.tsx`. Consider a nested Stack in the Settings tab (`app/(tabs)/settings/_layout.tsx`) to keep the tab bar visible.

### Phase 2 — Profile
5. [ ] `app/settings/profile.tsx`: form with React Hook Form + Zod (plan 07) for `display_name`.
6. [ ] Avatar: `expo-image-picker` → `launchImageLibraryAsync({ mediaTypes: ["images"], allowsEditing: true, aspect: [1, 1], quality: 0.8 })` (check the shape of `mediaTypes` in the SDK 58 docs); resize (`expo-image-manipulator`) to 512×512; upload to the `avatars` bucket at path `<user_id>/avatar-<timestamp>.jpg` (plan 04); update `profiles.avatar_url`; invalidate the profile query.
7. [ ] For uploads in React Native: read the file as an `ArrayBuffer` (e.g. `fetch(uri).then(r => r.arrayBuffer())`) and pass it to `supabase.storage.from("avatars").upload(path, buffer, { contentType: "image/jpeg", upsert: true })`.
8. [ ] Remove the previous avatar from storage after uploading the new one.
9. [ ] Email and phone: shown read-only; change email with `supabase.auth.updateUser({ email })` (requires email confirmation).
10. [ ] Change password (email accounts only) → `updateUser({ password })`.

### Phase 3 — Connected accounts
11. [ ] List identities with `supabase.auth.getUserIdentities()`.
12. [ ] Link a provider with `supabase.auth.linkIdentity({ provider })` (reuses the OAuth flow from plan 07) and unlink with `unlinkIdentity` (prevent unlinking the last identity). Requires the "manual linking" option enabled in Supabase.

### Phase 4 — Playback
13. [ ] Streaming quality (Low/Normal/High/Automatic): requires multiple variants of the same file (see archived plan 20 (offline)). If the catalog has only one variant, hide the item.
14. [ ] Integrate `privateSession` with the history tracker (archived plan 11 (history)) and "Clear history".

### Phase 5 — Language
15. [ ] `npx expo install expo-localization` + an i18n library (e.g. `i18next` + `react-i18next`).
16. [ ] Extract all UI strings (currently in English, written inside the components) into `locales/en.json` and `locales/it.json`.
17. [ ] Default language from the device, changeable from settings.

### Phase 6 — Theme (optional)
18. [ ] [ThemeProvider](../../providers/ThemeProvider.tsx) currently always returns the dark palette (even the "light" branch). To support the light theme: add `palette.light`, a "System/Light/Dark" choice from the store, `userInterfaceStyle: "automatic"` in `app.json`, an adaptive `StatusBar`, and check all screens with hard-coded colors (Welcome, Room).

### Phase 7 — About, support, legal
19. [ ] Version: `Constants.expoConfig?.version` (from `expo-constants`) and build number from `expo-application`.
20. [ ] Privacy policy and terms: publish real pages (even on a static site) and use `expo-web-browser` (`openBrowserAsync`) instead of `Linking.openURL`.
21. [ ] "Open source licenses" page (optional) and track credits (`rights_note`).

### Phase 8 — Account deletion
22. [ ] "Delete account" button with double confirmation.
23. [ ] Supabase Edge Function `delete-account` that, using the service role (server-side only), deletes the user from `auth.users`; related data is removed by the `on delete cascade` rules (plan 04) and files from storage.
24. [ ] After deletion: `signOut`, clear cache and stores, back to Welcome.

### Phase 9 — Logout
25. [ ] The current logout works; add: stop the player and `clearLockScreenControls` (plans 11, 14), leave active rooms (plan 15), `queryClient.clear()` (plan 06).

## Verification
- Every visible item leads to a working feature.
- Avatar uploaded from the gallery visible in Settings, in rooms and on a second device.
- Preferences kept after restart.
- Account deletion: the user can no longer log in and their data is no longer in the DB.

## Risks and notes
- Apple requires account deletion **inside the app** if the app allows creating one: it's not optional for publishing.
