# 07 — Auth essentials (password recovery, e-mail confirmation) and form validation

**Size**: M · **Prerequisites**: 04, 06 · **Replaces**: [archived plan 07](archive/07-auth-oauth-and-password-recovery.md) (e-mail and UX parts) and [archived plan 08](archive/08-validation-zod-react-hook-form.md). Social login moved to [plan 19](19-social-login-oauth.md).

## Problem
Rooms need people with an account, so e-mail sign-up and sign-in must be solid:
- "Forgot password?" in [login.tsx](../../app/(auth)/login.tsx) leads to a non-existent route.
- If Supabase requires e-mail confirmation (it does by default in the cloud, plan 18), sign-up returns no session and the user is left on the form with no explanation.
- Validation is done by hand with `if`s (sign-up, phone) or not at all (login); errors are a single banner. Zod and React Hook Form are installed but unused.
- The Welcome screen shows buttons for providers that do not work (Google, LinkedIn, phone without an SMS provider).
- `loading` from `useAuth()` only means "restoring the session": buttons are not disabled while a request is running.

## Goal / completion criteria
- [ ] Complete "forgot password" flow: e-mail → link → new password, testable locally with Mailpit.
- [ ] Sign-up with a "check your e-mail" screen when confirmation is required, with "resend".
- [ ] All auth forms use React Hook Form + Zod, with errors under each field and server errors in a banner.
- [ ] No dead buttons: providers that are not configured are hidden (social login returns with plan 19).
- [ ] Every auth button shows its own loading state.

## Files involved
New: `app/(auth)/forgot-password.tsx`, `app/(auth)/reset-password.tsx`, `app/(auth)/check-email.tsx`, `lib/auth/redirect.ts`, `lib/validation/auth.ts`, `components/form/FormTextInput.tsx`. Modified: `providers/AuthProvider.tsx`, the `(auth)` screens, `supabase/config.jsonc` (redirect URLs), `app.json` if needed.

## Roadmap

### Phase 1 — Form foundations
1. [ ] `npx expo install @hookform/resolvers` (check Zod v4 support).
2. [ ] `components/form/FormTextInput.tsx`: `Controller`-based input with label, theme styling, error text and accessibility hint.
3. [ ] `lib/validation/auth.ts`: `loginSchema`, `signupSchema` (name 2–80 like the DB constraint, e-mail, password ≥ 8, matching confirmation), `forgotPasswordSchema`, `resetPasswordSchema`. Use Zod v4 APIs (e.g. `z.email()`).
4. [ ] Unit tests for every schema.

### Phase 2 — Migrate the forms
5. [ ] Login and e-mail sign-up with `useForm` + `zodResolver`; submit disabled while `isSubmitting`; server errors via `setError("root", …)`.
6. [ ] `AuthProvider`: auth functions return `{ error?, needsConfirmation? }`; remove reliance on the global `loading` in the forms.

### Phase 3 — E-mail confirmation
7. [ ] `lib/auth/redirect.ts`: build the redirect URL with `expo-linking` / `makeRedirectUri` (check the SDK 58 docs) for `sonora://auth/callback` and the web origin; add them to `additional_redirect_urls` in `supabase/config.jsonc`.
8. [ ] `signUp` with `emailRedirectTo`; if `data.session` is null → `/(auth)/check-email` with "Resend" (`supabase.auth.resend({ type: "signup", email })`).
9. [ ] Handle the callback deep link: exchange the code / set the session (PKCE vs implicit: check the current Supabase guide for Expo) so the protected routes of plan 06 open the app.
10. [ ] Locally confirmations are disabled (`enable_confirmations = false`): enable them temporarily to test the flow with Mailpit (http://127.0.0.1:54324), and document how.

### Phase 4 — Password recovery
11. [ ] `forgot-password.tsx`: e-mail → `resetPasswordForEmail(email, { redirectTo })` → always the same confirmation message (do not reveal which e-mails exist).
12. [ ] `reset-password.tsx`: opened from the e-mail link or the `PASSWORD_RECOVERY` event (already observed in `AuthProvider`); new password + confirmation → `updateUser({ password })`.
13. [ ] The recovery session must not let the user into the app before the new password is set (route guard condition).

### Phase 5 — Clean Welcome and sign-in screens
14. [ ] Hide Google / Microsoft / LinkedIn buttons and the LinkedIn screen until plan 19; hide phone sign-up unless an SMS provider is configured (feature flag), or keep it behind a clear "coming soon".
15. [ ] `KeyboardAvoidingView` on form screens; make "Terms" and "Privacy" either real links or remove them.

### Phase 6 — Tests
16. [ ] Unit: schemas, `AuthProvider` new return values.
17. [ ] End-to-end in the browser (local stack + Mailpit): sign-up with confirmation enabled → e-mail in Mailpit → link → signed in; forgot password → e-mail → new password → sign in with it.

## Verification
- Forms show per-field errors without network calls on invalid input.
- Both e-mail flows complete locally through Mailpit.

## Risks and notes
- Deep links in Expo Go use `exp://` URLs that change with the network: for reliable native tests use a development build.
- Keep the password rules aligned with the Supabase Auth settings (`minimum_password_length`).
