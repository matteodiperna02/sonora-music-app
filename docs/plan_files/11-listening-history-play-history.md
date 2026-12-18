# 11 — Recording listening history (`play_history`)

**Size**: S · **Prerequisites**: 04, 09 · **Reference**: PROJECT_GUIDE.md §6 (Home), §9 item 10

## Problem
Home reads `play_history` for the "Recently played" section, but no code ever writes to that table: the section is always empty. In addition, the `position_ms` column would allow resuming a track where it was left off, but it isn't used.

## Goal / completion criteria
- [ ] Every "meaningful" listen creates a row in `play_history`.
- [ ] "Recently played" on Home updates without restarting the app.
- [ ] No bursts of duplicates (e.g. when skipping quickly between tracks).
- [ ] Writes that fail while offline are retried.

## Business rules to decide (proposal)
- A listen counts when the track has been played for **at least 30 seconds**, or for **at least half** of its duration if shorter.
- One listen = one row. Listening to the same track again later creates a new row.
- `position_ms` = last position reached, updated when the track changes or is paused.
- Listens in a room (plan 18) also count for members: decide whether to tag the row with `room_id` (additional column).

## Roadmap

### Phase 1 — Database
1. [ ] (If needed) migration to add `room_id uuid null references rooms(id)` and an index `(user_id, played_at desc)` (plan 04).
2. [ ] RLS policy: `insert` and `update` only with `user_id = auth.uid()` (already planned in plan 04).

### Phase 2 — Tracking logic
3. [ ] Create `lib/audio/historyTracker.ts`: it subscribes to the player store (`usePlayerStore.subscribe`) and keeps a counter of the **time actually listened** to the current track (sum of the intervals in which `isPlaying` is true; seeks don't count as listening).
4. [ ] When the threshold is crossed: `insert` into `play_history` (`user_id`, `track_id`, `played_at = now()`, `position_ms`) and store the returned `id`.
5. [ ] On track change / pause / close: `update` the row with the latest `position_ms` (throttled, at most one write every N seconds).
6. [ ] If the write fails (offline): put the event in a persisted local queue (AsyncStorage) and retry when the connection comes back (integrates with plan 20).

### Phase 3 — UI update
7. [ ] After a successful insert: `queryClient.invalidateQueries({ queryKey: queryKeys.recentTracks })`.
8. [ ] On Home, deduplicate the "Recently played" list by `track_id` (show each track only once, the most recent), either in the query or on the client.

### Phase 4 — Resume (optional)
9. [ ] For long tracks (e.g. > 10 minutes, podcasts/mixes): offer "Resume from 12:34" using the last `position_ms`.

### Phase 5 — Privacy
10. [ ] Add a "Clear history" option in Settings (plan 16) (`delete from play_history where user_id = auth.uid()`) and, optionally, a "Private session" that suspends tracking.

## Verification
- Listen to a track for 35 s → it appears in "Recently played".
- Skip 5 tracks after 2 s each → no rows created.
- Airplane mode while listening → the row is written when back online.
- Unit tests of the tracker with fake timers (`jest.useFakeTimers`).

## Risks and notes
- Don't write to the DB on every position update (every 250 ms): only on meaningful events.
