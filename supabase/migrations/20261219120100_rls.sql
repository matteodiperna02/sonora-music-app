-- Sonora — Row Level Security (plan 04).
-- Every table has RLS enabled. Privileges are granted explicitly so the access
-- rules do not depend on the project's default grants.

-- ---------------------------------------------------------------------------
-- Privileges
-- ---------------------------------------------------------------------------

revoke all on
  public.artists, public.albums, public.tracks,
  public.profiles, public.playlists, public.playlist_tracks,
  public.favorites, public.play_history,
  public.rooms, public.room_members
from anon, authenticated;

-- Catalog: read-only for everyone, written only with the service role.
grant select on public.artists, public.albums, public.tracks to anon, authenticated;

-- User data and rooms: signed-in users only, filtered by the policies below.
-- `select` is also what lets Realtime deliver change events (plan 18).
grant select, insert, update, delete on
  public.profiles, public.playlists, public.playlist_tracks,
  public.favorites, public.play_history,
  public.rooms, public.room_members
to authenticated;

alter table public.artists enable row level security;
alter table public.albums enable row level security;
alter table public.tracks enable row level security;
alter table public.profiles enable row level security;
alter table public.playlists enable row level security;
alter table public.playlist_tracks enable row level security;
alter table public.favorites enable row level security;
alter table public.play_history enable row level security;
alter table public.rooms enable row level security;
alter table public.room_members enable row level security;

-- ---------------------------------------------------------------------------
-- Helper functions
-- Security definer so policies on rooms/room_members can check membership
-- without recursing into each other's policies.
-- ---------------------------------------------------------------------------

create schema if not exists private;
revoke all on schema private from public;
grant usage on schema private to authenticated;

create function private.is_room_member(p_room_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.room_members
    where room_id = p_room_id and user_id = (select auth.uid())
  );
$$;

create function private.is_room_leader(p_room_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.rooms
    where id = p_room_id and leader_id = (select auth.uid())
  );
$$;

create function private.can_view_room(p_room_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.rooms r
    where r.id = p_room_id
      and (
        r.is_public
        or r.leader_id = (select auth.uid())
        or exists (
          select 1 from public.room_members m
          where m.room_id = r.id and m.user_id = (select auth.uid())
        )
      )
  );
$$;

revoke all on function private.is_room_member(uuid) from public;
revoke all on function private.is_room_leader(uuid) from public;
revoke all on function private.can_view_room(uuid) from public;
grant execute on function private.is_room_member(uuid) to authenticated;
grant execute on function private.is_room_leader(uuid) to authenticated;
grant execute on function private.can_view_room(uuid) to authenticated;

-- ---------------------------------------------------------------------------
-- Catalog
-- ---------------------------------------------------------------------------

create policy "Catalog artists are readable by everyone"
  on public.artists for select to anon, authenticated using (true);

create policy "Catalog albums are readable by everyone"
  on public.albums for select to anon, authenticated using (true);

create policy "Catalog tracks are readable by everyone"
  on public.tracks for select to anon, authenticated using (true);

-- ---------------------------------------------------------------------------
-- Profiles
-- ---------------------------------------------------------------------------

create policy "Profiles are readable by signed-in users"
  on public.profiles for select to authenticated using (true);

-- The trigger handle_new_user creates profiles; this policy only keeps the
-- current client-side fallback working until plan 06 removes it.
create policy "Users can create their own profile"
  on public.profiles for insert to authenticated
  with check (id = (select auth.uid()));

create policy "Users can update their own profile"
  on public.profiles for update to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

-- ---------------------------------------------------------------------------
-- Playlists
-- ---------------------------------------------------------------------------

create policy "Public playlists and own playlists are readable"
  on public.playlists for select to authenticated
  using (is_public or owner_id = (select auth.uid()));

create policy "Users can create their own playlists"
  on public.playlists for insert to authenticated
  with check (owner_id = (select auth.uid()));

create policy "Owners can update their playlists"
  on public.playlists for update to authenticated
  using (owner_id = (select auth.uid()))
  with check (owner_id = (select auth.uid()));

create policy "Owners can delete their playlists"
  on public.playlists for delete to authenticated
  using (owner_id = (select auth.uid()));

create policy "Playlist tracks follow the playlist visibility"
  on public.playlist_tracks for select to authenticated
  using (
    exists (
      select 1 from public.playlists p
      where p.id = playlist_id
        and (p.is_public or p.owner_id = (select auth.uid()))
    )
  );

create policy "Owners can add tracks to their playlists"
  on public.playlist_tracks for insert to authenticated
  with check (
    exists (
      select 1 from public.playlists p
      where p.id = playlist_id and p.owner_id = (select auth.uid())
    )
  );

create policy "Owners can reorder tracks in their playlists"
  on public.playlist_tracks for update to authenticated
  using (
    exists (
      select 1 from public.playlists p
      where p.id = playlist_id and p.owner_id = (select auth.uid())
    )
  )
  with check (
    exists (
      select 1 from public.playlists p
      where p.id = playlist_id and p.owner_id = (select auth.uid())
    )
  );

create policy "Owners can remove tracks from their playlists"
  on public.playlist_tracks for delete to authenticated
  using (
    exists (
      select 1 from public.playlists p
      where p.id = playlist_id and p.owner_id = (select auth.uid())
    )
  );

-- ---------------------------------------------------------------------------
-- Favorites and play history: private to the user
-- ---------------------------------------------------------------------------

create policy "Users can read their favorites"
  on public.favorites for select to authenticated
  using (user_id = (select auth.uid()));

create policy "Users can add favorites"
  on public.favorites for insert to authenticated
  with check (user_id = (select auth.uid()));

create policy "Users can remove favorites"
  on public.favorites for delete to authenticated
  using (user_id = (select auth.uid()));

create policy "Users can read their play history"
  on public.play_history for select to authenticated
  using (user_id = (select auth.uid()));

create policy "Users can add to their play history"
  on public.play_history for insert to authenticated
  with check (user_id = (select auth.uid()));

create policy "Users can update their play history"
  on public.play_history for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

create policy "Users can delete their play history"
  on public.play_history for delete to authenticated
  using (user_id = (select auth.uid()));

-- ---------------------------------------------------------------------------
-- Rooms
-- ---------------------------------------------------------------------------

create policy "Public rooms and joined rooms are readable"
  on public.rooms for select to authenticated
  using (
    is_public
    or leader_id = (select auth.uid())
    or (select private.is_room_member(id))
  );

create policy "Users can create rooms they lead"
  on public.rooms for insert to authenticated
  with check (leader_id = (select auth.uid()));

create policy "Leaders can update their rooms"
  on public.rooms for update to authenticated
  using (leader_id = (select auth.uid()))
  with check (leader_id = (select auth.uid()));

create policy "Leaders can delete their rooms"
  on public.rooms for delete to authenticated
  using (leader_id = (select auth.uid()));

create policy "Members of visible rooms are readable"
  on public.room_members for select to authenticated
  using ((select private.can_view_room(room_id)));

-- Private rooms are joined through an invite RPC (plan 17), not directly.
create policy "Users can join visible rooms"
  on public.room_members for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and (select private.can_view_room(room_id))
  );

create policy "Users can update their own membership"
  on public.room_members for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

create policy "Users can leave and leaders can remove members"
  on public.room_members for delete to authenticated
  using (
    user_id = (select auth.uid())
    or (select private.is_room_leader(room_id))
  );
