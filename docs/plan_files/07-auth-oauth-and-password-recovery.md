# 07 — Authentication: mobile OAuth, password recovery, email confirmation

**Size**: M · **Prerequisites**: 04, 06 · **Reference**: PROJECT_GUIDE.md §5, §6

## Problem
- `googleLogin`/`linkedinLogin`/`microsoftLogin` call `signInWithOAuth` without `redirectTo` and without opening an authentication browser: on iOS/Android they **never complete the login**.
- The LinkedIn screen ([linkedin-signup.tsx](../../app/(auth)/linkedin-signup.tsx)) is unreachable; Microsoft has no screen.
- "Forgot password?" in [login.tsx](../../app/(auth)/login.tsx) leads to a non-existent route.
- Email signup: if Supabase requires email confirmation, the user is sent to the tabs without a session.
- Phone login: no timer/resend code, no international prefix, number format not validated.
- OAuth errors only end up in `console.warn`.

## Goal / completion criteria
- [ ] Google login working on iOS, Android and web.
- [ ] LinkedIn (and optionally Microsoft) working or removed from the UI: no "dead" buttons.
- [ ] Complete "forgot password" flow: email → link → new password.
- [ ] Email signup with a "check your email" screen when confirmation is required.
- [ ] Phone login with prefix, code resend and countdown.
- [ ] Every error shown in the UI.

## Files involved
[providers/AuthProvider.tsx](../../app/providers/SupabaseProvider.tsx) (after plan 03), screens in `app/(auth)/`, new `lib/auth/oauth.ts`, `app/(auth)/forgot-password.tsx`, `app/(auth)/reset-password.tsx`, `app/(auth)/check-email.tsx`, `app.json`.

## Roadmap

### Phase 1 — Redirect configuration
1. [ ] Install: `npx expo install expo-auth-session expo-web-browser expo-crypto` (expo-crypto is required by expo-auth-session).
2. [ ] The `sonora` scheme is already in [app.json](../../app.json). Compute the redirect with `makeRedirectUri()` (from `expo-auth-session`) and log it in development to know which URL to register.
3. [ ] In Supabase → Authentication → URL Configuration add `sonora://**` and the URL used in development with Expo Go (e.g. `exp://**`) to the allowed redirects.

### Phase 2 — OAuth helper (`lib/auth/oauth.ts`)
4. [ ] Implement, following the Supabase "Native Mobile Deep Linking" guide:
   ```ts
   const redirectTo = makeRedirectUri();

   export async function createSessionFromUrl(url: string) {
     const { params, errorCode } = QueryParams.getQueryParams(url); // from expo-auth-session/build/QueryParams
     if (errorCode) throw new Error(errorCode);
     const { access_token, refresh_token } = params;
     if (!access_token) return;
     await supabase.auth.setSession({ access_token, refresh_token });
   }

   export async function signInWithProvider(provider: Provider) {
     const { data, error } = await supabase.auth.signInWithOAuth({
       provider,
       options: { redirectTo, skipBrowserRedirect: true },
     });
     if (error) throw error;
     const res = await WebBrowser.openAuthSessionAsync(data.url ?? "", redirectTo);
     if (res.type === "success") await createSessionFromUrl(res.url);
   }
   ```
5. [ ] On web: call `WebBrowser.maybeCompleteAuthSession()` in the screen that receives the redirect.
6. [ ] Handle deep links arriving cold (app closed) with `Linking.useURL()` / `useLinkingURL()` from `expo-linking` in the `(auth)` layout, passing the URL to `createSessionFromUrl`.
7. [ ] Evaluate the **PKCE** flow (`flowType: "pkce"` + `exchangeCodeForSession`) as a more secure alternative: check it on the PKCE page of the Supabase docs before adopting it.

### Phase 3 — Providers
8. [ ] **Google**: create OAuth credentials on Google Cloud Console (Web client: the redirect is Supabase's `https://<ref>.supabase.co/auth/v1/callback`), enable the provider in Supabase. Alternatively, for a native experience, consider native Google sign-in with `signInWithIdToken` (requires a development build).
9. [ ] **Apple**: mandatory on the App Store if you offer other social logins. Plan "Sign in with Apple" with `expo-apple-authentication` + `signInWithIdToken({ provider: "apple" })`.
10. [ ] **LinkedIn**: enable the "LinkedIn (OIDC)" provider in Supabase and use the correct provider id (check whether it is `linkedin_oidc` in the installed supabase-js version). Decide whether to keep it: if yes, add the button to Welcome/Login; if not, delete the screen.
11. [ ] **Microsoft (azure)**: same reasoning: either button + configuration, or remove `microsoftLogin` from the provider.
12. [ ] Turn the provider's login functions into functions that **return the error** (like `emailLogin`) and show it in the UI.

### Phase 4 — Email: confirmation and password recovery
13. [ ] `emailSignup`: if `data.session` is `null` → navigate to `/(auth)/check-email` ("We sent you a link"), with a "Resend" button (`supabase.auth.resend({ type: "signup", email })`).
14. [ ] Set `emailRedirectTo: makeRedirectUri({ path: "auth/callback" })` in `signUp`, so the email link reopens the app.
15. [ ] Create `app/(auth)/forgot-password.tsx`: email field → `supabase.auth.resetPasswordForEmail(email, { redirectTo })` → confirmation message (always the same, even if the email doesn't exist, so as not to reveal which accounts exist).
16. [ ] Create `app/(auth)/reset-password.tsx`: opened by the deep link (session created with `createSessionFromUrl`) or by the `PASSWORD_RECOVERY` event of `onAuthStateChange`; new password + confirmation form → `supabase.auth.updateUser({ password })`.
17. [ ] Customize the email templates in Supabase (language, app name).

### Phase 5 — Phone
18. [ ] International prefix selector (default from the device locale with `expo-localization`) and normalization to E.164 format (`+39...`).
19. [ ] 60 s countdown and "Resend code" button; "Change number" button.
20. [ ] Configure the SMS provider in Supabase (e.g. Twilio) and the sending limits; document in the README that without an SMS provider phone login doesn't work.

### Phase 6 — Shared UX
21. [ ] Loading state **per action** (today the provider's `loading` only indicates the initial session load and does not disable the buttons during login).
22. [ ] Make "Terms" and "Privacy Policy" in Welcome clickable (real pages or URLs).
23. [ ] `KeyboardAvoidingView` in screens with forms.

## Verification
- Manual test matrix: {Google, Apple, LinkedIn, Email, Phone} × {iOS, Android, Web}; for each: login, close app, reopen (session persisted), logout.
- Full password recovery from a real email.
- Unit test of `createSessionFromUrl` with success and error URLs.

## Risks and notes
- In **Expo Go** the redirect URL is `exp://...` and changes with the network IP: for reliable tests use a development build.
- Native Google/Apple sign-in requires a development build and credential configuration for each platform.
