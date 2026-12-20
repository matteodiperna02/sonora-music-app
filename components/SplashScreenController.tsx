import * as SplashScreen from "expo-splash-screen";
import { useAuth } from "@/providers/AuthProvider";

// Keep the native splash screen up until the stored session has been read,
// so a signed-in user never sees Welcome flash first.
SplashScreen.preventAutoHideAsync();

export function SplashScreenController() {
  const { loading } = useAuth();
  if (!loading) {
    SplashScreen.hide();
  }
  return null;
}
