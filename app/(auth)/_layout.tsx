import { Stack } from "expo-router";

// Welcome is always the first screen of the sign-in flow.
export const unstable_settings = {
  anchor: "welcome",
};

export default function AuthLayout() {
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="welcome" />
      <Stack.Screen name="login" />
      <Stack.Screen name="email-signup" />
      <Stack.Screen name="phone-signup" />
      <Stack.Screen name="linkedin-signup" />
    </Stack>
  );
}
