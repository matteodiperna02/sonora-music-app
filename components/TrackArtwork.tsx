import React from "react";
import { Image, StyleProp, StyleSheet, View, ViewStyle } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useTheme } from "@/providers/ThemeProvider";

type Props = {
  uri: string | null | undefined;
  size: number;
  radius?: number;
  iconSize: number;
  style?: StyleProp<ViewStyle>;
};

/** Square artwork with a music-note fallback when there is no image. */
export function TrackArtwork({ uri, size, radius = 6, iconSize, style }: Props) {
  const t = useTheme();
  return (
    <View
      style={[
        styles.container,
        { width: size, height: size, borderRadius: radius, backgroundColor: t.surfaceElevated },
        style,
      ]}
    >
      {uri ? (
        <Image source={{ uri }} style={styles.image} resizeMode="cover" />
      ) : (
        // NOTE(plan 12): the fallback icon is not centered (kept as-is: no visual change in plan 03).
        <Ionicons name="musical-notes" size={iconSize} color={t.textMuted} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { overflow: "hidden" },
  image: { width: "100%", height: "100%" },
});
