# 09 — Rooms: create, join, share and manage

**Size**: M · **Prerequisites**: 07, 08 · **Replaces**: [archived plan 17](archive/17-rooms-creation-and-access.md)

## Problem
The room screen ([app/room/[id].tsx](../../app/room/[id].tsx)) exists, but nothing leads to it: rooms cannot be created, joined, shared or managed from the app. Its layout is the original prototype's (leader controls, static list of listeners, hard-coded dark colors).

## Goal / completion criteria
- [ ] Create a room (name, optional password) and land in it.
- [ ] Join a room with **code + password** (or code only, if the room has no password).
- [ ] Share the room: code and a link that opens the app on the join screen with the code pre-filled.
- [ ] "My rooms": rooms I own and rooms I joined, with a way back into each.
- [ ] Owner management: rename, set/remove password, regenerate code, remove a participant, close the room.
- [ ] Leave a room (participants).
- [ ] Room screen with two clear views: **owner** and **participant**.

## Files involved
New: `app/room/new.tsx`, `app/room/join.tsx`, `app/room/[id]/settings.tsx` (or a bottom sheet), `components/room/*`, `hooks/useRooms.ts`, `lib/validation/room.ts`. Modified: `app/room/[id].tsx`, `lib/api/rooms.ts`, `lib/queryKeys.ts`, `app/_layout.tsx` (routes), Home (entry points, refined in plan 16).

## Roadmap

### Phase 1 — Data layer
1. [ ] `lib/api/rooms.ts`: `createRoom`, `joinRoom(code, password?)`, `leaveRoom`, `listMyRooms`, `getRoom`, `getRoomMembers`, `updateRoom`, `setRoomPassword`, `regenerateJoinCode`, `removeMember`, `closeRoom` — thin wrappers over the RPCs of plan 08, throwing typed errors.
2. [ ] `hooks/useRooms.ts`: queries + mutations; every mutation invalidates the affected keys (`room`, `room-members`, `my-rooms`). This also fixes the original bug where the UI did not change after "Join".

### Phase 2 — Create
3. [ ] `app/room/new.tsx`: name (default "<display name>'s room"), optional password (+ confirmation), Zod schema in `lib/validation/room.ts` aligned with the DB constraints; React Hook Form (introduced in plan 07).
4. [ ] On success: `router.replace("/room/<id>")` and show the share sheet once ("Invite people").

### Phase 3 — Join
5. [ ] `app/room/join.tsx`: code field (auto-uppercase, 6 characters) and password field shown when needed. The server answers with one generic error for "wrong code or password"; show the rate-limit message when attempts are exhausted.
6. [ ] Deep link `sonora://join/<CODE>` (and the web URL `/join/<CODE>`): opens the join screen with the code pre-filled. If the user is signed out, the protected routes show Welcome; after sign-in the user must land back on the join screen (store the pending code).

### Phase 4 — Share
7. [ ] "Invite" button: `Share.share` with the code, the link and a note that the password is shared separately (the password is never included in the link).
8. [ ] Copy-code button (`expo-clipboard`).

### Phase 5 — Room screen structure
9. [ ] Split [room/[id].tsx](../../app/room/[id].tsx) into components: `RoomHeader` (name, code, member count, menu), `NowPlaying`, `QueuePreview` (filled by plan 12), `MemberList`.
10. [ ] Owner view: playback controls (wired in plan 13), "Add songs" and "Requests (N)" entry points (plan 12), management menu.
11. [ ] Participant view: "Request a song" entry point (plan 12), no playback controls, "Leave room".
12. [ ] Theme: use `useTheme()` everywhere (removes the `palette.dark` constant and its `TODO`).
13. [ ] Closed room, removed member, or room not found → clear message and back to Home.

### Phase 6 — Owner management
14. [ ] Room settings: rename, set/remove password, regenerate code (with a warning that the old code stops working), close room (confirmation via `lib/confirm.ts`).
15. [ ] Remove a participant from the member list (owner only).

### Phase 7 — Tests
16. [ ] Unit tests for the API wrappers (mocked Supabase) and the Zod schemas.
17. [ ] Component tests for the owner vs participant views.
18. [ ] End-to-end in the browser (as in plan 06) with two users: A creates a room with a password, B joins with the code and the password, B sees A as owner, A removes B, B is sent back to Home.

## Verification
- Two browsers (or browser + simulator): create → share code → join → leave / remove → close, with the UI updating after every action.
- A third user with the wrong password cannot join and cannot read the room through the API.

## Risks and notes
- Leaving the room screen must **not** leave the room: membership ends only with an explicit "Leave". Playback continuing in the background comes with plans 11 and 14.
- Do not put the password in links, notifications or logs.
