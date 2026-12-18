# 03 — Move providers out of `app/` and introduce the folder structure

**Size**: S · **Prerequisites**: 01 · **Reference**: PROJECT_GUIDE.md §9 item 3

## Problem
Expo Router treats **every file inside `app/`** as a route. The files in [app/providers/](../../app/providers/) have no `export default` and generate warnings ("missing the required default export"); they also become navigable URLs such as `/providers/queryClient`. On top of that, all screens contain duplicated components (track row, artwork, section header) and inline Supabase queries: we need a structure that later plans can build on.

## Goal / completion criteria
- [ ] `app/` contains only screens and `_layout.tsx`.
- [ ] No Expo Router warnings at startup.
- [ ] The `components/`, `hooks/`, `stores/`, `providers/`, `lib/api/` folders exist with at least the first extracted contents.
- [ ] Imports use the `@/` alias (already configured in [tsconfig.json](../../tsconfig.json)).

## Roadmap

### Phase 1 — Move providers
1. [ ] Create the `providers/` folder in the root.
2. [ ] `git mv app/providers/SupabaseProvider.tsx providers/AuthProvider.tsx` (rename it: it handles authentication, not Supabase in general).
3. [ ] `git mv app/providers/ThemeProvider.tsx providers/ThemeProvider.tsx`.
4. [ ] `git mv app/providers/queryClient.ts lib/queryClient.ts`.
5. [ ] Update all imports (`../providers/...`, `./providers/...`) in `app/**` to `@/providers/...` and `@/lib/...`.
6. [ ] Check that the `@/` alias also works at runtime with Metro (Expo supports tsconfig `paths` natively); if not, use relative paths.

### Phase 2 — Shared components
7. [ ] Create `components/TrackArtwork.tsx` (image or fallback icon, `size` prop).
8. [ ] Create `components/TrackRow.tsx` (currently duplicated in Home, Search, Library, Player queue).
9. [ ] Create `components/SectionHeader.tsx` (from [index.tsx](../../app/(tabs)/index.tsx)).
10. [ ] Create `components/EmptyState.tsx` and `components/ErrorBanner.tsx` (the error banner is copy-pasted in every auth screen).
11. [ ] Replace the inline versions with the new components.

### Phase 3 — Data layer
12. [ ] Create `lib/api/tracks.ts` with pure functions: `getTrack(id)`, `getRecommendedTracks()`, `getNewReleases()`, `searchTracks(q)`.
13. [ ] Create `lib/api/library.ts`, `lib/api/rooms.ts`, `lib/api/profiles.ts` with the queries currently in the screens.
14. [ ] Create `lib/queryKeys.ts` with centralized keys (e.g. `queryKeys.track(id)`), so cache invalidation in later plans is reliable.
15. [ ] (Optional) Create thin hooks in `hooks/` (`useTrack`, `useRecommendedTracks`…) that wrap `useQuery`.
16. [ ] Screens only call hooks/functions, never `supabase.from(...)` directly.

### Phase 4 — Theme
17. [ ] The duplicated color constants in [room/[id].tsx](../../app/room/[id].tsx) (`SURFACE`, `PRIMARY`…) must be replaced with `useTheme()`.

### Phase 5 — Documentation
18. [ ] Update the "Repository Structure" section of the README and [AGENTS.md](../../AGENTS.md) with the new structure.

## Verification
- Startup without missing-route warnings.
- `npx tsc --noEmit` and `npx expo lint` green.
- Manual navigation through all screens: nothing changes visually.

## Risks and notes
- This is a pure refactoring: **no behavior changes** in this plan. Make a separate PR so any regressions are easy to spot.
