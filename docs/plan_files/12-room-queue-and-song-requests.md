# 12 — Room queue and song requests

**Size**: L · **Prerequisites**: 08, 09, 10 (source abstraction), 11 · **Absorbs**: [archived plan 13 (search)](archive/13-search.md)

## Problem
This is the core interaction of the product and nothing of it exists in the UI: participants cannot request songs, the owner cannot see or decide requests, and there is no shared, live queue.

## Goal / completion criteria
- [ ] Participants search songs and **request** them; they see the status of their requests (pending, approved, rejected).
- [ ] The owner sees incoming requests and **approves or rejects** them; can **add** songs directly, **reorder** and **remove** queue items.
- [ ] Everyone in the room sees the **same queue, live**: changes appear within about a second without refreshing.
- [ ] Clear feedback: toast when a request is approved/rejected (for the requester) or when a new request arrives (for the owner).

## Files involved
New: `components/room/QueueList.tsx`, `components/room/RequestInbox.tsx`, `components/room/SongSearchSheet.tsx`, `hooks/useRoomQueue.ts`, `hooks/useDebouncedValue.ts`, `lib/api/queue.ts`. Modified: `app/room/[id].tsx`, `lib/api/tracks.ts` (search), `lib/queryKeys.ts`.

## Roadmap

### Phase 1 — Data layer
1. [ ] `lib/api/queue.ts`: `getQueue(roomId)` (approved, ordered, plus the playing item), `getRequests(roomId)` (pending), `requestTrack`, `addTrack`, `decideRequest`, `moveQueueItem`, `removeQueueItem` — wrappers over the RPCs of plan 08.
2. [ ] `hooks/useRoomQueue.ts`: queries + mutations with **optimistic updates** (the owner's approve/reorder feels instant; rolled back on error).

### Phase 2 — Live updates
3. [ ] Subscribe to `room_queue` changes for the room (`postgres_changes`, filter `room_id=eq.<id>`) and update the query cache; share the room channel with plans 13 and 15 (one channel per room, mounted in a room provider, not in the screen).
4. [ ] On (re)connection, refetch the queue after subscribing so no change is missed.

### Phase 3 — Song search (from archived plan 13)
5. [ ] `SongSearchSheet`: bottom sheet with a search field, 300 ms debounce (`useDebouncedValue`), results with artwork/artist/album, "Request" (participant) or "Add" (owner) button per result; disabled when the song is already pending/queued.
6. [ ] Search through the music source of plan 10 (catalog: trigram-indexed `ilike` from plan 04; escape `%`/`_` in the query).

### Phase 4 — Participant UI
7. [ ] "Request a song" button → search sheet.
8. [ ] "My requests" section: status chips (pending / approved / rejected), withdraw a pending request.
9. [ ] Limits from the server (max pending requests) shown as a friendly message.

### Phase 5 — Owner UI
10. [ ] "Requests (N)" badge and inbox: requester name, song, time; approve / reject with one tap; "approve all".
11. [ ] Queue list: drag to reorder (e.g. `react-native-reorderable-list` or a simple up/down control first — evaluate an Expo-compatible library), swipe/menu to remove; "Add songs" opens the search sheet.
12. [ ] Toast on new requests (in-app only; push notifications are out of scope for now).

### Phase 6 — Tests
13. [ ] Unit tests: API wrappers, optimistic update + rollback, debounce hook, query escaping.
14. [ ] End-to-end in the browser with two users: B requests, A sees it within ~1 s, approves, B sees "approved" and the song in the queue; A reorders, B sees the new order.

## Verification
- Two clients in the same room: every queue change is visible on the other within about a second.
- A participant cannot approve, reorder or add directly (UI hides the controls; the server rejects the RPCs anyway).

## Risks and notes
- Realtime events arrive only for rows the user can `select` (plan 08 RLS): if events do not arrive, check the policy and the publication first.
- Keep the queue small in the UI (e.g. next 50 items) to avoid heavy lists in long sessions.
