import { isGivenCell } from "./board";
import { CELL_COUNT, type CellValue } from "./types";

/**
 * Cooldown between hints, in milliseconds. Stops players from spamming the Hint
 * button (which would trivialize the puzzle) — applies to every reveal, premium
 * included. See docs/HINT_FLOW.md.
 */
export const HINT_COOLDOWN_MS = 30_000;

export type Hint = {
  index: number;
  value: number;
};

/** Choose the first empty non-given cell and its correct value. */
export function findHintCell(values: CellValue[], givens: string, solution: string): Hint | null {
  for (let i = 0; i < CELL_COUNT; i++) {
    if (values[i] == null && !isGivenCell(givens, i)) {
      return { index: i, value: Number(solution[i]) };
    }
  }
  return null;
}
