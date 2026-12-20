import type { QueryData } from "@supabase/supabase-js";
import { supabase } from "@/lib/supabase";
import type { Artist, Playlist } from "@/lib/types";
import { TRACK_SELECT, type TrackWithRelations } from "./tracks";
import { getCurrentUserId } from "./session";

// `track:tracks(...)` nests the full track select (artist and album included).
const HISTORY_SELECT = `played_at, track:tracks(${TRACK_SELECT})` as const;
const FAVORITE_SELECT = `created_at, track:tracks(${TRACK_SELECT})` as const;
const ALBUM_SELECT = "*, artist:artists(*)" as const;

function selectAlbums() {
  return supabase.from("albums").select(ALBUM_SELECT);
}

/** An album row with its `artist` (null when missing). */
export type AlbumWithArtist = QueryData<ReturnType<typeof selectAlbums>>[number];

/** Takes the tracks out of history/favorite rows, skipping rows whose track is gone. */
export function extractTracks(rows: { track: TrackWithRelations | null }[] | null): TrackWithRelations[] {
  return (rows ?? [])
    .map((row) => row.track)
    .filter((track): track is TrackWithRelations => track !== null);
}

/** Most recent plays of the signed-in user (up to 20 rows, may contain repeats). */
export async function getRecentTracks(): Promise<TrackWithRelations[]> {
  const userId = await getCurrentUserId();
  if (!userId) return [];
  const { data, error } = await supabase
    .from("play_history")
    .select(HISTORY_SELECT)
    .eq("user_id", userId)
    .order("played_at", { ascending: false })
    .limit(20);
  if (error) throw error;
  return extractTracks(data);
}

export async function getUserPlaylists(): Promise<Playlist[]> {
  const userId = await getCurrentUserId();
  if (!userId) return [];
  const { data, error } = await supabase
    .from("playlists")
    .select("*")
    .eq("owner_id", userId)
    .order("created_at", { ascending: false });
  if (error) throw error;
  return data ?? [];
}

export async function getFavoriteTracks(): Promise<TrackWithRelations[]> {
  const userId = await getCurrentUserId();
  if (!userId) return [];
  const { data, error } = await supabase
    .from("favorites")
    .select(FAVORITE_SELECT)
    .eq("user_id", userId)
    .order("created_at", { ascending: false });
  if (error) throw error;
  return extractTracks(data);
}

// NOTE(plan 16): returns the whole catalog; the Library tab is removed or reworked in plan 16.
export async function getLibraryAlbums(): Promise<AlbumWithArtist[]> {
  const userId = await getCurrentUserId();
  if (!userId) return [];
  const { data, error } = await selectAlbums().order("title").limit(50);
  if (error) throw error;
  return data ?? [];
}

export async function getLibraryArtists(): Promise<Artist[]> {
  const userId = await getCurrentUserId();
  if (!userId) return [];
  const { data, error } = await supabase.from("artists").select("*").order("name").limit(50);
  if (error) throw error;
  return data ?? [];
}
