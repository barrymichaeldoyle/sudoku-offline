import type { DailyTrack } from "@/domain/daily";
import type { Difficulty } from "@/domain/sudoku/types";

import { buildShareLink } from "@/domain/shareLink";
import { difficultyLabel } from "@/domain/sudoku/difficultyPresentation";
import { formatDuration } from "@/domain/time";
import i18n from "@/i18n";
import { formatDateKey } from "@/i18n/format";

export type ShareResultInput = {
  difficulty: Difficulty;
  /** Used to build a deep link back to this exact puzzle (non-daily games). */
  puzzleId: string;
  elapsedSeconds: number;
  mistakes: number;
  hintsUsed: number;
  /** When false, time is omitted from the share line (timer setting off). */
  showTimer?: boolean;
  /** When false, mistakes are omitted from the share line (mistake counter off). */
  showMistakes?: boolean;
  /** Set when the completed game was a daily; `kind` picks the heading/streak. */
  daily?: { kind: DailyTrack; dateKey: string; streak: number } | null;
};

/**
 * Build the user-facing result text shared from the completion screen. Pure so
 * it can be unit-tested and reused by any share surface.
 *
 * The call-to-action is a Universal Link to the *exact same puzzle* (carrying
 * the sharer's time/mistakes as a target to beat), not a bare store link: an
 * installed recipient lands straight on the puzzle, and everyone else hits the
 * web landing page which routes them to the App Store. So every share doubles as
 * both a challenge and free download marketing.
 */
export function formatShareText(input: ShareResultInput): string {
  const {
    difficulty,
    puzzleId,
    elapsedSeconds,
    mistakes,
    hintsUsed,
    showTimer = true,
    showMistakes = true,
    daily,
  } = input;

  let heading: string;
  if (daily?.kind === "challenge") {
    // The heading gets a readable date; the link below keeps the ISO key.
    heading = i18n.t("share.headingChallenge", { date: formatDateKey(daily.dateKey) });
  } else if (daily) {
    heading = i18n.t("share.headingDaily", { date: formatDateKey(daily.dateKey) });
  } else {
    heading = i18n.t("share.headingPuzzle", { difficulty: difficultyLabel(difficulty) });
  }

  const statParts: string[] = [];
  if (showTimer) {
    statParts.push(`⏱ ${formatDuration(elapsedSeconds)}`);
  }
  if (showMistakes) {
    statParts.push(`❌ ${i18n.t("share.mistakes", { count: mistakes })}`);
  }
  statParts.push(`💡 ${i18n.t("share.hints", { count: hintsUsed })}`);

  const lines = [heading, statParts.join(" · ")];
  // Only the normal daily has a streak.
  if (daily?.kind === "daily" && daily.streak > 0) {
    lines.push(`🔥 ${i18n.t("share.streak", { count: daily.streak })}`);
  }

  const link = buildShareLink({
    kind: daily ? daily.kind : "puzzle",
    ref: daily ? daily.dateKey : puzzleId,
    difficulty: daily ? null : difficulty,
    timeSeconds: showTimer ? elapsedSeconds : null,
    mistakes: showMistakes ? mistakes : null,
  });
  // "Beat it" only makes sense when there's a visible stat to beat; otherwise
  // it's a plain invitation to play the same grid.
  const cta = showTimer || showMistakes ? i18n.t("share.ctaBeat") : i18n.t("share.ctaPlay");

  return [lines.join("\n"), `${cta}\n${link}`].join("\n\n");
}
