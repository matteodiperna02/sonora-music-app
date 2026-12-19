import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  Image,
  TouchableOpacity,
  FlatList,
} from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { palette, useTheme } from "@/providers/ThemeProvider";
import { TrackArtwork } from "@/components/TrackArtwork";
import { useAuth } from "@/providers/AuthProvider";
import { useRoom, useRoomMembers, useRoomTrack } from "@/hooks/useRoom";
import { joinRoom, leaveRoom, toggleRoomPlayback } from "@/lib/api/rooms";
import { Room, RoomMember, TrackWithRelations, Profile } from "@/lib/types";
import { formatDuration } from "@/lib/utils";
import { getPublicUrl } from "@/lib/storage";

// Static styles read the theme palette directly (hooks are not available at module level).
// TODO(plan 16): make these styles theme-aware when the light theme is added.
const c = palette.dark;

export default function RoomScreen() {
  const t = useTheme();
  const { session } = useAuth();
  const params = useLocalSearchParams<{ id: string }>();
  const roomId = params.id;

  const [showMembers, setShowMembers] = useState(false);

  const { data: roomData } = useRoom(roomId);
  const room: Room | null = roomData ?? null;
  const isLeader = !!room && room.leader_id === session?.user?.id;

  const { data: membersData } = useRoomMembers(roomId);

  const { data: trackData } = useRoomTrack(room?.track_id);

  const members: (RoomMember & { profile?: Profile | null })[] = (membersData ?? []).map((m) => ({
    room_id: m.room_id,
    user_id: m.user_id,
    joined_at: m.joined_at,
    last_seen_at: m.last_seen_at,
    profile: m.profiles || null,
  }));
  const currentTrack: TrackWithRelations | null = trackData ?? null;

  const handleJoin = async () => {
    if (!session?.user || !roomId) return;
    await joinRoom(roomId, session.user.id);
  };

  const handleLeave = async () => {
    if (!session?.user || !roomId) return;
    await leaveRoom(roomId, session.user.id);
    router.back();
  };

  const handlePlayPause = async () => {
    if (!room || !isLeader) return;
    await toggleRoomPlayback(room);
  };

  if (!room) {
    return (
      <View style={styles.container}>
        <View style={styles.loading}>
          <Text style={styles.loadingText}>Loading room...</Text>
        </View>
      </View>
    );
  }

  const isMember = members.some((m) => m.user_id === session?.user?.id);

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="chevron-back" size={28} color={t.text} />
        </TouchableOpacity>
        <View style={styles.headerCenter}>
          <Text style={styles.roomTitle}>{room.status === "playing" ? "🎵 Now Playing" : room.status === "paused" ? "⏸ Paused" : "🎧 Listening Room"}</Text>
          <Text style={styles.roomSubtitle}>{members.length} listener{members.length !== 1 ? "s" : ""}</Text>
        </View>
        <TouchableOpacity onPress={() => setShowMembers(!showMembers)} style={styles.membersBtn}>
          <Ionicons name="people-outline" size={26} color={t.text} />
        </TouchableOpacity>
      </View>

      <View style={styles.content}>
        {currentTrack && (
          <View style={styles.nowPlaying}>
            <TrackArtwork uri={currentTrack.artwork_path} size={72} radius={12} iconSize={48} />
            <View style={styles.npInfo}>
              <Text style={styles.npLabel}>NOW PLAYING</Text>
              <Text style={styles.npTitle} numberOfLines={1}>{currentTrack.title}</Text>
              <Text style={styles.npArtist} numberOfLines={1}>
                {currentTrack.artist?.name || "Unknown Artist"}
              </Text>
              <View style={styles.npProgress}>
                <Text style={styles.npTime}>{formatDuration(room.position_ms)}</Text>
                <View style={styles.npBar}>
                  <View
                    style={[
                      styles.npFill,
                      { backgroundColor: t.primary, width: `${(room.position_ms / (currentTrack.duration_ms || 1)) * 100}%` },
                    ]}
                  />
                </View>
                <Text style={styles.npTime}>{formatDuration(currentTrack.duration_ms)}</Text>
              </View>
            </View>
          </View>
        )}

        {isLeader && (
          <View style={styles.leaderControls}>
            <TouchableOpacity
              style={[
                styles.leaderBtn,
                { backgroundColor: room.status === "playing" ? t.surface : t.primary },
              ]}
              onPress={handlePlayPause}
            >
              <Ionicons
                name={room.status === "playing" ? "pause" : "play"}
                size={24}
                color={room.status === "playing" ? t.text : t.background}
              />
              <Text
                style={[
                  styles.leaderBtnText,
                  { color: room.status === "playing" ? t.text : t.background },
                ]}
              >
                {room.status === "playing" ? "Pause" : "Play"}
              </Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.leaderBtn} onPress={() => {}}>
              <Ionicons name="play-skip-forward" size={24} color={t.text} />
              <Text style={styles.leaderBtnText}>Next</Text>
            </TouchableOpacity>
          </View>
        )}

        {!isMember && (
          <TouchableOpacity style={styles.joinBtn} onPress={handleJoin}>
            <Text style={styles.joinBtnText}>Join Room</Text>
          </TouchableOpacity>
        )}

        <View style={styles.memberListHeader}>
          <Text style={styles.sectionTitle}>Listeners</Text>
          <TouchableOpacity onPress={() => setShowMembers(!showMembers)}>
            <Text style={styles.seeAll}>{showMembers ? "Show less" : "Show all"}</Text>
          </TouchableOpacity>
        </View>

        <FlatList
          data={showMembers ? members : members.slice(0, 5)}
          keyExtractor={(item) => item.user_id}
          renderItem={({ item }) => (
            <View style={styles.memberItem}>
              <View style={styles.memberAvatar}>
                {item.profile?.avatar_url ? (
                  <Image source={{ uri: getPublicUrl("avatars", item.profile.avatar_url) ?? undefined }} style={styles.memberAvatarImage} />
                ) : (
                  <Text style={styles.memberInitials}>
                    {item.profile?.display_name?.charAt(0).toUpperCase() || "U"}
                  </Text>
                )}
                {item.user_id === room.leader_id && (
                  <View style={styles.leaderBadge}>
                    <Ionicons name="star" size={10} color={t.primary} />
                  </View>
                )}
              </View>
              <View style={styles.memberInfo}>
                <Text style={styles.memberName}>{item.profile?.display_name || "Anonymous"}</Text>
                {item.user_id === session?.user?.id && <Text style={styles.memberYou}>You</Text>}
              </View>
            </View>
          )}
          ItemSeparatorComponent={() => <View style={styles.separator} />}
          contentContainerStyle={styles.memberListContent}
        />

        {isMember && (
          <TouchableOpacity style={styles.leaveBtn} onPress={handleLeave}>
            <Ionicons name="log-out-outline" size={20} color={t.error} style={styles.leaveIcon} />
            <Text style={styles.leaveText}>Leave Room</Text>
          </TouchableOpacity>
        )}
      </View>

      {showMembers && (
        <View style={styles.membersModal}>
          <View style={styles.membersModalContent}>
            <View style={styles.membersModalHeader}>
              <Text style={styles.membersModalTitle}>All Listeners ({members.length})</Text>
              <TouchableOpacity onPress={() => setShowMembers(false)}>
                <Ionicons name="close" size={24} color={t.text} />
              </TouchableOpacity>
            </View>
            <FlatList
              data={members}
              keyExtractor={(item) => item.user_id}
              renderItem={({ item }) => (
                <View style={styles.memberItem}>
                  <View style={styles.memberAvatar}>
                    {item.profile?.avatar_url ? (
                      <Image source={{ uri: getPublicUrl("avatars", item.profile.avatar_url) ?? undefined }} style={styles.memberAvatarImage} />
                    ) : (
                      <Text style={styles.memberInitials}>
                        {item.profile?.display_name?.charAt(0).toUpperCase() || "U"}
                      </Text>
                    )}
                    {item.user_id === room.leader_id && (
                      <View style={styles.leaderBadge}>
                        <Ionicons name="star" size={10} color={t.primary} />
                      </View>
                    )}
                  </View>
                  <View style={styles.memberInfo}>
                    <Text style={styles.memberName}>{item.profile?.display_name || "Anonymous"}</Text>
                    {item.user_id === session?.user?.id && <Text style={styles.memberYou}>You</Text>}
                  </View>
                </View>
              )}
              ItemSeparatorComponent={() => <View style={styles.separator} />}
              contentContainerStyle={styles.memberListContent}
            />
          </View>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: c.background },
  loading: { flex: 1, justifyContent: "center", alignItems: "center" },
  loadingText: { fontSize: 16, color: c.textMuted },
  header: { flexDirection: "row", alignItems: "center", paddingHorizontal: 16, paddingVertical: 12, gap: 12 },
  backBtn: { padding: 4 },
  headerCenter: { flex: 1, alignItems: "center" },
  roomTitle: { fontSize: 18, fontWeight: "700", color: c.text },
  roomSubtitle: { fontSize: 13, marginTop: 2, color: c.textMuted },
  membersBtn: { padding: 4 },
  content: { flex: 1, paddingHorizontal: 20, paddingTop: 16 },
  nowPlaying: { flexDirection: "row", alignItems: "center", gap: 16, padding: 16, backgroundColor: c.surface, borderRadius: 16, marginBottom: 24, borderWidth: 1, borderColor: c.border },
  npInfo: { flex: 1, minWidth: 0 },
  npLabel: { fontSize: 10, fontWeight: "600", letterSpacing: 1, marginBottom: 4, color: c.primary },
  npTitle: { fontSize: 16, fontWeight: "600", marginBottom: 2, color: c.text },
  npArtist: { fontSize: 13, marginBottom: 12, color: c.textSecondary },
  npProgress: { flexDirection: "row", alignItems: "center", gap: 8 },
  npTime: { fontSize: 11, fontVariant: ["tabular-nums"], minWidth: 35, color: c.textMuted },
  npBar: { flex: 1, height: 3, borderRadius: 1.5, backgroundColor: "rgba(255,255,255,0.1)" },
  npFill: { height: "100%", borderRadius: 1.5 },
  leaderControls: { flexDirection: "row", gap: 12, marginBottom: 24 },
  leaderBtn: { flexDirection: "row", alignItems: "center", gap: 8, paddingHorizontal: 20, paddingVertical: 12, borderRadius: 24, borderWidth: 1, borderColor: c.border },
  leaderBtnText: { fontSize: 14, fontWeight: "600" },
  joinBtn: { alignSelf: "center", paddingHorizontal: 40, paddingVertical: 16, borderRadius: 24, marginBottom: 24, backgroundColor: c.primary },
  joinBtnText: { color: c.background, fontSize: 16, fontWeight: "700" },
  memberListHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 12 },
  sectionTitle: { fontSize: 18, fontWeight: "700", color: c.text },
  seeAll: { fontSize: 14, fontWeight: "600", color: c.primary },
  memberItem: { flexDirection: "row", alignItems: "center", paddingVertical: 10, gap: 12 },
  memberAvatar: { width: 44, height: 44, borderRadius: 22, justifyContent: "center", alignItems: "center", position: "relative", overflow: "hidden", backgroundColor: c.surfaceElevated },
  memberAvatarImage: { width: "100%", height: "100%", borderRadius: 22 },
  memberInitials: { fontSize: 16, fontWeight: "700", color: c.primary },
  leaderBadge: { position: "absolute", bottom: 0, right: 0, width: 16, height: 16, borderRadius: 8, backgroundColor: c.background, borderWidth: 2, borderColor: c.background, justifyContent: "center", alignItems: "center" },
  memberInfo: { flex: 1, minWidth: 0 },
  memberName: { fontSize: 15, fontWeight: "600", color: c.text },
  memberYou: { fontSize: 12, fontWeight: "600", marginTop: 2, color: c.primary },
  separator: { height: 1, marginLeft: 56, backgroundColor: c.border },
  memberListContent: { paddingBottom: 20 },
  leaveBtn: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, paddingVertical: 14, borderRadius: 12, borderWidth: 1, marginTop: 16, borderColor: c.error },
  leaveIcon: { marginRight: 4 },
  leaveText: { fontSize: 16, fontWeight: "600", color: c.error },
  membersModal: { position: "absolute", top: 0, left: 0, right: 0, bottom: 0, backgroundColor: "rgba(14,14,18,0.9)", zIndex: 100, justifyContent: "flex-end" },
  membersModalContent: { backgroundColor: c.surface, borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 20, maxHeight: "80%" },
  membersModalHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingBottom: 16, borderBottomWidth: 1, borderBottomColor: c.border },
  membersModalTitle: { fontSize: 18, fontWeight: "700", color: c.text },
});