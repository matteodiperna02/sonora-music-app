import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { isSupabaseConfigured } from "@/lib/supabase";
import { useTheme } from "@/providers/ThemeProvider";

/** Visible only when the Supabase environment variables are missing (demo mode). */
export function BackendStatusBanner() {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  if (isSupabaseConfigured) return null;
  return (
    <View
      accessibilityRole="alert"
      style={[styles.banner, { paddingTop: insets.top + 6, backgroundColor: t.error }]}
    >
      <Text style={styles.text}>
        Backend not configured: set EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY (see README).
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  banner: { paddingHorizontal: 16, paddingBottom: 8 },
  text: { color: "#FFFFFF", fontSize: 12, fontWeight: "600", textAlign: "center" },
});
