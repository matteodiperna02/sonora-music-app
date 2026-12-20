import React, { createContext, useContext, useEffect, useState, ReactNode } from "react";
import { Session } from "@supabase/supabase-js";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase, isSupabaseConfigured } from "@/lib/supabase";
import { getProfile } from "@/lib/api/profiles";
import { queryKeys } from "@/lib/queryKeys";
import { Profile } from "@/lib/types";

type AuthContextValue = {
  session: Session | null;
  /** True until the stored session has been read: the splash screen stays visible meanwhile. */
  loading: boolean;
  profile: Profile | null;
  refreshProfile: () => Promise<void>;
  signOut: () => Promise<void>;
  googleLogin: () => Promise<void>;
  emailLogin: (email: string, password: string) => Promise<{ error?: string }>;
  emailSignup: (email: string, password: string, displayName: string) => Promise<{ error?: string }>;
  microsoftLogin: () => Promise<void>;
  linkedinLogin: () => Promise<void>;
  phoneOtp: (phone: string) => Promise<{ error?: string }>;
  verifyOtp: (phone: string, token: string) => Promise<{ error?: string }>;
};

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const [session, setSession] = useState<Session | null>(null);
  // Without a backend there is no session to restore: nothing to wait for.
  const [loading, setLoading] = useState(isSupabaseConfigured);

  const userId = session?.user.id;
  const { data: profile, refetch: refetchProfile } = useQuery({
    queryKey: queryKeys.profile(userId),
    queryFn: () => getProfile(userId as string),
    enabled: !!userId,
  });

  useEffect(() => {
    if (!isSupabaseConfigured) return;
    let mounted = true;

    // Restore the stored session; `loading` ends only when this has answered.
    supabase.auth
      .getSession()
      .then(({ data }) => {
        if (mounted) setSession(data.session);
      })
      .catch((e) => console.warn("getSession error:", e))
      .finally(() => {
        if (mounted) setLoading(false);
      });

    const { data } = supabase.auth.onAuthStateChange((event, newSession) => {
      if (!mounted) return;
      // SIGNED_IN, TOKEN_REFRESHED, USER_UPDATED, INITIAL_SESSION: keep the latest session.
      // PASSWORD_RECOVERY is handled by plan 07.
      setSession(newSession);
      if (event === "SIGNED_OUT") {
        // Do not show the previous user's data to the next one.
        // TODO(plan 09): also reset the player store here.
        queryClient.clear();
      }
    });

    return () => {
      mounted = false;
      data.subscription.unsubscribe();
    };
  }, [queryClient]);

  async function refreshProfile() {
    if (userId) await refetchProfile();
  }

  async function googleLogin() {
    // TODO(plan 07): mobile OAuth flow (redirect URL + WebBrowser).
    const { error } = await supabase.auth.signInWithOAuth({ provider: "google" });
    if (error) console.warn("Google login error:", error.message);
  }

  async function emailLogin(email: string, password: string) {
    // Copy-pasted e-mails often carry spaces, which Supabase rejects as wrong credentials.
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    if (error) return { error: error.message };
    return {};
  }

  async function emailSignup(email: string, password: string, displayName: string) {
    // The profile is created by the database trigger, which reads display_name from the metadata.
    const { error } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: { data: { display_name: displayName } },
    });
    if (error) return { error: error.message };
    return {};
  }

  async function microsoftLogin() {
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "azure",
      options: { scopes: "openid profile email" },
    });
    if (error) console.warn("Microsoft login error:", error.message);
  }

  async function linkedinLogin() {
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "linkedin",
      options: { scopes: "openid profile email" },
    });
    if (error) console.warn("LinkedIn login error:", error.message);
  }

  async function phoneOtp(phone: string) {
    const { error } = await supabase.auth.signInWithOtp({ phone });
    if (error) return { error: error.message };
    return {};
  }

  async function verifyOtp(phone: string, token: string) {
    const { error } = await supabase.auth.verifyOtp({ phone, token, type: "sms" });
    if (error) return { error: error.message };
    return {};
  }

  async function signOut() {
    // The SIGNED_OUT event clears the session and the cache; the protected
    // routes in app/_layout.tsx then show Welcome.
    const { error } = await supabase.auth.signOut();
    if (error) console.warn("signOut error:", error.message);
  }

  return (
    <AuthContext.Provider
      value={{
        session,
        loading,
        profile: profile ?? null,
        refreshProfile,
        signOut,
        googleLogin,
        emailLogin,
        emailSignup,
        microsoftLogin,
        linkedinLogin,
        phoneOtp,
        verifyOtp,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
