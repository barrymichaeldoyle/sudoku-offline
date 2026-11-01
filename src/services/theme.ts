import type { ThemePreference } from "@/domain/settings";

import { Appearance } from "react-native";

/**
 * RN 0.88 narrowed `ColorSchemeName` to "light" | "dark" and moved the override
 * union (which adds "auto") to `ColorSchemeOverride`, which the react-native
 * root does not re-export. Derive it from the setter rather than deep-importing.
 */
type ColorSchemeOverride = Parameters<typeof Appearance.setColorScheme>[0];

/**
 * Map a theme preference to the React Native color scheme override:
 * "system" → "auto" (follow the OS), otherwise the explicit scheme.
 * `react-native-css` tracks `Appearance`, so this drives the `dark:` style
 * variants reactively.
 */
export function colorSchemeForPreference(pref: ThemePreference): ColorSchemeOverride {
  return pref === "system" ? "auto" : pref;
}

/** Apply a theme preference app-wide. */
export function applyThemePreference(pref: ThemePreference): void {
  Appearance.setColorScheme(colorSchemeForPreference(pref));
}
