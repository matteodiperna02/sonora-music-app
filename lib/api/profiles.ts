import { supabase } from "@/lib/supabase";
import { Profile } from "@/lib/types";

export async function getProfile(userId: string): Promise<Profile | null> {
  const { data } = await supabase.from("profiles").select("*").eq("id", userId).single();
  return data as Profile | null;
}

export async function createProfile(profile: Pick<Profile, "id"> & Partial<Pick<Profile, "display_name" | "avatar_url">>) {
  await supabase.from("profiles").insert(profile);
}
