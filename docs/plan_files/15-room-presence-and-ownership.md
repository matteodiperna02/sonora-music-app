# 15 — Rooms: member presence and ownership handover

> Adapted to the rooms-first roadmap (was plan 19): "owner" is now the room **owner** (`owner_id`, plan 08).

**Size**: M · **Prerequisites**: 13 · **Reference**: PROJECT_GUIDE.md §1, §6 (Room)

## Problem
- The listener list is read once from `room_members` and doesn't update.
- Whoever closes the app without pressing "Leave" stays among the members forever; `last_seen_at` is never written.
- There is no heartbeat or presence (the README promises them).
- If the owner leaves, the room is left without control.

## Goal / completion criteria
- [ ] "Online now" list updated in real time (joins/leaves visible within a few seconds).
- [ ] Distinction between **members** (persistent, in `room_members`) and **present** users (connected now, via Presence).
- [ ] Owner departure handled: automatic or manual ownership handover.
- [ ] Abandoned rooms closed automatically.

## Solution design
- **Supabase Presence** on the same `room:<id>` channel as plan 13:
  ```ts
  const channel = supabase.channel(`room:${roomId}`, { config: { presence: { key: userId } } });
  channel.on("presence", { event: "sync" }, () => setOnline(channel.presenceState()));
  channel.on("presence", { event: "join" }, ({ key, newPresences }) => ...);
  channel.on("presence", { event: "leave" }, ({ key, leftPresences }) => ...);
  channel.subscribe(async status => {
    if (status === "SUBSCRIBED") await channel.track({ user_id, display_name, avatar_url, joined_at, role });
  });
  // leaving: await channel.untrack();
  ```
- Presence is meant for state that changes rarely (who is there): don't use it for the playback position (that's in plan 13).
- The documentation notes that `sync` can generate spurious join/leave events: the UI must rely on the full `presenceState()`, not on counting events.
- `room_members.last_seen_at` is updated by the client at long intervals (e.g. every 60 s) only as support for server-side cleanup; the "real-time" source is Presence.

## Roadmap

### Phase 1 — Presence
1. [ ] Extend `hooks/useRoomSync.ts` (plan 13) or create `hooks/useRoomPresence.ts` sharing the same channel.
2. [ ] `track()` on subscription with the profile's public data; `untrack()` on "Leave room" and logout.
3. [ ] Expose `onlineMembers` (deduplicated by `user_id`: the same user may be connected from two devices).
4. [ ] Return from background: check that presence is restored after the channel reconnects (repeat `track()` if needed).

### Phase 2 — UI
5. [ ] Listener list: first the present ones (green dot), then the disconnected members (grey) with "seen X minutes ago".
6. [ ] "N listening" counter based on present users.
7. [ ] Discreet toasts "Marco joined" / "Marco left" (grouped if there are many events).
8. [ ] Owner badge (already exists) and "You" badge.
9. [ ] The "All listeners" modal and the inline list currently duplicate the same code: extract a `components/RoomMemberRow.tsx` component.

### Phase 3 — Heartbeat and cleanup
10. [ ] Every 60 s (only with the app active or playing): `update room_members set last_seen_at = now()` for one's own row.
11. [ ] Server-side job (`pg_cron` or scheduled Edge Function): remove from `room_members` anyone whose `last_seen_at` is older than 10 minutes; close rooms with no members (using `close_room` from plan 08).

### Phase 4 — Ownership
12. [ ] RPC `transfer_ownership(room_id, new_owner_id)`: current owner only; the new owner must be a member. Increments `sequence_number` so all clients update their permissions.
13. [ ] UI: in a member's menu, "Make owner" (visible only to the owner).
14. [ ] Owner pressing "Leave room": offer to choose a successor or close the room.
15. [ ] Owner who disappears (app closed, network): after a grace period (e.g. 2 minutes without presence) the server pauses the room and assigns ownership to the longest-present member (RPC `claim_ownership` callable by clients if the owner has been absent longer than the grace period, with the check done on the server via `last_seen_at`).
16. [ ] Update `isOwner` in the UI and in the player store when `owner_id` changes (event from plan 13).

### Phase 5 — Moderation (optional)
17. [ ] The owner can remove a member (RPC `remove_member` from plan 08) and, optionally, ban them (`room_bans` table).

### Phase 6 — Tests
18. [ ] Three clients: joins/leaves in quick succession; force-closing a member's app → disappears from present users within the Presence timeout; force-closing the owner → ownership handover after the grace period.

## Verification
- Two devices in the same room: each sees the other "online" within a few seconds; turning off the network on one, the other sees it leave.
- The owner transfers the role: the controls appear on the new owner and disappear from the old one.

## Risks and notes
- Presence increases the number of messages: with very large rooms keep the data in `track()` to the bare minimum.
- Automatic ownership handover must happen on the server (RPC with checks), never by a single client's decision without verification.
