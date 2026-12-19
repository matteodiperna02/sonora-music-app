import { supabase } from "@/lib/supabase";
import { Artist, TrackWithRelations } from "@/lib/types";

// NOTE(plan 05): PostgREST returns these relations as `artists` / `albums`, while
// TrackWithRelations reads `artist` / `album` ("Unknown Artist" bug). Kept as-is here.
const TRACK_WITH_RELATIONS = "*, artists(*), albums(*)";

export async function getRecommendedTracks(): Promise<TrackWithRelations[]> {
  const { data } = await supabase.from("tracks").select(TRACK_WITH_RELATIONS).limit(20);
  return data as TrackWithRelations[];
}

export async function getNewReleases(): Promise<TrackWithRelations[]> {
  const { data } = await supabase
    .from("tracks")
    .select(TRACK_WITH_RELATIONS)
    .order("created_at", { ascending: false })
    .limit(20);
  return data as TrackWithRelations[];
}

export async function getTrack(id: string | undefined): Promise<TrackWithRelations | null> {
  if (!id) return null;
  const { data } = await supabase.from("tracks").select(TRACK_WITH_RELATIONS).eq("id", id).single();
  return data as TrackWithRelations;
}

/** Tracks for the given ids, returned in the same order as `ids`. */
export async function getTracksByIds(ids: string[] | undefined): Promise<TrackWithRelations[]> {
  if (!ids?.length) return [];
  const { data } = await supabase.from("tracks").select(TRACK_WITH_RELATIONS).in("id", ids);
  const rows = (data ?? []) as TrackWithRelations[];
  return ids
    .map((id) => rows.find((track) => track.id === id))
    .filter((track): track is TrackWithRelations => Boolean(track));
}

export async function searchTracks(query: string): Promise<TrackWithRelations[]> {
  if (!query.trim()) return [];
  const { data } = await supabase
    .from("tracks")
    .select(TRACK_WITH_RELATIONS)
    .ilike("title", `%${query}%`)
    .limit(20);
  return data as TrackWithRelations[];
}

export async function searchArtists(query: string): Promise<Artist[]> {
  if (!query.trim()) return [];
  const { data } = await supabase.from("artists").select("*").ilike("name", `%${query}%`).limit(10);
  return data as Artist[];
}
