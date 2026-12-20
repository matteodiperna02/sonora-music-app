-- RLS policy tests (plan 04). Run with: npm run db:test  (npx supabase test db)
-- Two users, A and B: B must never read or change A's private data.
begin;
create extension if not exists pgtap with schema extensions;

select plan(29);

-- ---------------------------------------------------------------------------
-- Fixtures (as the postgres superuser, bypassing RLS)
-- ---------------------------------------------------------------------------

insert into auth.users (id, email, raw_user_meta_data) values
  ('11111111-1111-4111-8111-111111111111', 'user-a@example.test', '{"display_name": "User A"}'),
  ('22222222-2222-4222-8222-222222222222', 'user-b@example.test', '{}');

insert into public.artists (id, name) values ('aaaaaaaa-0000-4000-8000-000000000001', 'Test Artist');
insert into public.tracks (id, title, artist_id, audio_path)
values ('cccccccc-0000-4000-8000-000000000001', 'Test Track', 'aaaaaaaa-0000-4000-8000-000000000001', 'tracks/test.wav');

select is(
  (select display_name from public.profiles where id = '11111111-1111-4111-8111-111111111111'),
  'User A',
  'handle_new_user creates the profile with the display name from metadata'
);
select is(
  (select display_name from public.profiles where id = '22222222-2222-4222-8222-222222222222'),
  'user-b',
  'handle_new_user falls back to the e-mail local part'
);

-- ---------------------------------------------------------------------------
-- Anonymous visitor
-- ---------------------------------------------------------------------------

set local role anon;
select set_config('request.jwt.claims', '{"role": "anon"}', true);

select ok((select count(*) from public.tracks) > 0, 'anon can read the catalog');
select throws_ok(
  $$ insert into public.tracks (title, audio_path) values ('Hack', 'x.wav') $$,
  '42501', null, 'anon cannot write the catalog'
);
select throws_ok(
  $$ select count(*) from public.profiles $$,
  '42501', null, 'anon cannot read profiles'
);

-- ---------------------------------------------------------------------------
-- User A creates private and public data
-- ---------------------------------------------------------------------------

set local role authenticated;
select set_config('request.jwt.claims', '{"sub": "11111111-1111-4111-8111-111111111111", "role": "authenticated"}', true);

select lives_ok(
  $$ insert into public.favorites (user_id, track_id)
     values ('11111111-1111-4111-8111-111111111111', 'cccccccc-0000-4000-8000-000000000001') $$,
  'A can add a favorite'
);
select lives_ok(
  $$ insert into public.play_history (user_id, track_id)
     values ('11111111-1111-4111-8111-111111111111', 'cccccccc-0000-4000-8000-000000000001') $$,
  'A can add to the play history'
);
select lives_ok(
  $$ insert into public.playlists (id, owner_id, title, is_public) values
       ('dddddddd-0000-4000-8000-000000000001', '11111111-1111-4111-8111-111111111111', 'A private', false),
       ('dddddddd-0000-4000-8000-000000000002', '11111111-1111-4111-8111-111111111111', 'A public', true);
     insert into public.playlist_tracks (playlist_id, track_id) values
       ('dddddddd-0000-4000-8000-000000000001', 'cccccccc-0000-4000-8000-000000000001'),
       ('dddddddd-0000-4000-8000-000000000002', 'cccccccc-0000-4000-8000-000000000001') $$,
  'A can create playlists and add tracks'
);
select lives_ok(
  $$ insert into public.rooms (id, leader_id, is_public) values
       ('eeeeeeee-0000-4000-8000-000000000001', '11111111-1111-4111-8111-111111111111', false),
       ('eeeeeeee-0000-4000-8000-000000000002', '11111111-1111-4111-8111-111111111111', true) $$,
  'A can create rooms they lead'
);
select throws_ok(
  $$ insert into public.artists (name) values ('Not allowed') $$,
  '42501', null, 'signed-in users cannot write the catalog'
);

-- ---------------------------------------------------------------------------
-- User B tries to access A's data
-- ---------------------------------------------------------------------------

select set_config('request.jwt.claims', '{"sub": "22222222-2222-4222-8222-222222222222", "role": "authenticated"}', true);

select is_empty(
  $$ select 1 from public.favorites where user_id = '11111111-1111-4111-8111-111111111111' $$,
  'B cannot read A''s favorites'
);
select throws_ok(
  $$ insert into public.favorites (user_id, track_id)
     values ('11111111-1111-4111-8111-111111111111', 'cccccccc-0000-4000-8000-000000000001') $$,
  '42501', null, 'B cannot add favorites for A'
);
select is_empty(
  $$ select 1 from public.play_history where user_id = '11111111-1111-4111-8111-111111111111' $$,
  'B cannot read A''s play history'
);
select results_eq(
  $$ select title from public.playlists where owner_id = '11111111-1111-4111-8111-111111111111' order by title $$,
  $$ values ('A public'::text) $$,
  'B sees A''s public playlist but not the private one'
);
select results_eq(
  $$ select playlist_id from public.playlist_tracks
     where playlist_id in ('dddddddd-0000-4000-8000-000000000001', 'dddddddd-0000-4000-8000-000000000002') $$,
  $$ values ('dddddddd-0000-4000-8000-000000000002'::uuid) $$,
  'B sees only the tracks of A''s public playlist'
);
select throws_ok(
  $$ insert into public.playlist_tracks (playlist_id, track_id)
     values ('dddddddd-0000-4000-8000-000000000002', 'cccccccc-0000-4000-8000-000000000001') $$,
  '42501', null, 'B cannot add tracks to A''s playlist'
);
select throws_ok(
  $$ insert into public.profiles (id, display_name) values ('33333333-3333-4333-8333-333333333333', 'Fake') $$,
  '42501', null, 'users cannot create profiles (only the sign-up trigger does)'
);
select throws_ok(
  $$ delete from public.profiles where id = '22222222-2222-4222-8222-222222222222' $$,
  '42501', null, 'users cannot delete profiles'
);
select is_empty(
  $$ update public.profiles set display_name = 'hacked'
     where id = '11111111-1111-4111-8111-111111111111' returning id $$,
  'B cannot update A''s profile'
);
select results_eq(
  $$ select id from public.rooms where leader_id = '11111111-1111-4111-8111-111111111111' $$,
  $$ values ('eeeeeeee-0000-4000-8000-000000000002'::uuid) $$,
  'B sees A''s public room but not the private one'
);
select is_empty(
  $$ update public.rooms set position_ms = 999
     where id = 'eeeeeeee-0000-4000-8000-000000000002' returning id $$,
  'B cannot modify A''s room'
);
select lives_ok(
  $$ insert into public.room_members (room_id, user_id)
     values ('eeeeeeee-0000-4000-8000-000000000002', '22222222-2222-4222-8222-222222222222') $$,
  'B can join a public room'
);
select throws_ok(
  $$ insert into public.room_members (room_id, user_id)
     values ('eeeeeeee-0000-4000-8000-000000000001', '22222222-2222-4222-8222-222222222222') $$,
  '42501', null, 'B cannot join a private room directly'
);
select throws_ok(
  $$ insert into public.room_members (room_id, user_id)
     values ('eeeeeeee-0000-4000-8000-000000000002', '11111111-1111-4111-8111-111111111111') $$,
  '42501', null, 'B cannot add another user to a room'
);
select lives_ok(
  $$ insert into storage.objects (bucket_id, name)
     values ('avatars', '22222222-2222-4222-8222-222222222222/avatar.png') $$,
  'B can upload into their own avatar folder'
);
select throws_ok(
  $$ insert into storage.objects (bucket_id, name)
     values ('avatars', '11111111-1111-4111-8111-111111111111/avatar.png') $$,
  '42501', null, 'B cannot upload into A''s avatar folder'
);

-- ---------------------------------------------------------------------------
-- A is the leader: can see members and remove B
-- ---------------------------------------------------------------------------

select set_config('request.jwt.claims', '{"sub": "11111111-1111-4111-8111-111111111111", "role": "authenticated"}', true);

select results_eq(
  $$ select user_id from public.room_members where room_id = 'eeeeeeee-0000-4000-8000-000000000002' $$,
  $$ values ('22222222-2222-4222-8222-222222222222'::uuid) $$,
  'the leader sees the members of their room'
);
select isnt_empty(
  $$ delete from public.room_members
     where room_id = 'eeeeeeee-0000-4000-8000-000000000002'
       and user_id = '22222222-2222-4222-8222-222222222222' returning user_id $$,
  'the leader can remove a member'
);

reset role;
select is(
  (select position_ms from public.rooms where id = 'eeeeeeee-0000-4000-8000-000000000002'),
  0,
  'A''s room was not changed by B'
);

select * from finish();
rollback;
