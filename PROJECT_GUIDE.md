# Sonora — Guide to how the project works

> Document written after a full analysis of the README, `AGENTS.md`, the configuration and **every source file** in the repo (commit `33641f6`).
> Goal: understand what the app actually does, how it is organized and what's missing, starting from scratch.
>
> **Note (2026-12-20)**: this guide describes the **original** project. The fork has since changed direction (rooms-first: protected rooms, song requests, owner approval) and fixed several of the problems listed here. Current direction and plan numbers: [docs/plan_files/00-INDEX.md](docs/plan_files/00-INDEX.md); what has changed: [IMPROVEMENTS.md](IMPROVEMENTS.md). Plan numbers mentioned in this guide follow the old numbering.

---

## 0. TL;DR — read this first

- **What it is**: a mobile (iOS/Android, also web) music streaming app written in **React Native + Expo**, with a **Supabase** backend (PostgreSQL database + authentication). The core idea is **shared listening**: "rooms" in which several people listen to the same track in sync.
- **Actual state**: it's a **prototype / UI skeleton**. The screens exist and are visually polished, but many features described in the README **are not implemented**: no realtime sync, no Zustand, no Zod, no persistent session, no database schema included.
- **To make it work** you need your own Supabase project, with tables that **you have to create yourself** (the repo contains no SQL migrations). Without credentials the app starts in "demo mode" and only shows the welcome/login screens, with no data.
- The repo belongs to another author (Venkatesh Yadagiri): the bundle ID, the name in the Home greeting and the URLs in the README refer to him.

---

## 1. README vs actual code

The README is written in the tone of an "architecture document" and describes the app as if it were complete. Here is a point-by-point comparison with what's actually in the code.

| What the README promises | What's in the code | Status |
|---|---|---|
| Listening rooms synchronized via WebSocket (Supabase Realtime) | The room screen reads the data **only once** with a query; no `channel()` / realtime subscription | ❌ Not implemented |
| Drift compensation (`Δt`, micro-seek beyond 250 ms) | No trace of this logic. The room **doesn't even play audio** | ❌ Not implemented |
| Member presence with heartbeat | Only `upsert`/`delete` on the `room_members` table, no heartbeat; `last_seen_at` never updated | ❌ Not implemented |
| Zustand as the playback "state machine" | `zustand` is in `package.json` but **never imported**. The player state is local to the screen (`useState`) | ❌ Not used |
| Zod + React Hook Form for validation | Both installed, **never imported**. Validation is done by hand with `if`s | ❌ Not used |
| Session saved in AsyncStorage, silent JWT refresh | In [lib/supabase.ts](lib/supabase.ts) `storage: undefined` → the session lives **only in memory** and is lost when the app closes | ❌ Different |
| Google, phone (SMS OTP), LinkedIn, email/password login | The Supabase calls exist, but OAuth (Google/LinkedIn) has no `redirectTo` nor handling of the return into the app: on a phone it **doesn't complete the login**. The LinkedIn screen isn't reachable from any button | ⚠️ Partial |
| "Debounced multi-index" search | `ILIKE` query on track title and artist name, **without debounce** | ⚠️ Simplified |
| Home with rooms, recent listens, playlists | Home with recommended tracks/new releases/recent. **No rooms** shown; there's no way to create or open a room | ⚠️ Partial |
| `play_history` recorded | The table is **read** by Home, but no code ever writes to it | ⚠️ Read only |
| Player as a modal | `player` is a normal Stack screen (no `presentation: "modal"`) | ⚠️ Different |
| Interruption handling (calls, navigation), background audio | No audio session configuration (`setAudioModeAsync` never called); only `UIBackgroundModes` in `app.json` | ❌ Not implemented |
| Offline cache / fallback | Only TanStack Query's in-memory cache; the "Offline mode"/"Data saver" switches in Settings are fake | ❌ Not implemented |
| Relational schema + RLS | Only the **TypeScript interfaces** in [lib/types.ts](lib/types.ts) exist. No SQL file, no RLS policy | ❌ To be created |

**Conclusion**: treat the README as a **specification of what the app should become**, not as a description of what it does today.

---

## 2. Tech stack (explained simply)

| Technology | What it's used for here |
|---|---|
| **React Native** `0.88` | Framework for writing native iOS/Android apps in JavaScript/TypeScript using React components (`View`, `Text`, `FlatList`…). |
| **Expo** SDK `58` | A set of tools around React Native: dev server, ready-made native modules (audio, fonts, gradients…), cloud builds (EAS). You don't have to touch Xcode/Android Studio by hand. |
| **Expo Router** | File-based navigation: **every file inside `app/` becomes a screen**, the URL matches the file path. |
| **expo-audio** | Native audio playback (`useAudioPlayer`, `useAudioPlayerStatus`). Used only in the Player screen. |
| **Supabase** | "Ready-made" backend: PostgreSQL database queryable directly from the client, authentication, file storage, realtime. Only **database** and **auth** are used here. |
| **TanStack Query** (React Query) | Manages database requests: cache, loading state, retries. Every screen uses `useQuery`. |
| **TypeScript** | Typing. The domain entities are in [lib/types.ts](lib/types.ts). |
| Zustand, Zod, React Hook Form, AsyncStorage, expo-image-picker, react-native-vector-icons, @react-navigation/stack | **Installed but not used**. |

### What "Continuous Native Generation" (CNG) is
The native `ios/` and `android/` folders are **not in the repo** (they're in `.gitignore`). Expo generates them from [app.json](app.json) when needed (`npx expo prebuild` or an EAS build). Golden rule, restated in [AGENTS.md](AGENTS.md): don't edit them by hand, change `app.json`.

---

## 3. Repository map

```
sonora-music-app/
├── app/                          ← EVERYTHING here is an Expo Router "route" (screen)
│   ├── _layout.tsx               ← Root layout: global providers + navigation Stack
│   ├── index.tsx                 ← First screen: decides whether to go to login or home
│   ├── player.tsx                ← Music player (actually plays audio)
│   ├── room/[id].tsx             ← Shared listening room (dynamic id parameter)
│   ├── (auth)/                   ← Authentication screen group (the parentheses don't appear in the URL)
│   │   ├── welcome.tsx           ← Onboarding with background image, Google, phone
│   │   ├── login.tsx             ← Email/password + Google login
│   │   ├── email-signup.tsx      ← Email signup
│   │   ├── phone-signup.tsx      ← SMS code login (2 steps)
│   │   └── linkedin-signup.tsx   ← LinkedIn login (not reachable from the UI)
│   ├── (tabs)/                   ← Group with a 4-tab bottom bar
│   │   ├── _layout.tsx           ← Defines the tab bar (Home, Search, Library, Settings)
│   │   ├── index.tsx             ← Home
│   │   ├── search.tsx            ← Search
│   │   ├── library.tsx           ← Personal library
│   │   └── settings.tsx          ← Settings + logout
│   └── providers/                ← ⚠️ NOT screens, but they live in app/ (see §9)
│       ├── SupabaseProvider.tsx  ← Authentication context (session, profile, login functions)
│       ├── ThemeProvider.tsx     ← Color palette (dark theme only)
│       └── queryClient.ts        ← TanStack Query configuration
├── lib/
│   ├── supabase.ts               ← Creates the Supabase client reading the environment variables
│   ├── types.ts                  ← TS interfaces for all tables
│   └── utils.ts                  ← formatDuration (ms → "m:ss"), clamp, cn
├── assets/                       ← Icons, welcome background, Google logo, screenshots
├── scripts/patch-expo.js         ← Patch run after `npm install` (see §8)
├── app.json                      ← Expo configuration (name, bundle ID, permissions, plugins)
├── package.json                  ← Dependencies; "main": "expo-router/entry"
├── tsconfig.json                 ← Strict TS + @/* alias
├── .env.example                  ← Template for Supabase credentials
├── App.js, index.js, global.css  ← Leftovers from the initial template, NOT used (see §8)
├── AGENTS.md                     ← Instructions for AI agents (Claude etc.) working on the project
└── .claude/settings.json         ← Enables the Expo plugin for Claude Code
```

---

## 4. How the app starts (startup flow)

1. `package.json` → `"main": "expo-router/entry"`: Expo Router takes control and reads the `app/` folder.
2. [app/_layout.tsx](app/_layout.tsx) is mounted, wrapping everything in three nested providers:
   ```
   ThemeProvider            → colors available everywhere with useTheme()
     QueryClientProvider    → query cache available everywhere with useQuery()
       SupabaseProvider     → user session available everywhere with useAuth()
         Stack              → stack navigation: index, (auth), (tabs), player, room/[id]
   ```
3. While importing [lib/supabase.ts](lib/supabase.ts) the client is created:
   - it reads `EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_ANON_KEY` (from the `.env` file, or from `expo.extra` in `app.json`, which however isn't defined);
   - if they're missing, it prints a warning and uses **fake** URL/key (`placeholder-sonora.supabase.co`): the app doesn't crash but every request fails → "demo mode".
4. [app/index.tsx](app/index.tsx) is the first screen: it reads `session` and `loading` from `useAuth()`:
   - `loading` → empty screen;
   - session present → redirect to `/(tabs)` (Home);
   - no session → redirect to `/(auth)/welcome`.

Since the session isn't saved to disk (§1), **on every app restart the user ends up back on the welcome screen**.

---

## 5. Authentication

All the logic is in [app/providers/SupabaseProvider.tsx](app/providers/SupabaseProvider.tsx), exposed through the `useAuth()` hook.

### What the context contains
| Field | Meaning |
|---|---|
| `session` | Current Supabase session (contains `user.id`, email, JWT token) or `null` |
| `loading` | `true` until the initial session has been checked |
| `profile` | The user's row in the `profiles` table |
| `emailLogin`, `emailSignup` | Email and password login/signup |
| `phoneOtp`, `verifyOtp` | Sending and verifying the SMS code |
| `googleLogin`, `linkedinLogin`, `microsoftLogin` | OAuth (Microsoft/Azure has no screen) |
| `signOut`, `refreshProfile` | Logout and profile reload |

### Lifecycle
1. At startup: `supabase.auth.getSession()` + subscription to `onAuthStateChange` (every login/logout updates `session`).
2. When `session` changes and is not null → `ensureProfile()`: if there's no row in `profiles` with `id = user.id`, it creates one using the name/avatar from the user metadata or the part of the email before the `@`.
3. `emailSignup` creates the user **and** immediately inserts the profile with the chosen name.

### The screens
- **Welcome** ([welcome.tsx](app/(auth)/welcome.tsx)): photographic background with gradient, tagline *"Music feels closer together."*, "Continue with Google" and "Continue with phone" buttons, "Sign in" link. It's the one in the README screenshot.
- **Login** ([login.tsx](app/(auth)/login.tsx)): email + password, Google, links to signup and to "Forgot password?" (**non-existent screen**).
- **Email signup** ([email-signup.tsx](app/(auth)/email-signup.tsx)): name, email, password, confirmation. Checks: matching passwords, ≥ 8 characters, non-empty name. If Supabase requires email confirmation, the user is still sent to Home without a session.
- **Phone signup** ([phone-signup.tsx](app/(auth)/phone-signup.tsx)): step 1 number → `signInWithOtp`; step 2 6-digit code → `verifyOtp`. Requires an SMS provider (e.g. Twilio) configured in Supabase.
- **LinkedIn** ([linkedin-signup.tsx](app/(auth)/linkedin-signup.tsx)): exists but no screen leads to it.

### Why Google/LinkedIn don't work on a phone
On mobile, `signInWithOAuth` has to open a browser (e.g. `expo-web-browser`), receive the redirect on the `sonora://` scheme (configured in `app.json`) and exchange the code for a session. None of this is implemented, and the client has `detectSessionInUrl: false`.

---

## 6. Navigation and screens

### Route map

```
/                       app/index.tsx              → redirect
/(auth)/welcome         welcome.tsx
/(auth)/login           login.tsx
/(auth)/email-signup    email-signup.tsx
/(auth)/phone-signup    phone-signup.tsx
/(auth)/linkedin-signup linkedin-signup.tsx        (orphaned)
/(tabs)                 Home         ┐
/(tabs)/search          Search       │ bottom bar
/(tabs)/library         Library      │
/(tabs)/settings        Settings     ┘
/player?trackId=…       player.tsx
/room/:id               room/[id].tsx              (no link opens it)
```

Routes **called in the code but non-existent** (they lead to an "Unmatched route" screen): `/(auth)/forgot-password`, `/artist/:id`, `/album/:id`, `/playlist/:id`, `/settings/profile`, `/settings/subscription`.

### Home — [app/(tabs)/index.tsx](app/(tabs)/index.tsx)
Three Supabase queries:
- `recent-tracks`: the user's last 20 `play_history` rows, with the linked track;
- `recommended-tracks`: 20 arbitrary tracks;
- `new-releases`: 20 tracks ordered by `created_at` descending.

Shows: header, **hard-coded** greeting "Good evening / Venkatesh", a fake search bar (not tappable), "Made for you" carousel, "New releases", "Based on your listening", "Recently played" sections. Tapping a track opens `/player?trackId=…`.
Note: the container is a `View` and not a `ScrollView`, so the page doesn't scroll vertically; `onRefresh` is defined but not wired up.

### Search — [app/(tabs)/search.tsx](app/(tabs)/search.tsx)
- From the 2nd letter onward it runs two queries: tracks with `title ILIKE %text%` and artists with `name ILIKE %text%`. Every keystroke generates new requests (no debounce, but React Query's cache avoids duplicates).
- Without text it shows **fake/static** content: genre grid, "Recent searches" (fixed list), "Trending now" (fixed list).
- Tapping a genre or a suggestion writes the text into the field but doesn't show the results until you tap the field.

### Library — [app/(tabs)/library.tsx](app/(tabs)/library.tsx)
Four sub-tabs:
- **Playlists**: playlists with `owner_id = user`;
- **Tracks**: tracks in the user's `favorites`;
- **Albums** / **Artists**: the first 50 albums/artists **from the whole catalog** (not "saved" by the user, despite the labels).

The "+" and "Create playlist" buttons do nothing; opening a playlist/album/artist leads to non-existent routes.

### Settings — [app/(tabs)/settings.tsx](app/(tabs)/settings.tsx)
- Profile card (avatar or initial, name, email).
- List of items: almost all **without an action**. Only these work: external links to `sonora.app/...` (unverified domain), "About" (alert with version) and **Sign out** (with confirmation).
- The "Data saver" and "Offline mode" switches only change local state, which is lost when leaving the screen.

### Player — [app/player.tsx](app/player.tsx)
It's the most "alive" screen: **audio actually plays here**.

Accepted URL params: `trackId`, `queue` (JSON array of ids), `index`, `source` (`solo`/`room`), `roomId`. In practice the rest of the app only passes `trackId`.

How it works:
1. Fetches the track (`tracks` + artist + album) with `useQuery`.
2. `useAudioPlayer(currentTrack.audio_path, { downloadFirst: true, updateInterval: 200 })` creates the native player: **`audio_path` must be a full, reachable URL** (there's no conversion from a Storage path to a public URL). With `downloadFirst` the file is downloaded before it can be played.
3. `useAudioPlayerStatus` provides `playing`, `currentTime`, `duration` (in seconds → converted to ms) updated every 200 ms.
4. Controls:
   - **Play/Pause** → `player.play()` / `player.pause()` (it doesn't start by itself: you need to tap Play);
   - **Next** → next track in the queue, or repeat (`repeat one`), or start over (`repeat all`);
   - **Previous** → if you're past 3 s it goes back to the start, otherwise previous track;
   - **Repeat** cycles `off → all → one`;
   - **Shuffle** only changes the icon, **it doesn't shuffle anything**;
   - **Queue** ("Up Next") opens the list and lets you jump to a track.
5. Animations: the artwork scales up slightly (scale 1.08) during playback; the progress bar follows the position.
6. Not implemented: dragging the bar (the handlers exist but aren't wired to any gesture), volume, heart/favorites, share, "…" menu, automatic move to the next track at the end of a track, writing to `play_history`.
7. The player state is **local to the screen**: closing it (tap on the handle at the top → `router.back()`) stops the audio because the component is unmounted. There's no global mini-player.

### Room — [app/room/[id].tsx](app/room/[id].tsx)
It's the conceptual heart of the project, but today it's just a **display screen**:
- reads the room (`rooms`), the members (`room_members` + `profiles`) and the current track;
- computes whether you're the **leader** (`rooms.leader_id === your id`);
- **Join Room** → `upsert` into `room_members`; **Leave Room** → `delete` + go back;
- the leader sees **Play/Pause**, which updates `rooms.status`, `updated_at` and increments `sequence_number`. The **Next** button does nothing;
- the progress bar shows a static `rooms.position_ms`.

What's missing for real shared listening:
1. no audio is played in the room;
2. no realtime subscription: other members (and even the leader, because of the 5-minute cache) **don't see updates** until they reload;
3. no drift calculation / realignment;
4. no screen to create a room or list rooms; no link leads here. To try it you have to insert a row in `rooms` by hand and navigate to `/room/<uuid>`.

#### How synchronization *should* work (from the README)
The leader writes the state `{status, position_ms, updated_at, sequence_number}` to the DB. Every client that receives the update computes:

```
Δt               = local_time − updated_at          (time elapsed since the event)
target_position  = position_ms + Δt                 (where the track should be now)
if |local_position − target_position| > 250 ms → seekTo(target_position)
```

`sequence_number` is used to discard late/out-of-order updates (only a number higher than the last one seen is applied). Note: the `Δt` calculation assumes the device clocks are aligned, which in reality must be compensated for (e.g. by estimating the offset from the server).

---

## 7. Data: model and backend

### Entities (from [lib/types.ts](lib/types.ts))

```
profiles (id = auth.users.id, display_name, avatar_url, created_at)
 ├─< playlists (owner_id) ─< playlist_tracks (playlist_id, track_id, position)
 ├─< favorites (user_id, track_id)
 ├─< play_history (user_id, track_id, played_at, position_ms)
 └─< rooms (leader_id, track_id, status, position_ms, sequence_number, updated_at)
       └─< room_members (room_id, user_id, joined_at, last_seen_at)

artists ─< albums (artist_id, artwork_path) ─< tracks (artist_id, album_id, duration_ms,
                                                        audio_path, artwork_path, genre,
                                                        language, rights_note, created_at)
```

Note: `tracks` in the code has more columns than listed in the README (`genre`, `language`, `artwork_path`, `rights_note`, `created_at`).

### The database is NOT included
The repo contains no migrations (`supabase/`, `.sql` files), no sample data, no RLS policies. You have to create them in your own Supabase project. Below is a **minimal schema I reconstructed** from `lib/types.ts` and the queries in the code (it doesn't come from the author: it's a starting point to review):

```sql
create table artists (id uuid primary key default gen_random_uuid(), name text not null);
create table albums  (id uuid primary key default gen_random_uuid(), title text not null,
                      artist_id uuid references artists(id), artwork_path text);
create table tracks  (id uuid primary key default gen_random_uuid(), title text not null,
                      artist_id uuid references artists(id), album_id uuid references albums(id),
                      duration_ms int not null default 0, genre text, language text,
                      artwork_path text, audio_path text not null, rights_note text,
                      created_at timestamptz default now());

create table profiles (id uuid primary key references auth.users(id) on delete cascade,
                       display_name text, avatar_url text, created_at timestamptz default now());
create table playlists (id uuid primary key default gen_random_uuid(),
                        owner_id uuid references profiles(id) on delete cascade,
                        title text not null, is_public boolean default false,
                        created_at timestamptz default now());
create table playlist_tracks (playlist_id uuid references playlists(id) on delete cascade,
                              track_id uuid references tracks(id), position int,
                              primary key (playlist_id, track_id));
create table favorites (user_id uuid references profiles(id) on delete cascade,
                        track_id uuid references tracks(id), created_at timestamptz default now(),
                        primary key (user_id, track_id));
create table play_history (id uuid primary key default gen_random_uuid(),
                           user_id uuid references profiles(id) on delete cascade,
                           track_id uuid references tracks(id),
                           played_at timestamptz default now(), position_ms int default 0);
create table rooms (id uuid primary key default gen_random_uuid(),
                    leader_id uuid references profiles(id), track_id uuid references tracks(id),
                    status text check (status in ('playing','paused','idle')) default 'idle',
                    position_ms int default 0, sequence_number int default 0,
                    updated_at timestamptz default now());
create table room_members (room_id uuid references rooms(id) on delete cascade,
                           user_id uuid references profiles(id) on delete cascade,
                           joined_at timestamptz default now(), last_seen_at timestamptz,
                           primary key (room_id, user_id));
```

Then **RLS** must be enabled with the rules described in the "Table Definitions" table of the README (e.g. `profiles` readable by everyone and editable only by the owner, `favorites` only by the user themselves, `rooms` editable only by the leader…). Without correct policies, with RLS enabled queries return empty lists; without RLS anyone with the anon key can read and write everything.

For audio: `audio_path` and `artwork_path` are used **directly as URLs**, so it's best to store the full public URL of a file on Supabase Storage (public bucket) or other hosting.

### How data is read
Every screen calls `supabase.from("table").select(...)` inside `useQuery`. The global configuration ([queryClient.ts](app/providers/queryClient.ts)):
- `staleTime` 5 min → for 5 minutes cached data is considered fresh and isn't requested again;
- `gcTime` 10 min → after 10 minutes of not being used the cache is removed;
- `retry: 2` → two extra attempts on error.

No query invalidates the cache after a write (e.g. joining a room), so the UI doesn't update by itself after changes.

---

## 8. Configuration and "odd" files

- **[app.json](app.json)**: name `Sonora`, deep link scheme `sonora://`, dark theme only, portrait only, bundle/package `com.venkatesh.sonora` (to change if you publish the app under your name), `typedRoutes` enabled.
  - iOS `UIBackgroundModes: ["audio", "background"]`: `audio` is correct for background playback; `background` is not a standard iOS value.
  - Android `RECORD_AUDIO`: this is the **microphone** permission, it isn't needed to play music (the README justifies it as "audio focus", but that's not the case). Consider removing it: Google Play asks for justification of sensitive permissions.
- **[scripts/patch-expo.js](scripts/patch-expo.js)**: runs automatically after `npm install` (`postinstall`). It **modifies files inside `node_modules/expo-modules-core`**: creates missing `polyfill.js` files and fixes some CommonJS exports (`Platform`, `uuid`, `NativeModulesProxy`). It's a workaround for a specific compatibility issue the author ran into; it's fragile (depends on the exact package version) and probably related to having Babel CLI among the devDependencies.
- **[App.js](App.js)**: Expo's default template ("Open up App.js…"). It's never used because the entry point is `expo-router/entry`.
- **[index.js](index.js)**: imports `expo-router/entry`; redundant with `"main"` in `package.json`.
- **[global.css](global.css)**: Tailwind directives, but Tailwind/NativeWind are neither installed nor imported. Unused.
- **[AGENTS.md](AGENTS.md)**: instructions for AI assistants. It says routes are in `src/app/`, but in this project they're in `app/` (generic Expo text, not adapted).
- **`.env.example`**: template for credentials. Variables with the `EXPO_PUBLIC_` prefix end up **inside the app bundle** and are therefore visible to anyone: that's fine for the Supabase anon key (designed to be public, security is handled by RLS), never for the `service_role` key.

---

## 9. Known issues in the code

Technical list, useful if you want to start fixing the project. Ordered by impact:

1. **Wrong relation names → "Unknown Artist" everywhere.** Queries use `select("*, artists(*), albums(*)")`, so Supabase returns the `artists` and `albums` fields, while the UI reads `track.artist?.name` and `track.album?.title` (singular). Result: artist and album are never shown (e.g. [index.tsx:39](app/(tabs)/index.tsx#L39), [player.tsx:243](app/player.tsx#L243)). Fix: use aliases, `select("*, artist:artists(*), album:albums(*)")`. Only the Library's Albums view uses the correct name.
2. **Non-persistent session** ([lib/supabase.ts:22](lib/supabase.ts#L22)): `storage: undefined`. Fix: pass `AsyncStorage` (already installed).
3. **Providers inside `app/`**: Expo Router treats every file in `app/` as a route; `app/providers/*` have no `export default` and generate warnings ("missing the required default export"). They should be moved out, for example into `lib/` or `providers/`.
4. **Room without realtime or audio** (§6).
5. **Incomplete OAuth on mobile** (§5).
6. **Non-existent routes** called from Login, Search, Library, Settings (§6).
7. **Race condition in `loading`** ([SupabaseProvider.tsx:152-159](app/providers/SupabaseProvider.tsx#L152-L159)): `loading` becomes `false` on the first run of the effect, before `getSession()` responds, so `index.tsx` may redirect to Welcome even with a valid session.
8. **The player stops when leaving the screen** and doesn't advance on its own at the end of a track (§6).
9. **Home not scrollable** and greeting with the hard-coded name "Venkatesh".
10. **No writes to `play_history`** → "Recently played" always stays empty.
11. **Unused dependencies** (zustand, zod, react-hook-form, async-storage, expo-image-picker, react-native-vector-icons, @react-navigation/stack): they add weight and cause confusion.
12. **Clone URL in the README** (`venkatesh-yadagiri/sonora`) differs from the real remote (`venkateshyadagiri468/sonora-music-app`).

I did not run `npx tsc --noEmit` or `npx expo lint`: `node_modules` isn't installed and this work was analysis only. The typecheck will likely report errors (e.g. accesses to `item.id` on generically typed data).

---

## 10. How to run it locally

```bash
npm install                 # also runs scripts/patch-expo.js
cp .env.example .env        # enter the URL and anon key of YOUR Supabase project
npx expo start              # then: i = iOS simulator, a = Android emulator, w = web
```

Checklist to see something working:
1. Create a project on supabase.com and copy URL + anon key into `.env`.
2. Create the tables (§7) and the RLS policies.
3. In *Authentication → Providers* enable **Email** (optionally disable email confirmation for testing).
4. Insert at least one artist, one album and one track with `audio_path` = public URL of an mp3.
5. Sign up with email/password → Home will show the track → tap it → Play.

On **Expo Go** the app should run, since it only uses modules included in Expo; for real background playback and distributable builds you need a *development build* (`npx expo run:ios|android` or `npx eas-cli@latest build --profile development`).

---

## 11. Quick glossary

| Term | Meaning |
|---|---|
| **Route group** `(auth)`, `(tabs)` | Folders in parentheses: they group screens and share a layout, but don't appear in the URL. |
| **Dynamic route** `[id].tsx` | The file name in square brackets becomes a parameter, read with `useLocalSearchParams()`. |
| **`_layout.tsx`** | Defines the navigator (Stack, Tabs…) that contains the screens in the same folder. |
| **Provider / Context** | A component that makes a value (theme, session…) accessible to all child components through a hook. |
| **RLS** (Row-Level Security) | PostgreSQL rules that decide which rows each user can read or write. With Supabase they're the only real protection, since the client talks directly to the database. |
| **Anon key** | Supabase public key included in the app; on its own it grants no privileges beyond what RLS allows. |
| **OTP** | One-Time Password, the 6-digit SMS code. |
| **Leader** | The user who controls playback in a room (`rooms.leader_id`). |
| **Drift** | The gap that builds up between the playback positions of two devices. |
| **`sequence_number`** | Increasing counter that orders room events and allows ignoring old ones. |
| **CNG / prebuild** | Automatic generation of the native `ios/` and `android/` folders from `app.json`. |
| **EAS** | Expo Application Services: cloud builds and publishing. |
