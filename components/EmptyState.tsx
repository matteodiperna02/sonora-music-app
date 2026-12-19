import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useTheme } from "@/providers/ThemeProvider";

type Props = {
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  subtitle?: string;
  /** "large": bigger title, used with a subtitle (search). "regular": list placeholders (library). */
  variant?: "large" | "regular";
};

/** Centered placeholder for empty lists and empty results. */
export function EmptyState({ icon, title, subtitle, variant = "regular" }: Props) {
  const t = useTheme();
  return (
    <View style={styles.container}>
      <Ionicons name={icon} size={48} color={t.textMuted} style={styles.icon} />
      <Text style={[variant === "large" ? styles.titleLarge : styles.titleRegular, { color: t.text }]}>{title}</Text>
      {!!subtitle && <Text style={[styles.subtitle, { color: t.textMuted }]}>{subtitle}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { alignItems: "center", paddingVertical: 60, paddingHorizontal: 40 },
  icon: { marginBottom: 16 },
  titleLarge: { fontSize: 18, fontWeight: "600", textAlign: "center", marginBottom: 8 },
  titleRegular: { fontSize: 16, fontWeight: "500", textAlign: "center" },
  subtitle: { fontSize: 14, textAlign: "center" },
});
