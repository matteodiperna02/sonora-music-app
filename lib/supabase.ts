import { createClient } from "@supabase/supabase-js";
import Constants from "expo-constants";
import type { Database } from "@/lib/database.types";

const extra = (Constants.expoConfig?.extra || {}) as Record<string, string>;
const supabaseUrl = extra.supabaseUrl || process.env.EXPO_PUBLIC_SUPABASE_URL || "";
// The publishable key (sb_publishable_...) replaces the legacy anon key; the old
// variable name is still accepted so existing .env files keep working.
const supabaseKey =
  extra.supabasePublishableKey ||
  process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
  process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ||
  "";

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseKey);

if (!isSupabaseConfigured) {
  console.warn(
    "Supabase credentials not configured. Running in offline/demo mode. Set EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY in .env.local (see README).",
  );
}

export const supabase = createClient<Database>(
  supabaseUrl || "https://placeholder-sonora.supabase.co",
  supabaseKey || "placeholder-publishable-key",
  {
    auth: {
      // TODO(plan 06): persist the session with AsyncStorage.
      storage: undefined,
      autoRefreshToken: isSupabaseConfigured,
      persistSession: isSupabaseConfigured,
      detectSessionInUrl: false,
    },
  }
);
