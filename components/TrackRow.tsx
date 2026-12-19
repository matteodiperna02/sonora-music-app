import React from "react";
import { StyleProp, StyleSheet, Text, TextStyle, TouchableOpacity, View, ViewStyle } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useTheme } from "@/providers/ThemeProvider";
import { TrackWithRelations } from "@/lib/types";
import { formatDuration } from "@/lib/utils";
import { TrackArtwork } from "./TrackArtwork";

type Props = {
  track: TrackWithRelations;
  onPress: () => void;
  /** Show "Artist · Album" instead of only the artist. */
  showAlbum?: boolean;
  /** Show the trailing "…" menu icon. */
  showMenu?: boolean;
  artworkIconSize?: number;
  style?: StyleProp<ViewStyle>;
  durationStyle?: StyleProp<TextStyle>;
};

/** List row for a track: artwork, title, subtitle, duration and optional menu icon. */
export function TrackRow({ track, onPress, showAlbum = true, showMenu = false, artworkIconSize = 28, style, durationStyle }: Props) {
  const t = useTheme();
  const artist = track.artist?.name || "Unknown Artist";
  const subtitle = showAlbum ? `${artist} · ${track.album?.title || "Unknown Album"}` : artist;

  return (
    <TouchableOpacity style={[styles.row, style]} onPress={onPress} activeOpacity={0.7}>
      <TrackArtwork uri={track.artwork_path} size={56} iconSize={artworkIconSize} />
      <View style={styles.info}>
        <Text style={[styles.title, { color: t.text }]} numberOfLines={1}>{track.title}</Text>
        <Text style={[styles.subtitle, { color: t.textSecondary }]} numberOfLines={1}>{subtitle}</Text>
      </View>
      <Text style={[styles.duration, { color: t.textMuted }, durationStyle]}>
        {formatDuration(track.duration_ms)}
      </Text>
      {showMenu && <Ionicons name="ellipsis-horizontal" size={22} color={t.textMuted} style={styles.menu} />}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", paddingVertical: 10, gap: 12 },
  info: { flex: 1, minWidth: 0, justifyContent: "center" },
  title: { fontSize: 16, fontWeight: "600" },
  subtitle: { fontSize: 13, marginTop: 2 },
  duration: { fontSize: 14, fontWeight: "500" },
  menu: { marginLeft: 8 },
});
