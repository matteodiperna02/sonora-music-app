# 20 — Offline cache, offline mode and data saver

**Size**: L · **Prerequisites**: 09, 16 (and 11 for the write queue) · **Reference**: PROJECT_GUIDE.md §1, §6 (Settings)

## Problem
- The README promises "cache tiering & offline robustness": in reality there is only TanStack Query's **in-memory** cache ([queryClient.ts](../../app/providers/queryClient.ts)), lost on every restart.
- No network status detection: without a connection the screens stay empty with no explanation.
- The "Offline mode" and "Data saver" switches in Settings are fake.
- Tracks can't be downloaded for offline listening.

## Goal / completion criteria
- [ ] At startup without network the app shows the last data seen (catalog, library, history).
- [ ] "You're offline" banner when there's no connection; queries resume on their own when it returns.
- [ ] Download of tracks/playlists/albums for offline listening, with storage management.
- [ ] "Offline mode": the app shows and plays only downloaded content, without using the network.
- [ ] "Data saver": reduced audio quality, no downloads on mobile network, lighter artwork.
- [ ] Writes made offline (favorites, history) are synced later.

## Roadmap

### Phase 1 — Network status
1. [ ] `npx expo install @react-native-community/netinfo`.
2. [ ] Connect NetInfo to TanStack Query's `onlineManager` (`onlineManager.setEventListener(...)`), so queries are paused offline and resumed automatically.
3. [ ] Connect `focusManager` to `AppState` (today `refetchOnWindowFocus: false`; on mobile "focus" corresponds to returning to the foreground: decide whether to enable it).
4. [ ] `hooks/useNetworkStatus.ts` + an `OfflineBanner` component in the root layout.

### Phase 2 — Persistent metadata cache
5. [ ] `npx expo install @tanstack/react-query-persist-client @tanstack/query-async-storage-persister` (check versions compatible with the installed TanStack Query v5).
6. [ ] Replace `QueryClientProvider` with `PersistQueryClientProvider` and an AsyncStorage persister; `gcTime` of at least 24 h for queries to be persisted (persistence doesn't save queries already removed from the cache).
7. [ ] Persist only useful queries (catalog, library, profile) with `dehydrateOptions.shouldDehydrateQuery`; exclude search and rooms.
8. [ ] Set a `buster` (e.g. the app version) to invalidate the cache after updates with schema changes.
9. [ ] Clear the persisted cache on logout (plan 06).

### Phase 3 — Offline writes
10. [ ] Mutations with `networkMode: "offlineFirst"` or a local queue: mutations paused offline are replayed when back online (TanStack Query supports resuming persisted mutations if defaults are registered with `queryClient.setMutationDefaults`).
11. [ ] Apply it to favorites, playlists and history (plan 11). Handle simple conflicts with "last write wins".

### Phase 4 — Track downloads
12. [ ] Migration: local (on-device) downloads table. Use `expo-sqlite` or a simple JSON index in AsyncStorage: `{ trackId, localUri, sizeBytes, downloadedAt, quality }`.
13. [ ] `npx expo install expo-file-system`: download files into an app folder (documents, not cache, so the system doesn't delete them). Check the download-with-progress API in the SDK 58 docs (the `expo-file-system` API has changed in recent versions).
14. [ ] Also download the artwork and save the track metadata (to display it offline).
15. [ ] Download queue with progress, pause/cancel, resume after restart; download of an entire playlist/album.
16. [ ] The audio engine (plan 09) picks `localUri` if the track is downloaded, otherwise the remote URL.
17. [ ] If the audio is in a private bucket with signed URLs (plan 04), the download must use a signed URL generated on the spot.
18. [ ] Rights considerations: only download tracks whose license allows it (`rights_note`).

### Phase 5 — Offline mode
19. [ ] "Offline mode" switch bound to `settingsStore.offlineMode` (plan 16).
20. [ ] When it's active (or when there's no network): Home shows "Your downloads"; Search only searches downloaded tracks; rooms are disabled with a message.
21. [ ] Force `onlineManager.setOnline(false)` when offline mode is active, so no requests are made.

### Phase 6 — Data saver and quality
22. [ ] Catalog with multiple variants per track (e.g. 96 / 160 / 320 kbps): `audio_path_low`, `audio_path_high` columns or a `track_files (track_id, quality, path, bitrate)` table. Requires generating the variants on upload (transcoding script with ffmpeg or an external service).
23. [ ] Variant selection: data saver → low; mobile network → "Mobile network quality" setting; Wi-Fi → "Wi-Fi quality" setting (use the network type provided by NetInfo).
24. [ ] Data saver: no downloads on mobile network, reduced-resolution artwork (Supabase Storage supports image transformations on some plans; alternatively upload dedicated thumbnails).

### Phase 7 — Storage management
25. [ ] "Storage" screen (Settings → Storage): space used by downloads and cache, "Delete all downloads", deletion per playlist/album.
26. [ ] Configurable maximum limit; warning when device storage is low (`expo-file-system` exposes free space: check the API in SDK 58).

## Verification
- Use the app online, then airplane mode + restart: Home and Library show data, offline banner visible.
- Download a playlist, airplane mode: you can listen to all of it, even after restart.
- Add a favorite offline → when back online it's saved on the server.
- Data saver active on mobile network: the low-quality variant is played (verifiable from the requested URL or the bitrate).

## Risks and notes
- Persisted queries must be compatible with the code: after changes to the data shape, update the `buster`.
- Downloads and quality variants multiply bucket storage and bandwidth costs: evaluate the limits of the chosen Supabase plan.
