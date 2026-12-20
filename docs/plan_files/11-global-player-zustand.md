# 11 — Global player with Zustand, mini-player and full controls

> Adapted to the rooms-first roadmap (was plan 09). The global player is the audio engine that room playback (plan 13) drives; solo listening stays as a secondary use (e.g. the owner previewing a song). Favorites, playlists and artist/album links belong to archived plans: leave them out of the player UI.

**Size**: L · **Prerequisites**: 03, 05 · **Reference**: PROJECT_GUIDE.md §1, §6 (Player), §9 item 8

## Problem
The player lives inside the [app/player.tsx](../../app/player.tsx) screen (`useState` + `useAudioPlayer`):
- closing the screen unmounts the component and **the music stops**;
- there is no mini-player in the tabs;
- at the end of a track it doesn't move to the next one;
- shuffle only changes the icon; scrubbing the progress bar, volume, heart, share, "…" menu do nothing;
- it doesn't start automatically; it isn't presented as a modal;
- screens only pass `trackId`, so the queue always contains a single track;
- Zustand, described in the README as the "playback state machine", is not used.

## Goal / completion criteria
- [ ] A single audio player instance for the whole app, controlled by a Zustand store.
- [ ] Playback continues while navigating between screens.
- [ ] Mini-player above the tab bar; tap → full-screen player presented as a modal.
- [ ] Real queue (e.g. tapping a track in a list, the queue is the whole list), next/previous, end of track → next, repeat off/all/one, real shuffle.
- [ ] Draggable progress bar, volume, favorites (linked to archived plan 14 (library)).
- [ ] The store already supports the `source: "room"` mode used by plan 13.

## Proposed architecture

```
stores/playerStore.ts        state + actions (Zustand)
lib/audio/engine.ts          single AudioPlayer instance created with createAudioPlayer()
providers/AudioProvider.tsx  connects the native player state to the store (status listener)
components/MiniPlayer.tsx    compact bar above the tabs
app/player.tsx               full-screen UI, reads from and controls the store
```

Key choice: do **not** use `useAudioPlayer` inside a screen (it is released on unmount). Use `createAudioPlayer()` at module/provider level, which is not released automatically and must be freed manually (check in the SDK 58 docs whether the method is `release()` or `remove()`).

## Roadmap

### Phase 1 — Store
1. [ ] Create `stores/playerStore.ts` with state based on `PlaybackState` from [lib/types.ts](../../lib/types.ts):
   `currentTrack, queue, originalQueue, queueIndex, positionMs, durationMs, isPlaying, isBuffering, repeat, shuffle, volume, source, roomId, error`.
2. [ ] Actions: `playQueue(tracks, startIndex)`, `playTrack(track)`, `togglePlay()`, `pause()`, `resume()`, `next()`, `previous()`, `seekTo(ms)`, `setVolume(v)`, `toggleShuffle()`, `cycleRepeat()`, `addToQueue(track)`, `playNext(track)`, `removeFromQueue(index)`, `reorderQueue(from, to)`, `jumpTo(index)`, `reset()`.
3. [ ] Store actions call the audio engine (`engine.replace`, `engine.play`, …); the "source of truth" for position/playback comes from the native player listener (Phase 2), it is not invented by the store.
4. [ ] To avoid unnecessary re-renders, components use selectors (`usePlayerStore(s => s.isPlaying)`); the position (updated frequently) should be read only by the components that display it.

### Phase 2 — Audio engine
5. [ ] `lib/audio/engine.ts`: `createAudioPlayer(null, { updateInterval: 250 })`. Consider `downloadFirst: false` so streaming starts right away (today `true` → waits for the full download).
6. [ ] `providers/AudioProvider.tsx` mounted in [app/_layout.tsx](../../app/_layout.tsx): subscribes to `player.addListener("playbackStatusUpdate", status => ...)` and updates the store with `playing`, `currentTime`, `duration`, `isBuffering`, `error`.
7. [ ] On `status.didJustFinish`: if `repeat === "one"` → `seekTo(0)` + `play()`; otherwise `next()`; at the end of the queue with `repeat === "off"` → stop and position to 0.
8. [ ] Convert `audio_path` → URL via `lib/storage.ts` (plan 04).
9. [ ] Error handling: track can't load → message in the store, automatic skip to the next one after a short notice.

### Phase 3 — Queue logic
10. [ ] `previous()`: if position > 3 s → go back to the start; otherwise previous track (or start if it's the first one).
11. [ ] Shuffle: on activation save `originalQueue`, shuffle (Fisher-Yates) all tracks **except the current one**, which goes to position 0; on deactivation restore the original order while keeping the current track.
12. [ ] Unit tests of the queue logic as pure functions (`lib/audio/queue.ts`): next/previous/shuffle/repeat in all edge cases (empty queue, single track, last track).

### Phase 4 — Integration in the screens
13. [ ] Home, Search, Library: tapping a track calls `playQueue(visibleList, index)` and then opens the player (or only the mini-player, UX choice).
14. [ ] Remove the `trackId/queue/index` params of `/player`: the player reads everything from the store. Optionally keep `/player?trackId=` for deep links (`sonora://player?trackId=...`), which loads the track and calls `playTrack`.
15. [ ] In [app/_layout.tsx](../../app/_layout.tsx): `<Stack.Screen name="player" options={{ presentation: "modal" }} />` (or `"formSheet"`; close with a swipe down).

### Phase 5 — Mini-player
16. [ ] `components/MiniPlayer.tsx`: artwork, title, artist, play/pause, next, thin progress bar; hidden if `currentTrack === null`.
17. [ ] Mount it in the tabs layout ([app/(tabs)/_layout.tsx](../../app/(tabs)/_layout.tsx)) above the tab bar (custom `tabBar` prop or an absolutely positioned component using the tab bar height).
18. [ ] Add bottom padding to the tab lists so the last item isn't covered.

### Phase 6 — Full-screen player
19. [ ] Draggable progress bar: use `Gesture.Pan()` from `react-native-gesture-handler` (already installed; requires `GestureHandlerRootView` in the root layout), measuring the real width with `onLayout` (today it's fixed at 300 px). While dragging show the "ghost" position, on release `seekTo`.
20. [ ] Consider `@react-native-community/slider` (`npx expo install`) as a simpler alternative.
21. [ ] Volume: slider bound to `player.volume` (0–1). Note: on iOS many users expect the system volume; consider showing only the hardware buttons.
22. [ ] Heart → `toggleFavorite(trackId)` (archived plan 14 (library)) with optimistic update.
23. [ ] Share → React Native's `Share.share({ message, url: "sonora://player?trackId=..." })`.
24. [ ] "…" menu → action sheet: "Add to playlist" (archived plan 14 (library)), "Go to artist"/"Go to album" (archived plan 15 (artist/album pages)), "Add to queue", "Play next", "Listen in a room" (plan 09).
25. [ ] Queue: drag & drop reordering (e.g. `react-native-reanimated` + gestures, or a draggable list library compatible with SDK 58) and swipe to remove.

### Phase 7 — Polish
26. [ ] Buffering indicator (spinner on the play button).
27. [ ] Haptic feedback on controls (`expo-haptics`).
28. [ ] Accessibility: `accessibilityLabel` on all buttons ("Play", "Pause", "Next track"…), `accessibilityRole="adjustable"` on the progress bar.
29. [ ] Remember the last track and position when the app is closed (store persistence with Zustand's `persist` middleware + AsyncStorage, saving only queue, index, position; do **not** resume playback automatically).

## Verification
- Start a track, switch between all tabs: the music continues and the mini-player is visible.
- Let a track finish: the next one starts. Test repeat and shuffle.
- Drag the bar: the position changes correctly on screens of different widths.
- Queue logic unit tests green.

## Risks and notes
- Two player instances active at the same time (old `useAudioPlayer` + new engine) cause double audio: completely remove `useAudioPlayer` from [player.tsx](../../app/player.tsx).
- Background and lock screen behavior is in plan 14.
