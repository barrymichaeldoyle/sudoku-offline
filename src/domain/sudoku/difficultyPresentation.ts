import type { DailyTrack } from "@/domain/daily";
import type { Difficulty } from "@/domain/sudoku/types";

import i18n from "@/i18n";

// Labels are functions, not constant maps: a map built at import time would be
// frozen in whatever language the app happened to start in.

/** The translated name of a difficulty: "Hard", "Schwer", "Difficile". */
export function difficultyLabel(difficulty: Difficulty): string {
  return i18n.t(`difficulty.${difficulty}`);
}

/** The full product name of a daily track: "Daily Puzzle", "Daily Challenge". */
export function dailyTrackName(track: DailyTrack): string {
  return i18n.t(`dailyTrack.name.${track}`);
}

/** Short value shown under the "Daily" stat label during play. */
export function dailyTrackStatValue(track: DailyTrack): string {
  return i18n.t(`dailyTrack.statValue.${track}`);
}

/** Completion overlay heading for a finished daily track game. */
export function dailyTrackCompleteHeading(track: DailyTrack): string {
  return i18n.t(`dailyTrack.complete.${track}`);
}

/**
 * Colour cue per difficulty — an evenly-spaced hue ramp
 * (green → gold → orange → red → violet) so adjacent levels stay distinct even
 * at a tiny dot. Shared by Home and Stats so the cue means the same thing
 * everywhere. Always paired with the text label, never the sole indicator
 * (see docs/DESIGN_GUIDELINES.md §15.4). Tokens defined in global.css.
 */
export const DIFFICULTY_DOT: Record<Difficulty, string> = {
  easy: "bg-difficulty-easy",
  medium: "bg-difficulty-medium",
  hard: "bg-difficulty-hard",
  expert: "bg-difficulty-expert",
  extreme: "bg-difficulty-extreme",
};

/**
 * The same colour cue as `DIFFICULTY_DOT`, but as the raw CSS variable name for
 * places that need a literal colour value (SVG fills) instead of a class.
 * Resolve with `useCSSVariable` from `@/tw` so light/dark stays reactive.
 */
export const DIFFICULTY_COLOR_VAR: Record<Difficulty, string> = {
  easy: "--color-difficulty-easy",
  medium: "--color-difficulty-medium",
  hard: "--color-difficulty-hard",
  expert: "--color-difficulty-expert",
  extreme: "--color-difficulty-extreme",
};

/**
 * The two daily tracks borrow the colour of the difficulty they actually are —
 * the Daily Puzzle is a medium grid, the Daily Challenge an extreme one — so the
 * cue carries the same meaning as the New Game list rather than an arbitrary
 * accent.
 */
export const DAILY_TRACK_DIFFICULTY: Record<DailyTrack, Difficulty> = {
  daily: "medium",
  challenge: "extreme",
};

export const DAILY_TRACK_DOT: Record<DailyTrack, string> = {
  daily: DIFFICULTY_DOT[DAILY_TRACK_DIFFICULTY.daily],
  challenge: DIFFICULTY_DOT[DAILY_TRACK_DIFFICULTY.challenge],
};
