# 15 — Artist and album pages

**Size**: M · **Prerequisites**: 05, 09 (14 for save/follow) · **Reference**: PROJECT_GUIDE.md §6 (non-existent routes)

## Problem
Search and Library navigate to `/artist/:id` and `/album/:id` (with `as any` casts to get around `typedRoutes`), but these screens don't exist: the user lands on "Unmatched route". From the player you can't go to the track's artist or album.

## Goal / completion criteria
- [ ] `app/artist/[id].tsx` and `app/album/[id].tsx` exist and are reachable from Search, Library, Player, track rows.
- [ ] `as any` casts on routes removed (with `typedRoutes` the routes become typed).
- [ ] Deep links `sonora://artist/<id>` and `sonora://album/<id>` working.

## Roadmap

### Phase 1 — Data
1. [ ] Migration (optional): `artists.image_path`, `artists.bio`, `albums.release_date`, `albums.type` (`album`/`single`/`ep`).
2. [ ] `lib/api/catalog.ts`:
   - `getArtist(id)`; `getArtistTopTracks(id)` (the artist's tracks ordered by number of plays in `play_history`, RPC); `getArtistAlbums(id)`;
   - `getAlbum(id)` with artist; `getAlbumTracks(id)` (needs a `track_number` column in `tracks`: add it with a migration, otherwise order by title).
3. [ ] Matching hooks with keys in `lib/queryKeys.ts`.

### Phase 2 — Artist page (`app/artist/[id].tsx`)
4. [ ] Header with image (or initial), name, follower count (`count` on `followed_artists`), "Follow" button (plan 14), "Play" button (top tracks).
5. [ ] "Popular" section (top 5-10 tracks), "Discography" (horizontal albums), "Bio" if present.
6. [ ] Header that shrinks on scroll (optional, with `Animated` or Reanimated).

### Phase 3 — Album page (`app/album/[id].tsx`)
7. [ ] Large artwork, title, artist (tappable → artist page), year, number of tracks, total duration.
8. [ ] "Play", "Shuffle", "Save" (plan 14), "Share" buttons.
9. [ ] Track list with track numbers; tap → `playQueue(album tracks, index)`.

### Phase 4 — Links
10. [ ] Search and Library: remove `as any` from the `router.push` calls.
11. [ ] Player: tappable artist and album titles (close the modal and open the page); "Go to artist"/"Go to album" entries in the "…" menu.
12. [ ] Track rows: context menu with the same entries.
13. [ ] Check navigation: artist/album pages open above the tabs (root Stack) while keeping the mini-player visible, or inside a per-tab stack. Choose one solution and apply it everywhere (recommended: a nested Stack for each tab, so the tab bar stays visible).

### Phase 5 — States
14. [ ] Loading (skeleton), invalid / not found id (message + "Go back"), network error (retry).

## Verification
- From Search → artist → album → track → player → "Go to artist": every step works and "back" retraces the chain.
- `sonora://album/<id>` from the terminal (`npx uri-scheme open ...` or `xcrun simctl openurl`) opens the correct page.

## Risks and notes
- The per-tab stack choice (step 13) affects the structure of `app/`: make it before creating many screens.
