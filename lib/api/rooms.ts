import type { QueryData } from "@supabase/supabase-js";
import { supabase } from "@/lib/supabase";
import type { Room } from "@/lib/types";

const MEMBER_SELECT = "*, profile:profiles(*)" as const;

function selectMembers() {
  return supabase.from("room_members").select(MEMBER_SELECT);
}

/** A room member with their `profile`. */
export type RoomMemberWithProfile = QueryData<ReturnType<typeof selectMembers>>[number];

/** The room, or null when it does not exist or is not visible to the user (RLS). */
export async function getRoom(id: string): Promise<Room | null> {
  const { data, error } = await supabase.from("rooms").select("*").eq("id", id).maybeSingle();
  if (error) throw error;
  return data;
}

export async function getRoomMembers(roomId: string): Promise<RoomMemberWithProfile[]> {
  const { data, error } = await selectMembers().eq("room_id", roomId);
  if (error) throw error;
  return data ?? [];
}

export async function joinRoom(roomId: string, userId: string) {
  await supabase.from("room_members").upsert({
    room_id: roomId,
    user_id: userId,
    joined_at: new Date().toISOString(),
  });
}

export async function leaveRoom(roomId: string, userId: string) {
  await supabase.from("room_members").delete().eq("room_id", roomId).eq("user_id", userId);
}

// NOTE(plan 08/13): sequence_number and updated_at must be set server-side (RPC); kept as-is here.
export async function toggleRoomPlayback(room: Room) {
  await supabase
    .from("rooms")
    .update({
      status: room.status === "playing" ? "paused" : "playing",
      updated_at: new Date().toISOString(),
      sequence_number: room.sequence_number + 1,
    })
    .eq("id", room.id);
}
