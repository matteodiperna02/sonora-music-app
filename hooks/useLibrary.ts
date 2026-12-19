import { useQuery } from "@tanstack/react-query";
import { queryKeys } from "@/lib/queryKeys";
import {
  getFavoriteTracks,
  getLibraryAlbums,
  getLibraryArtists,
  getRecentTracks,
  getUserPlaylists,
} from "@/lib/api/library";

export function useRecentTracks() {
  return useQuery({ queryKey: queryKeys.recentTracks, queryFn: getRecentTracks });
}

export function useUserPlaylists() {
  return useQuery({ queryKey: queryKeys.userPlaylists, queryFn: getUserPlaylists });
}

export function useFavoriteTracks() {
  return useQuery({ queryKey: queryKeys.favoriteTracks, queryFn: getFavoriteTracks });
}

export function useLibraryAlbums() {
  return useQuery({ queryKey: queryKeys.libraryAlbums, queryFn: getLibraryAlbums });
}

export function useLibraryArtists() {
  return useQuery({ queryKey: queryKeys.libraryArtists, queryFn: getLibraryArtists });
}
