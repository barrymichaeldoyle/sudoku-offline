import { isGivenCell } from "@/domain/sudoku/board";
import { BOARD_SIZE, type CellValue } from "@/domain/sudoku/types";
import { View } from "@/tw";

import { MajorGridLines } from "./SudokuBoard";
import { SudokuCell } from "./SudokuCell";

const ROWS = Array.from({ length: BOARD_SIZE }, (_, i) => i);

const NO_OP = () => {};

/**
 * Read-only grid of a puzzle's full solution, drawn with the live board's cells.
 * Clues stay bold; every other cell shows its solved digit. Cells are read-only,
 * so screen readers hear the numbers rather than 81 buttons that do nothing.
 */
export function SolutionBoard({ givens, solution }: { givens: string; solution: string }) {
  return (
    <View className="border-grid-major bg-cell aspect-square w-full overflow-hidden rounded-2xl border-2">
      {ROWS.map((row) => (
        <View key={row} className="flex-1 flex-row">
          {ROWS.map((col) => {
            const index = row * BOARD_SIZE + col;
            const value: CellValue = Number(solution[index]);
            return (
              <SudokuCell
                key={index}
                index={index}
                value={value}
                notes={0}
                isGiven={isGivenCell(givens, index)}
                isHint={false}
                colorUserValues={false}
                colorHintValues={false}
                isSelected={false}
                isPeer={false}
                isSameValue={false}
                isConflict={false}
                flashNonce={null}
                onPress={NO_OP}
                readOnly
              />
            );
          })}
        </View>
      ))}
      <MajorGridLines />
    </View>
  );
}
