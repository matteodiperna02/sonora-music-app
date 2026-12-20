# 06 — Persistent session and correct startup flow

**Size**: S · **Prerequisites**: 03 · **Reference**: PROJECT_GUIDE.md §1, §4, §9 items 2 and 7

> **Status**: done (2026-12-20). Implementation notes: [IMPROVEMENTS.md](../../IMPROVEMENTS.md).

## Problem
1. In [lib/supabase.ts:22](../../lib/supabase.ts#L22) `storage: undefined`: on iOS/Android the session lives only in memory → on every restart the user has to log in again.
2. In [SupabaseProvider.tsx:152-159](../../app/providers/SupabaseProvider.tsx#L152-L159) `loading` becomes `false` on the first render, before `getSession()` responds → [app/index.tsx](../../app/index.tsx) may send an already logged-in user to Welcome.
3. Automatic token refresh is not tied to the app state (foreground/background).
4. The redirect only happens from `app/index.tsx`: if the session expires while the user is in the tabs, they stay on protected screens.
5. There is no splash screen while loading (blank screen).

## Goal / completion criteria
- [x] Closing and reopening the app keeps the user logged in.
- [x] No Welcome "flash" for logged-in users.
- [x] Logout or expired session → immediate return to Welcome from any screen.
- [x] Splash screen visible until the session is determined.

## Roadmap

### Phase 1 — Supabase client
1. [x] Check that `@react-native-async-storage/async-storage` is installed in a compatible version (`npx expo install @react-native-async-storage/async-storage`) and install `react-native-url-polyfill` as indicated by the Supabase guide for React Native. *(The current Supabase Expo guide no longer uses the polyfill: not installed.)*
2. [x] Update [lib/supabase.ts](../../lib/supabase.ts):
   ```ts
   import "react-native-url-polyfill/auto";
   import AsyncStorage from "@react-native-async-storage/async-storage";
   import { Platform } from "react-native";

   export const supabase = createClient<Database>(url, key, {
     auth: {
       ...(Platform.OS !== "web" ? { storage: AsyncStorage } : {}),
       autoRefreshToken: true,
       persistSession: true,
       detectSessionInUrl: false,
     },
   });
   ```
3. [x] Remove the read of `Constants.expoConfig.extra` (not configured) or document it; keep the "demo mode" fallback but show a "Backend not configured" banner in the UI instead of just a `console.warn`.
4. [x] Register the `AppState` listener **once**, at module level: on `"active"` → `supabase.auth.startAutoRefresh()`, otherwise `supabase.auth.stopAutoRefresh()`.

### Phase 2 — AuthProvider
5. [x] Rewrite initialization: `loading` stays `true` until `getSession()` has responded (set it to `false` in the `finally` of that call, not in the effect on `session`).
6. [x] Once the `handle_new_user` trigger is in place (plan 04), remove `ensureProfile` and the insert in `emailSignup`; the profile is loaded with a `useQuery(["profile", userId])`.
7. [x] Handle the `onAuthStateChange` events (`SIGNED_IN`, `SIGNED_OUT`, `TOKEN_REFRESHED`, `USER_UPDATED`, `PASSWORD_RECOVERY` → plan 07).
8. [x] On logout: `queryClient.clear()` so the previous user's data is not shown at the next login; reset the player store (plan 09). *(Player store reset left as `TODO(plan 09)`: the store does not exist yet.)*

### Phase 3 — Route protection
9. [x] Move the redirect logic into the root layout using Expo Router's **protected routes** (check the `Stack.Protected` API with `guard` in the SDK 58 docs), for example:
   - `(auth)` group visible only if `!session`;
   - `(tabs)`, `player`, `room` groups visible only if `session`.
   If the API is not available in the installed version, use a `useEffect` in the layout with `useSegments()` + `router.replace()`.
10. [x] Simplify [app/index.tsx](../../app/index.tsx) (or delete it) depending on the chosen solution.
11. [x] Remove the scattered `router.replace("/(tabs)")` calls in the login screens: the redirect happens automatically when the session changes.

### Phase 4 — Splash screen
12. [x] Configure `expo-splash-screen` (plugin in `app.json` with `assets/splash-icon.png`). *(Already done in plan 02.)*
13. [x] `SplashScreen.preventAutoHideAsync()` at module level and `SplashScreen.hideAsync()` when `loading === false`.

## Verification
- Log in → fully close the app → reopen: you go straight into the tabs.
- Logout from Settings → back to Welcome, the back gesture does not return to the tabs.
- Network disabled at startup with a saved session: the app still gets in (the session is local).
- Unit test of the AuthProvider with a mocked Supabase client.

## Risks and notes
- On **web** AsyncStorage is not needed (supabase-js uses `localStorage`): that's why the `storage` option is platform-conditional.
- AsyncStorage is not encrypted. For better security you can use `expo-secure-store` for an encryption key + AsyncStorage for the payload (approach documented by Supabase); evaluate it before publishing.
