-- Sonora — Storage buckets and policies (plan 04).
-- Database columns store paths inside these buckets (e.g. 'tracks/neon-rain.wav');
-- the client turns them into URLs with lib/storage.ts.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  -- Public for the demo: anyone with the URL can stream. A production app with
  -- licensed music would use a private bucket and signed URLs instead.
  ('audio', 'audio', true, 52428800,
    array['audio/mpeg', 'audio/mp4', 'audio/aac', 'audio/ogg', 'audio/wav', 'audio/x-wav', 'audio/flac']),
  ('artwork', 'artwork', true, 5242880,
    array['image/png', 'image/jpeg', 'image/webp']),
  ('avatars', 'avatars', true, 2097152,
    array['image/png', 'image/jpeg', 'image/webp'])
on conflict (id) do nothing;

-- Public buckets serve files by URL without policies. "audio" and "artwork" have
-- no write policies: only the service role uploads to them.

-- Avatars: each user manages only files inside their own '<user_id>/' folder (plan 16).
create policy "Users can read their own avatar files"
  on storage.objects for select to authenticated
  using (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

create policy "Users can upload their own avatar"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

create policy "Users can replace their own avatar"
  on storage.objects for update to authenticated
  using (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  )
  with check (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

create policy "Users can delete their own avatar"
  on storage.objects for delete to authenticated
  using (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );
