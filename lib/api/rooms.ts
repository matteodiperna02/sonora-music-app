import { supabase } from "@/lib/supabase";
import { Profile, Room, RoomMember } from "@/lib/types";

export type RoomMemberRow = RoomMember & { profiles?: Profile };

export async function getRoom(id: string): Promise<Room> {
  const { data } = await supabase.from("rooms").select("*").eq("id", id).single();
  return data as Room;
}

export async function getRoomMembers(roomId: string): Promise<RoomMemberRow[]> {
  const { data } = await supabase.from("room_members").select("*, profiles(*)").eq("room_id", roomId);
  return data as RoomMemberRow[];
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

// NOTE(plan 18): sequence_number and updated_at must be set server-side (RPC); kept as-is here.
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
