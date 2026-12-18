# 08 — Form validation with Zod + React Hook Form

**Size**: S · **Prerequisites**: 07 (final authentication forms) · **Reference**: PROJECT_GUIDE.md §1

## Problem
Zod and React Hook Form are installed but never used. Validation is done by hand with `if` statements in [email-signup.tsx](../../app/(auth)/email-signup.tsx) and [phone-signup.tsx](../../app/(auth)/phone-signup.tsx); login validates nothing; messages are a single banner, not per field. There is also no validation of data coming from the DB.

## Goal / completion criteria
- [ ] All forms (login, signup, phone, OTP, forgot password, new password, edit profile, create playlist, create room) use React Hook Form + a Zod schema.
- [ ] Errors shown under the relevant field.
- [ ] Schemas shared in a single place and tested.

## Files involved
New: `lib/validation/auth.ts`, `lib/validation/profile.ts`, `lib/validation/playlist.ts`, `lib/validation/room.ts`, `components/form/FormTextInput.tsx`. Modified: all screens with forms.

## Roadmap

### Phase 1 — Setup
1. [ ] Install the resolver: `npx expo install @hookform/resolvers` (check that the version supports **Zod v4**, which is installed in the project).
2. [ ] Create `components/form/FormTextInput.tsx`: a `TextInput` wrapper connected to React Hook Form's `Controller`, with label, theme styling, error message under the field and accessibility (`accessibilityLabel`, `accessibilityHint` with the error).

### Phase 2 — Schemas
3. [ ] `lib/validation/auth.ts`:
   - `loginSchema`: valid email, non-empty password.
   - `signupSchema`: name 2–50 characters, email, password ≥ 8 characters (with at least one letter and one number, if you want), matching `confirmPassword` (`.refine` with `path: ["confirmPassword"]`).
   - `phoneSchema`: number in E.164 format (regex `^\+[1-9]\d{6,14}$`).
   - `otpSchema`: exactly 6 digits.
   - `forgotPasswordSchema`, `resetPasswordSchema`.
4. [ ] `lib/validation/profile.ts` (display name), `playlist.ts` (title 1–100, `is_public`), `room.ts` (room name, visibility).
5. [ ] Align Zod limits with the DB constraints (plan 04) and with the Supabase Auth password settings.

### Phase 3 — Migrating the forms
6. [ ] Login → `useForm({ resolver: zodResolver(loginSchema) })`, `handleSubmit`, button disabled with `formState.isSubmitting`.
7. [ ] Email signup: remove the manual `if`s.
8. [ ] Phone: two separate forms (number, code) or one schema per step.
9. [ ] Forgot password / new password (plan 07).
10. [ ] Server errors (e.g. "Invalid login credentials") should be set with `setError("root", ...)` and shown in the general banner; field errors stay under the fields.

### Phase 4 — Incoming data validation (optional but recommended)
11. [ ] For room Realtime payloads (plan 18), which come from other clients, validate with a Zod schema before applying them to state.
12. [ ] For route parameters (`useLocalSearchParams`), validate `trackId`/`id` as UUIDs before querying.

### Phase 5 — Tests
13. [ ] Unit tests of the schemas: valid and invalid cases for each.

## Verification
- Submitting empty or wrong forms shows per-field errors, without network calls.
- Tests green.

## Risks and notes
- Zod v4 changed some APIs compared to v3 (e.g. custom error messages, `z.email()` as a top-level function): consult the Zod v4 documentation, not old examples.
