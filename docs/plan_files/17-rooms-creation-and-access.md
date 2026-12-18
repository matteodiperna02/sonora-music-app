# 17 — Rooms: creation, listing, access and invites

**Size**: M · **Prerequisites**: 04, 09 · **Reference**: PROJECT_GUIDE.md §6 (Room)

## Problem
The [app/room/[id].tsx](../../app/room/[id].tsx) screen exists, but:
- there is no way to **create** a room;
- no screen lists rooms; no link leads to `/room/:id`;
- there are no invites (link or code);
- "Join" performs an `upsert` without updating the UI (cache invalidation is missing);
- the leader can't choose the track: the "Next" button is empty, there is no room queue;
- the room has no name, visibility or lifecycle (closing).

This plan makes rooms **reachable and manageable**. Synchronized playback is in plan 18, presence in plan 19.

## Goal / completion criteria
- [ ] Create a room from the player ("Listen together") or from Home.
- [ ] List of active rooms (public + own) on Home and/or in a dedicated tab.
- [ ] Invite via link `sonora://room/<id>` or a 6-character code.
- [ ] Join/leave with immediately updated UI.
- [ ] The leader manages a room queue.
- [ ] The leader can close the room.

## Data model (extends plan 04)
```
rooms:        + name text, + is_public bool, + invite_code text unique,
              + created_at, + closed_at timestamptz null
room_queue:   room_id, position, track_id, added_by, added_at   (new)
```
`status` stays `playing | paused | idle`; a closed room has `closed_at` set.

## Roadmap

### Phase 1 — Database
1. [ ] Migration with the fields above and the `room_queue` table with RLS: read for members; write for the leader (in the future also for members, if you want a collaborative queue).
2. [ ] RPC `create_room(name, is_public, track_id)`: creates the room with `leader_id = auth.uid()`, generates a unique `invite_code`, inserts the creator into `room_members`, returns the row. All in one transaction.
3. [ ] RPC `join_room_by_code(code)`: finds the open room and inserts the member; explicit error if the code doesn't exist or the room is closed.
4. [ ] RPC `close_room(room_id)`: leader only; sets `closed_at`, `status = 'idle'`.
5. [ ] Policies: a private room is readable only by its members; joining with a code goes through the RPC (which may be `security definer` with explicit checks, since the user isn't a member yet).
6. [ ] Limit: a user can be the leader of at most N open rooms (e.g. 1), to prevent abuse.

### Phase 2 — Data layer
7. [ ] `lib/api/rooms.ts`: `createRoom`, `getRoom`, `listActiveRooms`, `joinRoom`, `joinByCode`, `leaveRoom`, `closeRoom`, `getRoomQueue`, `addToRoomQueue`, `removeFromRoomQueue`.
8. [ ] Mutations that invalidate `["room", id]`, `["room-members", id]`, `["rooms", "active"]`. This also fixes the bug where today, after "Join" or "Play/Pause", the UI doesn't change.

### Phase 3 — Creation
9. [ ] "Listen together" entry in the player's "…" menu (plan 09) and "Create room" button on Home (plan 12).
10. [ ] Modal `app/room/new.tsx`: name (default "<name>'s room"), public/private, initial track (the one currently playing). Validation with Zod (plan 08).
11. [ ] After creation → `router.replace("/room/<id>")`.

### Phase 4 — Discovery and access
12. [ ] `app/rooms/index.tsx` (or a section on Home): active public rooms with name, leader, current track, number of listeners; "My rooms".
13. [ ] "Join with code" field → `join_room_by_code`.
14. [ ] Deep link: `sonora://room/<id>` opens the screen; if the user isn't logged in, save the destination and redirect there after login (plan 06).
15. [ ] "Invite" button in the room → `Share.share` with link and code.

### Phase 5 — Room screen (structure)
16. [ ] Redo the layout of [room/[id].tsx](../../app/room/[id].tsx) with `useTheme()` instead of the color constants (plan 03).
17. [ ] Sections: current track (large), controls (leader) or a "Synced with <leader>" status (members), room queue, listeners.
18. [ ] Leader: "Add track" (search in a bottom sheet), queue removal/reordering, "Next" that moves to the next track in `room_queue`, "Close room".
19. [ ] Leaving the screen does **not** leave the room: an indicator in the mini-player ("In room: <name>") lets you go back. "Leave room" is an explicit action.
20. [ ] Closed or non-existent room → clear message and return to Home.

### Phase 6 — Automatic cleanup
21. [ ] Periodic job (`pg_cron` on Supabase or a scheduled Edge Function) that closes rooms with no active members for more than X minutes (relies on presence from plan 19).

## Verification
- User A creates a room from the player; shares the code; user B joins with the code and sees A among the listeners after a refresh (real time comes with plan 18/19).
- Private room: a third user doesn't see it in the list and can't read it via the API.
- RLS and RPC tests with two/three users.

## Risks and notes
- Short `invite_code`s are guessable: use 6-8 unambiguous alphanumeric characters (no 0/O, 1/l) and limit attempts (rate limit in the RPC).
