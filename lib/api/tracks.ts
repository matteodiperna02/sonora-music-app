import type { QueryData } from "@supabase/supabase-js";
import { supabase } from "@/lib/supabase";
import type { Artist } from "@/lib/types";

/**
 * The single "select" for a track with its artist and album. The `alias:table(*)`
 * syntax makes PostgREST return the relations as `artist` / `album` (not as the
 * table names), and with the typed client the result type is inferred from it.
 */
export const TRACK_SELECT = "*, artist:artists(*), album:albums(*)" as const;

/** Tracks query with artist and album; every function below starts from it. */
function selectTracks() {
  return supabase.from("tracks").select(TRACK_SELECT);
}

/** A track row with its `artist` and `album` (both null when missing). */
export type TrackWithRelations = QueryData<ReturnType<typeof selectTracks>>[number];

export async function getRecommendedTracks(): Promise<TrackWithRelations[]> {
  const { data, error } = await selectTracks().limit(20);
  if (error) throw error;
  return data ?? [];
}

export async function getNewReleases(): Promise<TrackWithRelations[]> {
  const { data, error } = await selectTracks()
    .order("created_at", { ascending: false })
    .limit(20);
  if (error) throw error;
  return data ?? [];
}

export async function getTrack(id: string | undefined): Promise<TrackWithRelations | null> {
  if (!id) return null;
  const { data, error } = await selectTracks().eq("id", id).maybeSingle();
  if (error) throw error;
  return data;
}

/** Tracks for the given ids, returned in the same order as `ids`. */
export async function getTracksByIds(ids: string[] | undefined): Promise<TrackWithRelations[]> {
  if (!ids?.length) return [];
  const { data, error } = await selectTracks().in("id", ids);
  if (error) throw error;
  const rows = data ?? [];
  return ids
    .map((id) => rows.find((track) => track.id === id))
    .filter((track): track is TrackWithRelations => Boolean(track));
}

export async function searchTracks(query: string): Promise<TrackWithRelations[]> {
  if (!query.trim()) return [];
  const { data, error } = await selectTracks()
    .ilike("title", `%${query}%`)
    .limit(20);
  if (error) throw error;
  return data ?? [];
}

export async function searchArtists(query: string): Promise<Artist[]> {
  if (!query.trim()) return [];
  const { data, error } = await supabase.from("artists").select("*").ilike("name", `%${query}%`).limit(10);
  if (error) throw error;
  return data ?? [];
}
