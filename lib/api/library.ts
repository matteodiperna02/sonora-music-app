import { supabase } from "@/lib/supabase";
import { Album, Artist, Playlist, TrackWithRelations } from "@/lib/types";
import { getCurrentUserId } from "./session";

export type AlbumWithArtist = Album & { artists?: Artist | null };

/** Most recent plays of the signed-in user (up to 20 rows, may contain repeats). */
export async function getRecentTracks(): Promise<TrackWithRelations[]> {
  const userId = await getCurrentUserId();
  if (!userId) return [];
  const { data } = await supabase
    .from("play_history")
    .select("track_id, played_at, tracks(*)")
    .eq("user_id", userId)
    .order("played_at", { ascending: false })
    .limit(20);
  return (data?.map((h) => h.tracks).filter(Boolean) as unknown as TrackWithRelations[]) || [];
}

export async function getUserPlaylists(): Promise<Playlist[]> {
  const userId = await getCurrentUserId();
  if (!userId) return [];
  const { data } = await supabase
    .from("playlists")
    .select("*")
    .eq("owner_id", userId)
    .order("created_at", { ascending: false });
  return data as Playlist[];
}

export async function getFavoriteTracks(): Promise<TrackWithRelations[]> {
  const userId = await getCurrentUserId();
  if (!userId) return [];
  const { data } = await supabase
    .from("favorites")
    .select("track_id, created_at, tracks(*)")
    .eq("user_id", userId)
    .order("created_at", { ascending: false });
  return (data?.map((f) => f.tracks).filter(Boolean) as unknown as TrackWithRelations[]) || [];
}

// NOTE(plan 14): returns the whole catalog, not the user's saved albums/artists.
export async function getLibraryAlbums(): Promise<AlbumWithArtist[]> {
  const userId = await getCurrentUserId();
  if (!userId) return [];
  const { data } = await supabase.from("albums").select("*, artists(*)").order("title").limit(50);
  return data as AlbumWithArtist[];
}

export async function getLibraryArtists(): Promise<Artist[]> {
  const userId = await getCurrentUserId();
  if (!userId) return [];
  const { data } = await supabase.from("artists").select("*").order("name").limit(50);
  return data as Artist[];
}
