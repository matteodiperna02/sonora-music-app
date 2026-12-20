import { Alert, Platform } from "react-native";

type ConfirmOptions = {
  title: string;
  message: string;
  confirmText: string;
  destructive?: boolean;
};

/**
 * Asks for confirmation and resolves true if the user accepts.
 * React Native Web's Alert ignores buttons, so on web the browser dialog is used.
 */
export function confirm({ title, message, confirmText, destructive }: ConfirmOptions): Promise<boolean> {
  if (Platform.OS === "web") {
    // The project has no DOM typings: describe the one browser API used here.
    const browser = globalThis as unknown as { confirm: (text: string) => boolean };
    return Promise.resolve(browser.confirm(`${title}\n\n${message}`));
  }
  return new Promise((resolve) => {
    Alert.alert(
      title,
      message,
      [
        { text: "Cancel", style: "cancel", onPress: () => resolve(false) },
        { text: confirmText, style: destructive ? "destructive" : "default", onPress: () => resolve(true) },
      ],
      { cancelable: true, onDismiss: () => resolve(false) },
    );
  });
}
