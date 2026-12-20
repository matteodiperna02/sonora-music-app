# 0001 — Music source for the prototype

- **Date**: 2026-12-20
- **Status**: accepted for the prototype; integrations still open
- **Plan**: [10 — Music source](../plan_files/10-music-source-decision.md)

## Context
Rooms play songs, so the app needs a source of music. Options considered: the app's own catalog (files in Supabase Storage), Spotify, YouTube. Comparison and sources are in plan 10.

## Decision
The prototype uses the **app's own catalog** ("local songs"): tracks in the database and audio files in Supabase Storage — today the synthesized demo songs from plan 04.

## Open point
Integrations with **YouTube and/or Spotify** will be evaluated later (to be decided). To keep that possible, the code accesses songs through a source abstraction (plan 10, phase 2) and queue items reference a song by source + id.

## Consequences
- Plans 11–15 build playback and synchronization on audio files we control.
- No well-known songs in the prototype (licensing).
- Before adding YouTube or Spotify, re-check their current terms (background playback, developer quotas, policies on synchronized listening).
