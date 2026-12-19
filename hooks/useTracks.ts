import { useQuery } from "@tanstack/react-query";
import { queryKeys } from "@/lib/queryKeys";
import {
  getNewReleases,
  getRecommendedTracks,
  getTrack,
  getTracksByIds,
  searchArtists,
  searchTracks,
} from "@/lib/api/tracks";

export function useRecommendedTracks() {
  return useQuery({ queryKey: queryKeys.recommendedTracks, queryFn: getRecommendedTracks });
}

export function useNewReleases() {
  return useQuery({ queryKey: queryKeys.newReleases, queryFn: getNewReleases });
}

export function useTrack(id: string | undefined) {
  return useQuery({ queryKey: queryKeys.track(id), queryFn: () => getTrack(id), enabled: !!id });
}

export function useTracksByIds(ids: string[] | undefined) {
  return useQuery({
    queryKey: queryKeys.trackQueue(ids),
    queryFn: () => getTracksByIds(ids),
    enabled: !!ids?.length,
  });
}

/** Search starts from 2 characters. */
export function useTrackSearch(query: string) {
  return useQuery({
    queryKey: queryKeys.searchTracks(query),
    queryFn: () => searchTracks(query),
    enabled: query.length >= 2,
  });
}

export function useArtistSearch(query: string) {
  return useQuery({
    queryKey: queryKeys.searchArtists(query),
    queryFn: () => searchArtists(query),
    enabled: query.length >= 2,
  });
}
