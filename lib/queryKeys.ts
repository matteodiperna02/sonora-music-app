/**
 * Centralized TanStack Query keys. Use these instead of inline arrays so cache
 * reads, writes and invalidations always target the same key.
 */
export const queryKeys = {
  profile: (userId: string | undefined) => ["profile", userId] as const,
  recentTracks: ["recent-tracks"] as const,
  recommendedTracks: ["recommended-tracks"] as const,
  newReleases: ["new-releases"] as const,
  track: (id: string | undefined) => ["track", id] as const,
  trackQueue: (ids: string[] | undefined) => ["queue", ids?.join(",")] as const,
  searchTracks: (query: string) => ["search", query] as const,
  searchArtists: (query: string) => ["search-artists", query] as const,
  userPlaylists: ["user-playlists"] as const,
  favoriteTracks: ["favorite-tracks"] as const,
  libraryAlbums: ["library-albums"] as const,
  libraryArtists: ["library-artists"] as const,
  room: (id: string | undefined) => ["room", id] as const,
  roomMembers: (id: string | undefined) => ["room-members", id] as const,
  roomTrack: (trackId: string | null | undefined) => ["room-track", trackId] as const,
};
