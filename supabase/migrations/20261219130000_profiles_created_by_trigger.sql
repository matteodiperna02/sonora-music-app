-- Plan 06: profiles are created only by the trigger handle_new_user (plan 04).
-- The client-side fallback is gone, so signed-in users can no longer insert
-- (or delete) profile rows; they can still read profiles and update their own.

drop policy "Users can create their own profile" on public.profiles;

revoke insert, delete on public.profiles from authenticated;
