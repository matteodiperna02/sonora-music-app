import { supabase } from "@/lib/supabase";

export type StorageBucket = "audio" | "artwork" | "avatars";

const ABSOLUTE_URL = /^(https?:|file:|data:|blob:)/i;

/**
 * Turns a path stored in the database (e.g. `tracks/neon-rain.wav`) into the
 * public URL of the file in the given Storage bucket. Values that are already
 * full URLs (OAuth avatars, external hosting) are returned unchanged.
 */
export function getPublicUrl(bucket: StorageBucket, path: string | null | undefined): string | null {
  if (!path) return null;
  if (ABSOLUTE_URL.test(path)) return path;
  return supabase.storage.from(bucket).getPublicUrl(path).data.publicUrl;
}
