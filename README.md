# Sonora

> Real-Time Shared Presence Audio Streaming Platform

<div align="left">
  <img src="https://img.shields.io/badge/React_Native_0.88-20232A?style=for-the-badge&logo=react&logoColor=61DAFB" alt="React Native" />
  <img src="https://img.shields.io/badge/Expo_SDK_58-000020?style=for-the-badge&logo=expo&logoColor=white" alt="Expo SDK" />
  <img src="https://img.shields.io/badge/TypeScript_5+-3178C6?style=for-the-badge&logo=typescript&logoColor=white" alt="TypeScript" />
  <img src="https://img.shields.io/badge/Supabase-3ECF8E?style=for-the-badge&logo=supabase&logoColor=white" alt="Supabase" />
  <img src="https://img.shields.io/badge/PostgreSQL-4169E1?style=for-the-badge&logo=postgresql&logoColor=white" alt="PostgreSQL" />
  <img src="https://img.shields.io/badge/TanStack_Query_v5-FF4154?style=for-the-badge&logo=reactquery&logoColor=white" alt="React Query" />
  <img src="https://img.shields.io/badge/Zustand-443E38?style=for-the-badge&logo=react&logoColor=white" alt="Zustand" />
  <img src="https://img.shields.io/badge/Zod_Validation-3E67B1?style=for-the-badge&logo=zod&logoColor=white" alt="Zod" />
  <img src="https://img.shields.io/badge/iOS-000000?style=for-the-badge&logo=apple&logoColor=white" alt="iOS" />
  <img src="https://img.shields.io/badge/Android-3DDC84?style=for-the-badge&logo=android&logoColor=white" alt="Android" />
</div>

---

## Project Status

> **This repository is a fork of [venkateshyadagiri468/sonora-music-app](https://github.com/venkateshyadagiri468/sonora-music-app) under active development.**
> The original code is a UI prototype: several capabilities described below are **planned, not yet implemented** and are marked with *(planned)*.
>
> **Direction of this fork**: Sonora is becoming a **rooms-first** app — people who are not together listen to the same music in rooms protected by a code and an optional password; participants request songs, the owner chooses songs and approves or rejects requests, and everyone hears the same song at the same point. Some sections below still describe the original Spotify-like idea (catalog, playlists, offline); see the [product vision](docs/plan_files/00-INDEX.md#product-vision).

- How the app works today and what is missing → [PROJECT_GUIDE.md](PROJECT_GUIDE.md)
- Implementation roadmap → [docs/plan_files/00-INDEX.md](docs/plan_files/00-INDEX.md)
- What has been implemented so far → [IMPROVEMENTS.md](IMPROVEMENTS.md)

---

## Interface Overview

<p align="center">
  <img src="assets/screenshots/login-screen.png" width="360" alt="Sonora Login Screen" /><br/>
  <em>Figure 1: Sonora Onboarding & Unified Authentication Gateway</em>
</p>



---

## Executive Summary & Product Vision

Mainstream consumer streaming services isolate listeners inside individual playback sandboxes. When users wish to share listening experiences in real time, they typically depend on fragmented voice calls or external screen-mirroring software, both of which suffer from high latency, severe audio downsampling, and desynchronized track progression.

**Sonora** re-architects mobile music playback around **shared presence**. Designed as a high-fidelity streaming ecosystem, Sonora couples a local zero-latency audio engine with real-time websocket synchronization to enable users to experience audio simultaneously, regardless of physical separation.

### Core Objectives

- **Distributed Synchronized Playback**: Maintain tight temporal alignment between listeners across heterogeneous networks.
- **Native-Grade Audio Execution**: Run audio processing through low-overhead native platform primitives with complete background execution.
- **Resilient Data Topology**: Leverage PostgreSQL Row-Level Security (RLS) and real-time pub/sub channels for scalable state propagation.
- **Refined Interaction Design**: Implement a coherent dark-luxe design system engineered around low cognitive load during active listening sessions.

---

## Architectural Breakdown & System Design

```mermaid
graph TD
    subgraph Client Application [React Native / Expo Runtime]
        Router[Expo Router File-System Routing]
        UI[View Layer: Screens & Modals]
        ZStore[Zustand Playback State Machine]
        RQCache[TanStack React Query Cache]
        AudioCore[expo-audio Native Controller]
    end

    subgraph Backend Infrastructure [Supabase Ecosystem]
        AuthEngine[Supabase Identity & JWT Service]
        Postgres[(PostgreSQL 15+ Engine)]
        RealtimeWS[Supabase Realtime Pub/Sub Engine]
        StorageCDN[Media Storage & Delivery Bucket]
    end

    UI --> ZStore
    UI --> RQCache
    ZStore --> AudioCore
    AudioCore -->|Playback Status & Position| ZStore

    RQCache -->|Relational Queries| Postgres
    RQCache --> AuthEngine
    RealtimeWS -->|Broadcast & Presence Channels| ZStore
    RealtimeWS -->|Room Sync Stream| UI
    Postgres -->|WAL Triggers| RealtimeWS
    StorageCDN -->|Lossless / High-Bitrate Stream| AudioCore
```

---

## Technical Specifications & Stack Justification

| Domain | Technology | Justification & Architectural Role |
|---|---|---|
| **Core Framework** | React Native `0.88.2` / React `19.3.0` | Enables high-throughput, cross-platform UI rendering with direct native bridge access. |
| **Tooling & Platform** | Expo SDK `58` (`expo` `58.1.x`) | Continuous Native Generation (CNG) pipeline eliminating fragile manual Xcode/Gradle configuration. |
| **Navigation** | Expo Router `58.1` | File-system-based routing with full type safety (`typedRoutes`), deep linking, and nested stack/tab navigators. |
| **Audio Processing** | `expo-audio` `58.0.12` | Modern unified playback engine replacing legacy audio modules. Native audio session lifecycle, remote controls, and background service execution. |
| **Persistence & Auth** | Supabase `@supabase/supabase-js` `2.118` | Managed PostgreSQL database, row-level access control, and identity management. The session is persisted in AsyncStorage on iOS/Android (localStorage on web). |
| **Server State** | TanStack Query `v5.105.0` | Cache invalidation, window-focus refetching, query deduplication, and optimistic database updates. |
| **Client State** | Zustand `v5.0.16` | *(planned — plan 11)* Lightweight state machine managing the active track queue, volume attenuation, repeat modes, and room listeners without re-render thrashing. |
| **Input Validation** | Zod `v4.6.7` & React Hook Form | *(planned — plan 07)* Runtime schema validation and boundary guarantees for user authentication and profile mutations. |

---

## Engineering Use Cases & Implementation Architecture

### 1. Collaborative Listening Rooms (Distributed Real-Time Sync) *(planned — plans 08–15)*

> Today the room screen only reads the room once; realtime sync, drift compensation and presence are not implemented yet. Plan 13 also adds server clock-offset estimation, which the formula below assumes.

- **Mechanics**: Each room has an owner who drives playback; participants request songs and the owner approves them (plans 08, 12). Playback events (play, pause, seek, track transition) trigger atomic database updates containing a monotonic `sequence_number` and anchor timestamp `updated_at`.
- **Drift Compensation**: Subscribed clients calculate delta drift upon receiving updates via WebSocket:
  ```text
  Δt = t_local - t_updated_at
  Target Position = position_ms + Δt
  ```
- If the difference between the local player head and the adjusted target exceeds 250 ms, the client initiates a micro-seek to synchronize playback without audible stuttering.
- **Presence Tracking**: Member ingress and egress are tracked using Supabase presence heartbeats, keeping the active participant list synchronized.

### 2. Native Background Playback & Interruption Management *(planned — plan 14)*

- **Operating System Integration**:
  - iOS: the `expo-audio` config plugin adds the `audio` background mode.
  - Android: the `expo-audio` config plugin adds `MODIFY_AUDIO_SETTINGS` and a media-playback foreground service. The microphone permission is explicitly removed (the app only plays audio).
- **Focus Transitions**: Transient audio interruptions (e.g., GPS turn-by-turn prompts) duck volume proportionally, while permanent interruptions (e.g., incoming cellular phone calls) pause playback and record the exact playback cursor for resumption upon call completion.

### 3. Multi-Modal Identity Infrastructure

- **Authentication Matrix**:
  - Google Identity Federation
  - Native SMS Phone OTP verification
  - LinkedIn OAuth integration
  - Traditional Email & Password with cryptographic credential validation
- **Persistence Layer**: the session is stored with AsyncStorage (native) or localStorage (web) and restored at startup behind the splash screen; tokens are refreshed automatically while the app is in the foreground. Routes are protected with Expo Router's `Stack.Protected`: signing out or losing the session returns to Welcome from any screen.

### 4. Cache Tiering & Offline Robustness *(out of scope for now — archived plan 20)*

- Server-state queries (tracks, playlists, artist relations) are indexed and stored via TanStack Query.
- Network disconnections default to cached metadata alongside offline fallback modes, ensuring playback navigation remains responsive under adverse conditions.

---

## Relational Data Architecture

```plaintext
profiles (id, display_name, avatar_url, created_at)
   │
   ├──< playlists (id, owner_id, title, is_public, created_at)
   │       └──< playlist_tracks (playlist_id, track_id, position)
   │
   ├──< favorites (user_id, track_id, created_at)
   ├──< play_history (id, user_id, track_id, played_at, position_ms)
   │
   └──< rooms (id, leader_id, name, is_public, invite_code, track_id, status,
   │           position_ms, sequence_number, created_at, updated_at)
           └──< room_members (room_id, user_id, joined_at, last_seen_at)

artists (id, name, created_at)
   │
   └──< albums (id, title, artist_id, artwork_path, created_at)
           └──< tracks (id, title, artist_id, album_id, duration_ms, genre, language,
                        artwork_path, audio_path, rights_note, created_at)
```

### Table Definitions

The schema, Row Level Security policies, Storage buckets and sample data live in [`supabase/`](supabase/) as versioned migrations; the policies are covered by pgTAP tests (`supabase/tests/database/`). TypeScript types are generated from the database into `lib/database.types.ts`.

| Table | Identifier | Foreign Relationships | Security & Access Pattern |
|---|---|---|---|
| `profiles` | UUID (PK) | References `auth.users` (created by a trigger on sign-up) | Read: Signed-in users; Write: Profile Owner |
| `artists` | UUID (PK) | Independent entity | Read: Public; Write: System / Admin |
| `albums` | UUID (PK) | `artist_id -> artists.id` | Read: Public; Write: System / Admin |
| `tracks` | UUID (PK) | `artist_id -> artists.id`, `album_id -> albums.id` | Read: Public; Write: System / Admin |
| `playlists` | UUID (PK) | `owner_id -> profiles.id` | Read: Public if `is_public` else Owner; Write: Owner |
| `playlist_tracks`| Composite | `playlist_id -> playlists.id`, `track_id -> tracks.id` | Governed by parent playlist RLS policy |
| `favorites` | Composite | `user_id -> profiles.id`, `track_id -> tracks.id` | Read & Write restricted to authenticated user |
| `play_history` | UUID (PK) | `user_id -> profiles.id`, `track_id -> tracks.id` | Read & Write restricted to authenticated user |
| `rooms` | UUID (PK) | `leader_id -> profiles.id`, `track_id -> tracks.id` | Read: public rooms, or rooms you lead / joined; Write: Session Leader |
| `room_members` | Composite | `room_id -> rooms.id`, `user_id -> profiles.id` | Read: members of rooms you can see; Join: self (public rooms); Leave: self or Room Leader |

**Storage buckets**: `audio` and `artwork` (public read, written only with the service role), `avatars` (public read; each user writes only inside their own `<user_id>/` folder). Database columns store the path inside the bucket (e.g. `tracks/neon-rain.wav`); the app turns it into a URL with `lib/storage.ts`.

---

## Repository Structure

```plaintext
SONORA/
├── app/                         # Routes only (Expo Router): screens and _layout files
│   ├── (auth)/                  # Authentication routing group
│   │   ├── email-signup.tsx     # Email credentials registration
│   │   ├── linkedin-signup.tsx  # OAuth identification
│   │   ├── login.tsx            # Standard authentication form
│   │   ├── phone-signup.tsx     # SMS verification workflow
│   │   └── welcome.tsx          # Onboarding gateway
│   ├── (tabs)/                  # Primary bottom tab navigator
│   │   ├── _layout.tsx          # Tab bar
│   │   ├── index.tsx            # Home feed
│   │   ├── search.tsx           # Search
│   │   ├── library.tsx          # Playlists, favorites, and collections
│   │   └── settings.tsx         # Settings and profile
│   ├── room/
│   │   └── [id].tsx             # Listening room screen
│   ├── _layout.tsx              # Root Stack navigation tree and providers
│   ├── index.tsx                # Initial route resolver
│   └── player.tsx               # Playback console and queue
├── components/                  # Reusable UI (TrackRow, TrackArtwork, SectionHeader, EmptyState, ErrorBanner)
├── hooks/                       # TanStack Query hooks (useTracks, useLibrary, useRoom)
├── providers/
│   ├── AuthProvider.tsx         # Auth session lifecycle provider (useAuth)
│   └── ThemeProvider.tsx        # Design tokens and theme (useTheme)
├── lib/
│   ├── api/                     # Data-access functions, one file per domain
│   ├── __mocks__/supabase.ts    # Typed Supabase client mock for tests
│   ├── queryClient.ts           # TanStack Query configuration
│   ├── queryKeys.ts             # Centralized query keys
│   ├── supabase.ts              # Client instance and fallback initialization
│   ├── database.types.ts        # Types generated from the database (npm run db:types)
│   ├── storage.ts               # Storage path -> public URL
│   ├── types.ts                 # Domain types derived from the database types
│   └── utils.ts                 # Time formatting and numerical utilities
├── supabase/
│   ├── config.jsonc             # Local Supabase stack configuration
│   ├── migrations/              # Schema, RLS and Storage (SQL, versioned)
│   ├── seed.sql                 # Sample catalog (fictional artists, albums, tracks)
│   └── tests/database/          # pgTAP tests for the RLS policies
├── scripts/seed-storage.mjs     # Generates and uploads the demo audio and artwork
├── assets/                      # Icons, splash, welcome background, screenshots
├── docs/plan_files/             # Implementation plans (roadmap)
├── .github/workflows/ci.yml     # CI: typecheck, lint, tests, database migrations and RLS tests
├── app.json                     # Native application manifests and plugins
├── eslint.config.js             # ESLint (eslint-config-expo)
├── package.json                 # Dependency definitions and scripts
├── tsconfig.json                # TypeScript configuration (@/ import alias)
├── PROJECT_GUIDE.md             # How the app works (analysis of the original code)
└── IMPROVEMENTS.md              # Fork changelog and plan status
```

Tests live next to the code they cover, in `__tests__/` folders.

---

## Local Development & Setup

### Environment Requirements
- **Node.js**: `^22.13`, `^24.3` (recommended, LTS) or `>=26` — required by Expo SDK 58
- **Package Manager**: `npm` (the repository ships a `package-lock.json`)
- **Docker Desktop** (running): the Supabase backend runs locally in Docker
- **Native SDKs**:
  - Android Studio with SDK Platform 34+
  - Xcode 16+ (macOS only, required for iOS simulator)

### Setup Instructions

```bash
# 1. Clone repository
git clone https://github.com/matteodiperna02/sonora-music-app.git
cd sonora-music-app

# 2. Install dependencies
npm install

# 3. Start the local Supabase stack (Postgres, Auth, Storage, Realtime) in Docker.
#    The first run downloads the images; migrations and seed are applied automatically.
npm run db:start

# 4. Generate and upload the demo audio and artwork to the local Storage
npm run db:seed-storage

# 5. Configure the environment variables
cp .env.example .env.local
```

Set the publishable key printed by `npm run db:start` (also shown by `npx supabase status`) in `.env.local`:

```ini
EXPO_PUBLIC_SUPABASE_URL=http://127.0.0.1:54321
EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_...
```

`127.0.0.1` works for the web build and the iOS simulator. On a physical phone use your computer's LAN IP (e.g. `http://192.168.1.20:54321`); on the Android emulator use `http://10.0.2.2:54321`. Never put the secret / `service_role` key in an `EXPO_PUBLIC_*` variable.

The database currently runs **only locally**. Moving it to a Supabase cloud project is planned in [plan 18](docs/plan_files/18-supabase-cloud-deployment.md).

### Database Commands

```bash
npm run db:start          # start the local Supabase stack (Studio: http://127.0.0.1:54323)
npm run db:stop           # stop it (data is kept)
npm run db:reset          # recreate the database from migrations + seed, then upload demo media
npm run db:seed-storage   # (re)upload the demo audio and artwork
npm run db:types          # regenerate lib/database.types.ts after a schema change
npm run db:test           # run the RLS policy tests (pgTAP)
npm run db:lint           # check the SQL for errors
```

Every schema change is a new migration (`npx supabase migration new <name>`), followed by `npm run db:types`. Never change the schema only from Studio.

### Execution Commands

```bash
# Start local Metro bundler
npx expo start

# Launch on iOS Simulator
npx expo start --ios

# Launch on Android Emulator
npx expo start --android

# Static type checking, lint and unit tests (same checks as CI)
npm run typecheck
npm run lint
npm test
```

---

## Continuous Native Generation (CNG) & Release Engineering

The project follows Expo CNG principles: the native directories are generated dynamically from configuration plugins in `app.json`.

```bash
# Generate native source projects locally for inspection
npx expo prebuild

# Submit development build through Expo Application Services (EAS)
npx eas-cli@latest build --profile development --platform all

# Compile release builds
npx eas-cli@latest build --profile production --platform all
```

---

## License

This software is distributed under the MIT License. Refer to the [LICENSE](LICENSE) file for complete terms.
