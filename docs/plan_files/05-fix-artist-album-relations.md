# 05 — Fix artist/album relations ("Unknown Artist" everywhere)

**Size**: S · **Prerequisites**: 03 (`lib/api` layer), 04 (generated types) · **Reference**: PROJECT_GUIDE.md §9 item 1

> **Status**: done (2026-12-19). Implementation notes: [IMPROVEMENTS.md](../../IMPROVEMENTS.md).

## Problem
Queries use `select("*, artists(*), albums(*)")`: PostgREST returns the related objects in the **`artists`** and **`albums`** properties (the table name), while the UI and the `TrackWithRelations` type read **`artist`** and **`album`**. Result: artist and album are never shown.
The same happens with `room_members.select("*, profiles(*)")`, mapped by hand in [room/[id].tsx](../../app/room/[id].tsx), and with `play_history`/`favorites`, which return `tracks` without artist or album.

Affected places: [index.tsx](../../app/(tabs)/index.tsx), [search.tsx](../../app/(tabs)/search.tsx), [library.tsx](../../app/(tabs)/library.tsx), [player.tsx](../../app/player.tsx), [room/[id].tsx](../../app/room/[id].tsx).

## Goal / completion criteria
- [x] Artist name and album title visible in Home, Search, Library, Player, Room and queue.
- [x] A single definition of a track's "select", reused everywhere.
- [x] No `as unknown as` casts: types are derived from the query.

## Roadmap
1. [x] In `lib/api/tracks.ts` define a constant:
   ```ts
   export const TRACK_SELECT = "*, artist:artists(*), album:albums(*)" as const;
   ```
   The `alias:table(*)` syntax renames the relation in the result.
2. [x] Replace every `select("*, artists(*), albums(*)")` with `select(TRACK_SELECT)`.
3. [x] For `play_history` and `favorites`: `select("played_at, track:tracks(" + TRACK_SELECT + ")")` so recent/favorite tracks also have artist and album. Map `row.track`.
4. [x] In [library.tsx](../../app/(tabs)/library.tsx) (Albums view) use `select("*, artist:artists(*)")` and read `item.artist?.name` for consistency.
5. [x] In `lib/api/rooms.ts`: `select("*, profile:profiles(*)")` for members and remove the manual mapping in [room/[id].tsx:83-95](../../app/room/[id].tsx#L83-L95).
6. [x] *(Done by inference: `TrackWithRelations`, `AlbumWithArtist` and `RoomMemberWithProfile` are `QueryData<...>` of the queries in `lib/api`, re-exported from `lib/types.ts`.)* Update `TrackWithRelations` in [lib/types.ts](../../lib/types.ts) to derive it from the generated type (plan 04), or let supabase-js infer the type from the `select` string (with `createClient<Database>` inference works with `as const` strings).
7. [x] Remove the `as TrackWithRelations[]` and `as unknown as` casts.
8. [x] *(The function is `extractTracks` in `lib/api/library.ts`.)* Add a unit test for the mapping functions (`mapHistoryRows`), with fake data.

## Verification
- With the seed from plan 04: on every screen the subtitle shows "Artist · Album" and not "Unknown Artist".
- `npx tsc --noEmit` green without casts.

## Risks and notes
- If there are multiple foreign keys between two tables pointing to the same table, PostgREST requires you to specify which one to use (`artist:artists!tracks_artist_id_fkey(*)`). It doesn't happen with the current schema, but keep it in mind.
