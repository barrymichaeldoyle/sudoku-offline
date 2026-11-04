import { useEffect } from "react";
import { Platform } from "react-native";

import { announce } from "@/services/announce";

/**
 * Speak `message` each time `active` becomes true. `accessibilityLiveRegion`
 * does this on Android, but it does not exist on iOS, where an error that
 * appears on screen is otherwise silent for VoiceOver users. Android is skipped
 * so the live region and this announcement do not say it twice.
 */
export function useAnnounceWhen(active: boolean, message: string): void {
  useEffect(() => {
    if (active && Platform.OS === "ios") {
      announce(message);
    }
  }, [active, message]);
}
