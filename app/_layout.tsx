import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { QueryClientProvider } from "@tanstack/react-query";
import { AuthProvider, useAuth } from "@/providers/AuthProvider";
import { queryClient } from "@/lib/queryClient";
import { ThemeProvider } from "@/providers/ThemeProvider";
import { SplashScreenController } from "@/components/SplashScreenController";
import { BackendStatusBanner } from "@/components/BackendStatusBanner";

export default function RootLayout() {
  return (
    <ThemeProvider>
      <QueryClientProvider client={queryClient}>
        <AuthProvider>
          <SplashScreenController />
          <StatusBar style="light" />
          <BackendStatusBanner />
          <RootNavigator />
        </AuthProvider>
      </QueryClientProvider>
    </ThemeProvider>
  );
}

/**
 * Protected routes: the sign-in flow exists only without a session, the app only
 * with one. When the session changes (sign-in, sign-out, expiry) Expo Router
 * removes the screens that are no longer allowed and shows the other group.
 */
function RootNavigator() {
  const { session, loading } = useAuth();
  const signedIn = !!session;

  // Wait for the stored session before evaluating the guards: otherwise a deep
  // link (e.g. /settings) opened at startup would be redirected to Welcome and
  // lost. The native splash screen covers this moment.
  if (loading) return null;

  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Protected guard={signedIn}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="player" />
        <Stack.Screen name="room/[id]" />
      </Stack.Protected>

      <Stack.Protected guard={!signedIn}>
        <Stack.Screen name="(auth)" />
      </Stack.Protected>
    </Stack>
  );
}
