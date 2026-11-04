import type { CellValue, NoteMask } from "./types";

import i18n from "@/i18n";

import { hasNote } from "./notes";
import { BOARD_SIZE } from "./types";

const NOTE_NUMBERS = [1, 2, 3, 4, 5, 6, 7, 8, 9] as const;

export type CellDescriptionInput = {
  index: number;
  value: CellValue;
  notes: NoteMask;
  isGiven: boolean;
  isHint: boolean;
  /**
   * A duplicate in its row, column or box, or a wrong number. "Conflict" rather
   * than "mistake": a correct number is flagged too when a wrong copy of it sits
   * in the same row, so calling it a mistake would be untrue. Clues never are.
   */
  isConflict: boolean;
};

/**
 * What a screen reader says for one board cell, position first so it is quick
 * to hear 81 times. Shared by the cell's own label (touch exploration) and the
 * keyboard-navigation announcement, so the two always describe a cell the same
 * way. Each case is one whole message, so translations can reorder freely.
 */
export function describeCell({
  index,
  value,
  notes,
  isGiven,
  isHint,
  isConflict,
}: CellDescriptionInput): string {
  const position = {
    row: Math.floor(index / BOARD_SIZE) + 1,
    column: (index % BOARD_SIZE) + 1,
  };
  if (value == null) {
    const noteValues = NOTE_NUMBERS.filter((n) => hasNote(notes, n));
    if (noteValues.length === 0) {
      return i18n.t("cell.empty", position);
    }
    return i18n.t("cell.notes", {
      ...position,
      notes: noteValues.join(i18n.t("cell.noteSeparator")),
    });
  }
  if (isGiven) {
    return i18n.t("cell.clue", { ...position, value });
  }
  if (isHint) {
    return i18n.t(isConflict ? "cell.hintConflict" : "cell.hint", { ...position, value });
  }
  return i18n.t(isConflict ? "cell.valueConflict" : "cell.value", { ...position, value });
}
