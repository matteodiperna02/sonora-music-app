# 10 — Background audio, lock screen controls and interruption handling

**Size**: M · **Prerequisites**: 09 · **Reference**: PROJECT_GUIDE.md §1, §8 · **Docs**: `https://docs.expo.dev/versions/v58.0.0/sdk/audio/`

## Problem
- `setAudioModeAsync` is never called: by default `shouldPlayInBackground` is `false`, so audio stops when the app goes to the background (and on iOS it doesn't play with the silent switch on, depending on the configuration).
- No lock screen / Android notification controls.
- [app.json](../../app.json) contains `UIBackgroundModes: ["audio", "background"]` (the second one is invalid) and does not configure the `expo-audio` plugin.
- The README promises interruption handling (calls, navigation apps) that doesn't exist.

## Goal / completion criteria
- [ ] Music keeps playing with the app in the background and the screen locked, on iOS and Android, for more than 3 minutes.
- [ ] Lock screen / control center / notification controls: title, artist, artwork, play/pause, next/previous.
- [ ] Incoming call → pause; behavior at the end of the call defined and tested.
- [ ] Headphones/Bluetooth disconnected → pause, and the store reflects the real state.

## Facts verified from the SDK 58 documentation
- Plugin config: `["expo-audio", { "enableBackgroundPlayback": true }]`. On iOS it adds `audio` to `UIBackgroundModes`; on Android it adds the `FOREGROUND_SERVICE` and `FOREGROUND_SERVICE_MEDIA_PLAYBACK` permissions and the `AudioControlsService` service with `foregroundServiceType="mediaPlayback"`.
- `setAudioModeAsync({ playsInSilentMode: true, shouldPlayInBackground: true, interruptionMode: "doNotMix" })`.
- `interruptionMode`: `"mixWithOthers"` (default), `"duckOthers"`, `"doNotMix"`, `"doNotMixPersistent"`. `interruptionModeAndroid` is deprecated.
- Lock screen: `player.setActiveForLockScreen(active, metadata?, options?)`, `player.updateLockScreenMetadata(metadata)`, `player.clearLockScreenControls()`. Metadata: `title`, `artist`, `albumTitle`, `artworkUrl`. Options: `showNextTrack`, `showPreviousTrack`, `showSeekForward`, `showSeekBackward`, `isLiveStream`.
- Lock screen controls require `interruptionMode` `doNotMix` or `doNotMixPersistent`. Only one player at a time can own them.
- **Android**: without active lock screen controls, background audio stops after about 3 minutes (system limit). To show the controls in the notification shade the notification permission is needed (`requestNotificationPermissionsAsync`, Android only).
- The docs state that audio stops automatically when headphones/Bluetooth are disconnected; they don't describe in detail the behavior during calls → must be verified on a device.

## Roadmap

### Phase 1 — Native configuration
1. [ ] In [app.json](../../app.json) replace `"expo-audio"` in the plugins with `["expo-audio", { "enableBackgroundPlayback": true, "recordAudioAndroid": false }]` (double-check option names in the v58 docs).
2. [ ] Remove the manual `ios.infoPlist.UIBackgroundModes` (the plugin handles it) and the `RECORD_AUDIO` permission (plan 02).
3. [ ] Check with `npx expo prebuild --clean` (temporary folder) that the manifest and Info.plist contain what's expected.
4. [ ] Create a **development build** (`npx eas-cli@latest build --profile development` or `npx expo run:ios|android`): background audio can't be reliably tested on Expo Go.

### Phase 2 — Audio mode
5. [ ] At startup (in `AudioProvider`, plan 09): `await setAudioModeAsync({ playsInSilentMode: true, shouldPlayInBackground: true, interruptionMode: "doNotMix" })`.
6. [ ] Consider `keepAudioSessionActive` in the player options so audio focus isn't lost between tracks.

### Phase 3 — Lock screen and notification
7. [ ] On Android, at the first play: request the notification permission (explain why with a short message before the system prompt).
8. [ ] When a track starts: `engine.setActiveForLockScreen(true, { title, artist, albumTitle, artworkUrl }, { showNextTrack: true, showPreviousTrack: true })`.
9. [ ] On every track change: `updateLockScreenMetadata(...)`.
10. [ ] On `reset()`/logout: `clearLockScreenControls()`.
11. [ ] Check that the lock screen "next/previous" commands reach the store (check in the docs how they are notified: player event or automatic behavior) and that the play/pause state stays consistent.
12. [ ] In room mode as a **member** (plan 18): hide next/previous (`showNextTrack: false`), because only the leader is in control.

### Phase 4 — Interruptions
13. [ ] Define the desired behavior:
    - call/alarm/other music app → pause;
    - end of interruption → do **not** resume automatically (standard music app behavior), or resume only if the interruption was short (to be decided);
    - navigation/voice notifications → with `doNotMix` audio is interrupted; if you prefer volume ducking, weigh the trade-off with lock screen controls (which require `doNotMix`).
14. [ ] Make sure the store is always derived from `playbackStatusUpdate`: if the system pauses, the button shows "play" without extra logic.
15. [ ] In room mode (plan 18): after an interruption, on resume the client must **resync** with the room's current position, not resume from where it stopped.
16. [ ] Manual tests documented in a checklist: incoming call, alarm, Siri/Assistant, navigation app, video in another app, headphones unplugged, Bluetooth disconnected, iOS silent mode.

### Phase 5 — README cleanup
17. [ ] Rewrite the "Native Background Playback & Interruption Management" section of the README based on the behavior actually implemented.

## Verification
- Physical iOS and Android: start a track, lock the screen for 10 minutes → the queue keeps going.
- Lock screen shows correct metadata and artwork; the controls work.
- Interruption checklist completed.

## Risks and notes
- Google Play requires declaring the use of the `mediaPlayback` foreground service in the console: be ready to fill out the form.
- iOS may terminate the app in the background if it isn't actually playing audio: don't keep the session active when the music has been paused for a long time.
