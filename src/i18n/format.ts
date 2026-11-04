import { reminderHourMinute } from "@/domain/reminder";

import i18n, { getCurrentLocale, type ResolvedLocale } from "./index";

/**
 * Locale-aware formatting for anything shown to the player. Every function
 * takes the locale as an optional last argument so tests can pin it; app code
 * leaves it off and gets the device's current locale.
 */
type FormatLocale = Pick<ResolvedLocale, "formatTag" | "uses24HourClock">;

/**
 * A time of day given as minutes after midnight, in the player's clock style:
 * "9:00 AM" for en-US, "09:00" for de-DE. Follows the device's 24-hour switch
 * when it is known, using h23 rather than `hour12: false`, which renders
 * midnight as "24:00" in some locales.
 */
export function formatClockTime(
  timeMinutes: number,
  locale: FormatLocale = getCurrentLocale(),
): string {
  const [hour, minute] = reminderHourMinute(timeMinutes);
  return new Intl.DateTimeFormat(locale.formatTag, {
    hour: "numeric",
    minute: "2-digit",
    ...(locale.uses24HourClock == null
      ? {}
      : { hourCycle: locale.uses24HourClock ? "h23" : "h12" }),
  }).format(new Date(2000, 0, 1, hour, minute));
}

/**
 * A "YYYY-MM-DD" calendar key as a readable date: "Nov 4, 2026", "4. Nov.
 * 2026", "2026年11月4日". The key itself must stay ISO wherever it is stored or
 * put in a link; this is only for display.
 */
export function formatDateKey(dateKey: string, locale: FormatLocale = getCurrentLocale()): string {
  const [year, month, day] = dateKey.split("-").map(Number);
  return new Intl.DateTimeFormat(locale.formatTag, {
    year: "numeric",
    month: "short",
    day: "numeric",
  }).format(new Date(year, month - 1, day));
}

/**
 * A whole-number percentage (0-100) with the locale's own sign placement:
 * "62%" in English, "62 %" in German and French.
 */
export function formatPercent(percent: number, locale: FormatLocale = getCurrentLocale()): string {
  return new Intl.NumberFormat(locale.formatTag, {
    style: "percent",
    maximumFractionDigits: 0,
  }).format(percent / 100);
}

/** A count with the locale's digit grouping: "1,000", "1.000", "1 000". */
export function formatNumber(value: number, locale: FormatLocale = getCurrentLocale()): string {
  return new Intl.NumberFormat(locale.formatTag).format(value);
}

/**
 * A duration as words for screen readers: "4 minutes 32 seconds". The visible
 * "04:32" is read as a clock time ("four thirty-two") or digit by digit, with no
 * unit. Zero parts are left out, except that no time at all reads "0 seconds".
 */
export function formatSpokenDuration(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const hours = Math.floor(safe / 3600);
  const minutes = Math.floor((safe % 3600) / 60);
  const seconds = safe % 60;
  const parts: string[] = [];
  if (hours > 0) {
    parts.push(i18n.t("duration.hours", { count: hours }));
  }
  if (minutes > 0) {
    parts.push(i18n.t("duration.minutes", { count: minutes }));
  }
  if (seconds > 0 || parts.length === 0) {
    parts.push(i18n.t("duration.seconds", { count: seconds }));
  }
  return parts.join(i18n.t("duration.separator"));
}
