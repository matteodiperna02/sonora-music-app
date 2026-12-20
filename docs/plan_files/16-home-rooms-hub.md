# 16 — Home as rooms hub and navigation cleanup

**Size**: M · **Prerequisites**: 09, 12 · **Replaces**: [archived plan 12 (home feed)](archive/12-home-feed.md)

## Problem
Home and the tabs still follow the original "Spotify-like" idea: a catalog feed (recommended, new releases, recently played), a Library tab with playlists/favorites/albums/artists, links to artist/album pages that do not exist, and a hard-coded greeting ("Venkatesh"). In the rooms-first product the first thing a user needs is: **my rooms, join a room, create a room**.

## Goal / completion criteria
- [ ] Home shows: greeting with the real display name, "Create room", "Join with code", **my rooms** (owned and joined) with what is playing and how many are listening.
- [ ] Tabs reflect the product: e.g. **Home** (rooms), **Search** (browse the catalog, add/request songs to a room), **Settings**. The Library tab is removed or reduced.
- [ ] No dead links (artist/album pages, playlists) and no `as any` route casts left.
- [ ] Pull to refresh, loading skeletons, empty states with a clear call to action.

## Roadmap

### Phase 1 — Information architecture
1. [ ] Decide the final tabs with the project owner (proposal above). Remove `library.tsx` or turn it into "My rooms"; remove links to artist/album pages and the related `TODO(plan 16)` casts.
2. [ ] Remove the catalog-feed sections from Home, or keep one "Browse songs" entry that opens Search.

### Phase 2 — Home
3. [ ] Greeting from `profile.display_name` and time of day.
4. [ ] Primary actions: "Create room", "Join with code".
5. [ ] "My rooms" list: room name, owner badge, current song, listener count (from presence, plan 15, when available), unread requests badge for owners.
6. [ ] Empty state for new users: short explanation of how rooms work + the two actions.
7. [ ] Pull to refresh; skeletons while loading; error banner with retry.

### Phase 3 — Search tab
8. [ ] Browse/search the catalog (music source of plan 10). From a result: "Request in room…" / "Add to room…" choosing among my rooms.

### Phase 4 — Polish
9. [ ] Fix the `TrackArtwork` fallback icon centering (old note from plan 03).
10. [ ] Accessibility labels on the new controls.

### Phase 5 — Tests
11. [ ] Component tests for Home states (loading, empty, with rooms, error).

## Verification
- A new user understands from Home how to start; an existing user reaches any of their rooms in one tap.
- No navigation to non-existent routes (typed routes compile without casts).

## Risks and notes
- The catalog data layer from plans 04–05 stays: it is the music source for requests (plan 10).
