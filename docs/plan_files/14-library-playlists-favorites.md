# 14 — Library: playlists, favorites, saved albums and artists

**Size**: L · **Prerequisites**: 04, 09 · **Reference**: PROJECT_GUIDE.md §6 (Library, Player)

## Problem
In [app/(tabs)/library.tsx](../../app/(tabs)/library.tsx) and [app/player.tsx](../../app/player.tsx):
- "+" and "Create playlist" do nothing; there is no playlist detail screen (`/playlist/:id` doesn't exist);
- you can't add tracks to playlists, reorder them, rename or delete playlists;
- the heart in the player doesn't save to favorites, so the "Tracks" (favorites) tab stays empty;
- the "Albums" and "Artists" tabs show **the whole catalog**, while the labels talk about "saved" albums and "followed" artists: the tables to save them don't exist;
- public playlists (`is_public`) are neither visible nor shareable to other users.

## Goal / completion criteria
- [ ] Full CRUD for playlists (create, rename, public/private, delete) and for the tracks inside them (add, remove, reorder).
- [ ] Favorites working from the player, track rows and album detail.
- [ ] Real saved albums and followed artists.
- [ ] Playlist detail screen with "Play" and "Shuffle".
- [ ] Optimistic updates and a consistent cache.

## Roadmap

### Phase 1 — Database
1. [ ] Migration: tables `saved_albums (user_id, album_id, created_at, composite pk)` and `followed_artists (user_id, artist_id, created_at, composite pk)`, with "own user only" RLS.
2. [ ] `playlists`: add `description text`, `cover_path text`, `updated_at timestamptz`.
3. [ ] `playlist_tracks`: make `position` not null; add `added_at`. Consider a dedicated primary key (`id`) if you want to allow the same track twice in the same playlist.
4. [ ] RPC `reorder_playlist_track(playlist_id, track_id, new_position)` that moves the track and renumbers positions in a transaction (avoids inconsistent states from multiple client updates).
5. [ ] RPC `add_track_to_playlist(playlist_id, track_id)` that appends at the end by computing `max(position) + 1`.

### Phase 2 — Data layer (`lib/api/library.ts` + hooks)
6. [ ] Queries: `usePlaylists()`, `usePlaylist(id)` (with tracks ordered by `position` and `TRACK_SELECT`), `useFavorites()`, `useIsFavorite(trackId)`, `useSavedAlbums()`, `useFollowedArtists()`.
7. [ ] Mutations with `useMutation` and optimistic updates (`onMutate` updates the cache, `onError` rolls back, `onSettled` invalidates): `createPlaylist`, `updatePlaylist`, `deletePlaylist`, `addToPlaylist`, `removeFromPlaylist`, `reorderPlaylist`, `toggleFavorite`, `toggleSavedAlbum`, `toggleFollowArtist`.
8. [ ] For `useIsFavorite` on long lists: load the set of favorite ids once (`Set<string>`) instead of one query per row.

### Phase 3 — Screens
9. [ ] `app/playlist/[id].tsx`: cover (mosaic of the first 4 artworks if `cover_path` is empty), title, owner, number of tracks and total duration, "Play"/"Shuffle" buttons, track list. If owner: edit, reorder (drag), remove (swipe), delete playlist with confirmation.
10. [ ] Modal `app/playlist/new.tsx` (or bottom sheet): title + visibility, validated with Zod (plan 08).
11. [ ] Reusable "Add to playlist" bottom sheet (from player, track rows, album): list of playlists + "New playlist".
12. [ ] Library:
    - "+" at the top and "Create playlist" → creation modal;
    - "Tracks" tab → rename it "Liked songs", with "Play all";
    - "Albums" tab → `saved_albums`; "Artists" tab → `followed_artists`;
    - empty states with a call to action ("Search for an album and tap the heart to save it").
13. [ ] Fix the structure: the "Create playlist" button is outside the `FlatList` and ends up below the list; move it into the list header.

### Phase 4 — Integration
14. [ ] Heart in the player and mini-player → `toggleFavorite`, filled/empty icon depending on the state.
15. [ ] "Save album" (plan 15) and "Follow artist" (plan 15) buttons.
16. [ ] Sharing public playlists: `Share.share` with the deep link `sonora://playlist/<id>`.
17. [ ] Invalidate Home when favorites change (if they're used for recommendations).

### Phase 5 — Tests
18. [ ] Tests of the optimistic mutations with a mocked client (success and rollback on error).
19. [ ] RLS tests: a user can't modify another user's playlist, nor read it if private.

## Verification
- Full flow: create playlist → add 3 tracks from the player → reorder → rename → make public → open from a second account via link → delete.
- Heart in the player → the track appears immediately in the favorites tab.

## Risks and notes
- Reordering with multiple client `update`s can leave duplicate positions on errors: hence the transactional RPC.
