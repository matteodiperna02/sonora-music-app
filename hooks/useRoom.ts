import { useQuery } from "@tanstack/react-query";
import { queryKeys } from "@/lib/queryKeys";
import { getRoom, getRoomMembers } from "@/lib/api/rooms";
import { getTrack } from "@/lib/api/tracks";

export function useRoom(roomId: string | undefined) {
  return useQuery({
    queryKey: queryKeys.room(roomId),
    queryFn: () => getRoom(roomId as string),
    enabled: !!roomId,
  });
}

export function useRoomMembers(roomId: string | undefined) {
  return useQuery({
    queryKey: queryKeys.roomMembers(roomId),
    queryFn: () => getRoomMembers(roomId as string),
    enabled: !!roomId,
  });
}

export function useRoomTrack(trackId: string | null | undefined) {
  return useQuery({
    queryKey: queryKeys.roomTrack(trackId),
    queryFn: () => getTrack(trackId ?? undefined),
    enabled: !!trackId,
  });
}
