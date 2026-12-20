# 19 — Social login (OAuth): Google, Apple and others — optional

**Size**: M · **Prerequisites**: 07, 18 (OAuth providers need a public callback URL, i.e. the cloud project) · **Source**: phases 1–3 of [archived plan 07](archive/07-auth-oauth-and-password-recovery.md)

## Problem
`googleLogin` / `linkedinLogin` / `microsoftLogin` call `signInWithOAuth` without `redirectTo` and without an authentication browser: on iOS/Android they never complete. Plan 07 hides these buttons; this plan brings back the providers worth having.

## Goal / completion criteria
- [ ] Google sign-in working on iOS, Android and web.
- [ ] Sign in with Apple if any social login is offered on iOS (App Store rule).
- [ ] Other providers (LinkedIn, Microsoft) either working or removed from the code.
- [ ] Every error shown in the UI.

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

### Phase 4 — Tests
13. [ ] Unit test of `createSessionFromUrl` with success and error URLs.
14. [ ] Manual matrix: each provider × iOS / Android / web: sign in, close and reopen (session persisted), sign out.

## Risks and notes
- In **Expo Go** the redirect URL is `exp://...` and changes with the network IP: for reliable tests use a development build.
- Native Google/Apple sign-in requires a development build and credential configuration for each platform.
- Requires credentials created by the project owner on each provider's console (e.g. Google Cloud Console): the agent cannot create them.
