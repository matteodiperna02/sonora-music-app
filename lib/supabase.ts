import { createClient } from "@supabase/supabase-js";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { AppState, Platform } from "react-native";
import type { Database } from "@/lib/database.types";

const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL ?? "";
// The publishable key (sb_publishable_...) replaces the legacy anon key; the old
// variable name is still accepted so existing .env files keep working.
const supabaseKey =
  process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ?? "";

/** False when the environment variables are missing: the app shows a banner (BackendStatusBanner). */
export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseKey);

const isNative = Platform.OS !== "web";

export const supabase = createClient<Database>(
  supabaseUrl || "https://placeholder-sonora.supabase.co",
  supabaseKey || "placeholder-publishable-key",
  {
    auth: {
      // Native: keep the session in AsyncStorage so it survives restarts.
      // Web: supabase-js uses localStorage by default (and memory during static rendering).
      ...(isNative ? { storage: AsyncStorage } : {}),
      autoRefreshToken: isSupabaseConfigured,
      persistSession: isSupabaseConfigured,
      detectSessionInUrl: false,
    },
  },
);

// On native the token is refreshed only while the app is in the foreground.
// Registered once, at module level. On web supabase-js follows page visibility itself.
if (isNative && isSupabaseConfigured) {
  AppState.addEventListener("change", (state) => {
    if (state === "active") {
      supabase.auth.startAutoRefresh();
    } else {
      supabase.auth.stopAutoRefresh();
    }
  });
}
