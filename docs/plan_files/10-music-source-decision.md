# 10 — Music source: decision and abstraction

**Size**: S (decision) + M (integration, depends on the choice) · **Prerequisites**: none (decide before plan 11) · **Status**: decided for the prototype (2026-12-20): **own catalog**. YouTube / Spotify integrations remain an open point — [decision record](../decisions/0001-music-source.md)

## Problem
Rooms play songs, so the app needs a **source of music**. Today songs are files in the project's own Supabase Storage (the demo catalog synthesized in plan 04). Real, well-known songs are protected by copyright: which source the app uses decides what is legally possible, how synchronization works and what users need.

## Options

| | A. Own catalog (current) | B. Spotify | C. YouTube |
|---|---|---|---|
| **What it is** | Audio files stored in our Supabase Storage: royalty-free / Creative Commons music, or files uploaded by room owners | Search the Spotify catalog; each listener plays on their own Spotify account; the app only coordinates | Search YouTube; each listener plays the video in an embedded YouTube player |
| **Well-known songs** | No (unless licensed) | Yes | Yes |
| **What users need** | Nothing | A Spotify account (Premium for full playback control) | Nothing |
| **Sync control** | Full: we control the audio engine (plan 13 as designed) | Limited: through Spotify's SDK/APIs, per user | Limited: through the YouTube player API |
| **Main constraints** | Licensing of the catalog; uploads by owners raise copyright and moderation issues; storage costs | In development mode Spotify allows only a few allowlisted users (reported as 5); extended access is reported to be reserved to registered organizations with ≥250k monthly active users. Its developer policy also forbids replicating core Spotify experiences, and Spotify already has a group listening feature ("Jam") | The YouTube API policies forbid background playback (playing with the app minimized or closed) and require the standard YouTube player to stay visible and unmodified |
| **Fit for a public app** | Yes, with a properly licensed catalog | Unlikely without a partnership | Possible only as a foreground, video-first experience |

Sources (checked 2026-12-20; re-verify before deciding, policies change): [Spotify quota modes](https://beta.developer.spotify.com/documentation/web-api/guides/development-extended-quota-modes), [Spotify compliance tips](https://developer.spotify.com/compliance-tips), [Spotify dev-mode changes](https://www.itechguides.com/spotify-changes-developer-mode-api-to-require-premium-accounts-and-limit-test-users/), [YouTube developer policies guide](https://developers.google.com/youtube/terms/developer-policies-guide), [YouTube required minimum functionality](https://developers.google.com/youtube/terms/required-minimum-functionality).

**Recommendation**: keep **A (own catalog)** for the prototype — it already works end to end and lets plans 11–15 build real synchronized playback — and design the code so another source can be added later (Phase 2). Revisit B/C only with a clear legal path.

## Roadmap

### Phase 1 — Decision
1. [x] *(2026-12-20: own catalog for the prototype; YouTube/Spotify to be evaluated later)* Discuss the options with the project owner; for A decide where the catalog comes from (royalty-free libraries with a licence that allows streaming in an app, owner uploads, or both).
2. [ ] Re-check the current Spotify and YouTube terms if B or C are still on the table.
3. [x] Record the decision in `docs/decisions/0001-music-source.md` (context, options, decision, consequences).

### Phase 2 — Source abstraction (whatever the choice)
4. [ ] A `MusicSource` interface in `lib/music/`: `search(query)`, `getTrack(id)`, `getPlayableUrl(track)` (or a player adapter for B/C).
5. [ ] Queue items reference songs by `source` + `source_track_id` (migration on `room_queue`), so the queue does not depend on the `tracks` table only.
6. [ ] Implement the `catalog` source (current Supabase tables + Storage) behind the interface.

### Phase 3 — Integration (only if the decision requires it)
7. [ ] Catalog with real licensed content: import pipeline (metadata + files + `rights_note`), or owner uploads (Storage bucket, size/type limits, moderation and takedown process).
8. [ ] Other sources (**open point**: YouTube and/or Spotify, to be decided): separate plan once chosen; re-check their terms first.

## Verification
- Decision document merged and linked from the index.
- Existing features keep working through the `catalog` source (tests green).

## Risks and notes
- Letting owners upload files means hosting content they may not own: needs terms of service, a takedown process and probably moderation.
- This is not legal advice: for a public launch, check licensing with someone qualified.
