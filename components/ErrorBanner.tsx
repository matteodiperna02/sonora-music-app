import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { useTheme } from "@/providers/ThemeProvider";

type Props = { message: string };

/** Inline error message; renders nothing when the message is empty. */
export function ErrorBanner({ message }: Props) {
  const t = useTheme();
  if (!message) return null;
  return (
    <View style={[styles.banner, { backgroundColor: t.error, borderColor: t.error }]}>
      <Text style={styles.text}>{message}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  banner: { flexDirection: "row", alignItems: "center", padding: 12, borderRadius: 8, borderWidth: 1, marginBottom: 16 },
  text: { color: "#FFFFFF", fontSize: 14, flex: 1 },
});
