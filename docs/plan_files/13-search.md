# 13 — Search: debounce, multi-index search, genres and real recent searches

**Size**: M · **Prerequisites**: 05 · **Reference**: PROJECT_GUIDE.md §1, §6 (Search)

## Problem
In [app/(tabs)/search.tsx](../../app/(tabs)/search.tsx):
- one network query per keystroke (no debounce, contrary to the README);
- search only looks at the track **title** and the artist **name**: no albums, no genres, searching for an artist's name doesn't return their tracks;
- "Browse all" (genres), "Recent searches" and "Trending now" are **fake, static** lists;
- tapping a genre/suggestion writes into the field but doesn't show results (`showResults` stays `false`);
- `onBlur` hides the results after 200 ms: closing the keyboard makes the results disappear;
- tapping an artist goes to `/artist/:id`, a non-existent route (plan 15);
- Home passes a `query` param that search ignores.

## Goal / completion criteria
- [ ] ~300 ms debounce; no requests under 2 characters.
- [ ] Grouped results: Tracks, Artists, Albums (and public Playlists, after plan 14).
- [ ] Search tolerant of case, accents and small typos.
- [ ] Real genres from the catalog; real, persisted recent searches.
- [ ] Results stay visible when the keyboard is closed.

## Roadmap

### Phase 1 — Search backend
1. [ ] Migration (plan 04): enable the `pg_trgm` and `unaccent` extensions.
2. [ ] Create the RPC function `search_catalog(q text, max int)` that returns tracks by searching track title, artist name and album title, ordered by similarity (pg_trgm's `similarity()`), plus a similar function for artists and albums (or a single function returning JSON with the three groups).
3. [ ] GIN trigram indexes on `tracks.title`, `artists.name`, `albums.title`.
4. [ ] Sanitize input: escape the `%` and `_` characters if you keep using `ILIKE`.
5. [ ] (More advanced alternative) full-text search with a generated `tsvector` column: consider only if trigram search isn't enough.

### Phase 2 — Client
6. [ ] Create `hooks/useDebouncedValue.ts` (300 ms) and use the debounced value in the `queryKey`.
7. [ ] TanStack Query's `placeholderData: keepPreviousData` so results don't "flicker" between keystrokes.
8. [ ] Remove the `showResults`/`onBlur` logic: results are visible if `debouncedQuery.length >= 2`.
9. [ ] Read the initial param with `useLocalSearchParams<{ q?: string }>()` to support navigation from Home and deep links.
10. [ ] `keyboardShouldPersistTaps="handled"` and `keyboardDismissMode="on-drag"` on the lists.

### Phase 3 — Real initial content
11. [ ] Genres: query `select distinct genre from tracks` (or a dedicated `genres` table with color/image). Tapping a genre opens `app/genre/[name].tsx` with that genre's tracks, instead of writing into the field.
12. [ ] Recent searches: save the last 10 searches **that led to a tap on a result** in AsyncStorage (or in a persisted Zustand store); "Clear" button for each and "Clear all".
13. [ ] "Trending now": replace the made-up playlists (which reference playlist names from other services) with the most-played tracks in the last 7 days from `play_history` (RPC `get_trending_tracks`), or remove the section until there is data.

### Phase 4 — Results
14. [ ] Tracks: tap → `playQueue(results, index)` (plan 09).
15. [ ] Artists → `/artist/[id]`; Albums → `/album/[id]` (plan 15).
16. [ ] Empty state with suggestions; error state with "Retry".
17. [ ] Highlight in bold the part of the text that matches the search (optional).

## Verification
- Quickly type "weeknd": a single network request after the pause (check with network logs or a counter in tests).
- Searching for an artist's name shows the artist **and** their tracks.
- "beyonce" finds "Beyoncé" (unaccent).
- Test of the debounce hook with fake timers.

## Risks and notes
- RPC functions must respect RLS: define them as `security invoker` (default) and not `security definer`, unless there's a justified need.
