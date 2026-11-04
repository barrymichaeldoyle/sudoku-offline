// Must load before any plural is resolved. Imports run before this module's
// body, where i18next is initialised, so its place in the list is safe.
import "./polyfills";
import { getCalendars, getLocales, type Locale } from "expo-localization";
import i18n from "i18next";
import { initReactI18next } from "react-i18next";

import { de } from "./locales/de";
import { en } from "./locales/en";
import { es } from "./locales/es";
import { fr } from "./locales/fr";
import { ja } from "./locales/ja";

/** Languages with a full catalog. English is the source and the fallback. */
export const SUPPORTED_LANGUAGES = ["en", "de", "fr", "es", "ja"] as const;
export type Language = (typeof SUPPORTED_LANGUAGES)[number];

export const resources = {
  en: { translation: en },
  de: { translation: de },
  fr: { translation: fr },
  es: { translation: es },
  ja: { translation: ja },
} as const;

export type ResolvedLocale = {
  /** Which catalog the text comes from. */
  language: Language;
  /**
   * BCP 47 tag for `Intl` formatting. This is the device's own tag for the
   * matched language, so an en-GB player reads English text with day-first
   * dates. When nothing matches, English text keeps the device's region.
   */
  formatTag: string;
  /** The device clock preference, which iOS lets players set apart from region. */
  uses24HourClock: boolean | null;
};

function isSupported(code: string): code is Language {
  return (SUPPORTED_LANGUAGES as readonly string[]).includes(code);
}

/**
 * Pick the first of the player's preferred languages that we have a catalog
 * for, rather than only looking at the first: someone who prefers Italian and
 * then German reads German, not the English fallback.
 */
export function resolveLocale(
  locales: readonly Locale[] = getLocales(),
  uses24HourClock: boolean | null = getCalendars()[0]?.uses24hourClock ?? null,
): ResolvedLocale {
  for (const locale of locales) {
    const code = locale.languageCode?.toLowerCase();
    if (code && isSupported(code)) {
      return { language: code, formatTag: locale.languageTag, uses24HourClock };
    }
  }
  const region = locales[0]?.regionCode;
  return { language: "en", formatTag: region ? `en-${region}` : "en", uses24HourClock };
}

let current: ResolvedLocale = resolveLocale();

/** The locale in effect right now, for `Intl` formatting outside React. */
export function getCurrentLocale(): ResolvedLocale {
  return current;
}

// Resources are bundled, so initialise synchronously (`initAsync: false`): the
// first frame is already translated instead of briefly showing keys.
void i18n.use(initReactI18next).init({
  resources,
  lng: current.language,
  fallbackLng: "en",
  supportedLngs: SUPPORTED_LANGUAGES,
  initAsync: false,
  // React escapes text itself; escaping here would show "&amp;" in labels.
  interpolation: { escapeValue: false },
  returnNull: false,
});

/**
 * Re-read the device locale. iOS restarts the app when the language changes,
 * but Android does not, so this runs whenever the app returns to the
 * foreground. Components using `useTranslation` re-render on the change.
 */
export function refreshLocale(): void {
  const next = resolveLocale();
  const changed =
    next.language !== current.language ||
    next.formatTag !== current.formatTag ||
    next.uses24HourClock !== current.uses24HourClock;
  if (!changed) {
    return;
  }
  const languageChanged = next.language !== current.language;
  current = next;
  if (languageChanged) {
    void i18n.changeLanguage(next.language);
  } else {
    // A format-only change (say, the 24-hour clock toggle) keeps the catalog,
    // so announce it by hand: react-i18next re-renders on this event, and
    // times and dates pick up the new format.
    i18n.emit("languageChanged", next.language);
  }
}

export default i18n;
