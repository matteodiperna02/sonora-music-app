-- Sonora — base schema (plan 04).
-- Catalog (artists, albums, tracks), user data (profiles, playlists, favorites,
-- play history) and listening rooms. RLS lives in the next migration.

create extension if not exists pg_trgm with schema extensions;

-- ---------------------------------------------------------------------------
-- Catalog
-- ---------------------------------------------------------------------------

create table public.artists (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 200),
  created_at timestamptz not null default now()
);

create table public.albums (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) between 1 and 200),
  artist_id uuid references public.artists (id) on delete set null,
  -- Path inside the "artwork" Storage bucket, e.g. 'albums/night-drive.png'.
  -- Full http(s) URLs are also accepted by the client (lib/storage.ts).
  artwork_path text,
  created_at timestamptz not null default now()
);

create table public.tracks (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) between 1 and 200),
  artist_id uuid references public.artists (id) on delete set null,
  album_id uuid references public.albums (id) on delete set null,
  duration_ms integer not null default 0 check (duration_ms >= 0),
  genre text,
  language text,
  -- Path inside the "artwork" bucket; falls back to the album artwork when null.
  artwork_path text,
  -- Path inside the "audio" bucket, e.g. 'tracks/neon-rain.wav'.
  audio_path text not null,
  -- Licence / rights information for the audio file.
  rights_note text,
  created_at timestamptz not null default now()
);

create index albums_artist_id_idx on public.albums (artist_id);
create index tracks_artist_id_idx on public.tracks (artist_id);
create index tracks_album_id_idx on public.tracks (album_id);
create index tracks_created_at_idx on public.tracks (created_at desc);
-- Trigram indexes speed up `ilike '%query%'` searches (plan 13).
create index tracks_title_trgm_idx on public.tracks using gin (title extensions.gin_trgm_ops);
create index artists_name_trgm_idx on public.artists using gin (name extensions.gin_trgm_ops);

-- ---------------------------------------------------------------------------
-- Users
-- ---------------------------------------------------------------------------

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text check (display_name is null or char_length(display_name) <= 80),
  avatar_url text,
  created_at timestamptz not null default now()
);

create table public.playlists (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles (id) on delete cascade,
  title text not null check (char_length(title) between 1 and 120),
  is_public boolean not null default false,
  created_at timestamptz not null default now()
);

create table public.playlist_tracks (
  playlist_id uuid not null references public.playlists (id) on delete cascade,
  track_id uuid not null references public.tracks (id) on delete cascade,
  position integer not null default 0 check (position >= 0),
  primary key (playlist_id, track_id)
);

create table public.favorites (
  user_id uuid not null references public.profiles (id) on delete cascade,
  track_id uuid not null references public.tracks (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, track_id)
);

create table public.play_history (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  track_id uuid not null references public.tracks (id) on delete cascade,
  played_at timestamptz not null default now(),
  position_ms integer not null default 0 check (position_ms >= 0)
);

create index playlists_owner_id_idx on public.playlists (owner_id, created_at desc);
create index playlist_tracks_track_id_idx on public.playlist_tracks (track_id);
create index favorites_user_created_idx on public.favorites (user_id, created_at desc);
create index favorites_track_id_idx on public.favorites (track_id);
create index play_history_user_played_idx on public.play_history (user_id, played_at desc);
create index play_history_track_id_idx on public.play_history (track_id);

-- ---------------------------------------------------------------------------
-- Listening rooms
-- ---------------------------------------------------------------------------

create type public.room_status as enum ('idle', 'playing', 'paused');

create table public.rooms (
  id uuid primary key default gen_random_uuid(),
  leader_id uuid not null references public.profiles (id) on delete cascade,
  -- Fields used by plans 17-19 (creation, private rooms, invites).
  name text check (name is null or char_length(name) between 1 and 80),
  is_public boolean not null default true,
  invite_code text unique,
  track_id uuid references public.tracks (id) on delete set null,
  status public.room_status not null default 'idle',
  position_ms integer not null default 0 check (position_ms >= 0),
  sequence_number integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.room_members (
  room_id uuid not null references public.rooms (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  joined_at timestamptz not null default now(),
  last_seen_at timestamptz,
  primary key (room_id, user_id)
);

create index rooms_leader_id_idx on public.rooms (leader_id);
create index rooms_track_id_idx on public.rooms (track_id);
-- room_members(room_id) lookups use the primary key (room_id, user_id).
create index room_members_user_id_idx on public.room_members (user_id);

-- ---------------------------------------------------------------------------
-- Triggers
-- ---------------------------------------------------------------------------

-- Creates the profile row when a user signs up, so the client no longer needs
-- to insert it (plans 06/07 remove the client-side fallback).
create function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, display_name, avatar_url)
  values (
    new.id,
    left(
      coalesce(
        nullif(new.raw_user_meta_data ->> 'display_name', ''),
        nullif(new.raw_user_meta_data ->> 'full_name', ''),
        nullif(new.raw_user_meta_data ->> 'name', ''),
        split_part(new.email, '@', 1)
      ),
      80
    ),
    new.raw_user_meta_data ->> 'avatar_url'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Keeps rooms.updated_at in server time on every change.
create function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create trigger rooms_set_updated_at
  before update on public.rooms
  for each row execute function public.set_updated_at();
