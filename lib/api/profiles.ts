import { supabase } from "@/lib/supabase";
import type { Profile } from "@/lib/types";

/**
 * The user's profile. Profiles are created by the database trigger
 * `handle_new_user` at sign-up, so the app only reads (and later updates) them.
 */
export async function getProfile(userId: string): Promise<Profile | null> {
  const { data, error } = await supabase.from("profiles").select("*").eq("id", userId).maybeSingle();
  if (error) throw error;
  return data;
}
