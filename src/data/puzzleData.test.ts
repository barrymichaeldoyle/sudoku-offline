import { solveLogically } from "@/domain/sudoku/grading";
import { validatePuzzle } from "@/domain/sudoku/validation";

import { BUNDLED_PACKS } from "./puzzleData";

// The hardest technique each pack may need (see scripts/generate-puzzles.mjs).
// Packs not listed here only promise a unique solution.
const MAX_RATING_BY_PACK: Record<string, number> = {
  medium: 3,
  hard: 3,
  expert: 4,
  daily: 3,
  challenge: 4,
};

// Packs that must never be solvable by singles alone, so a tier billed as hard
// is not quietly a pack of easy puzzles with fewer clues.
const NON_TRIVIAL_PACKS = ["hard", "expert", "challenge"];

describe("bundled puzzle packs", () => {
  for (const pack of BUNDLED_PACKS) {
    describe(pack.id, () => {
      it("is non-empty", () => {
        expect(pack.puzzles.length).toBeGreaterThan(0);
      });

      it("has unique ids", () => {
        const ids = new Set(pack.puzzles.map((p) => p.id));
        expect(ids.size).toBe(pack.puzzles.length);
      });

      it("contains only valid puzzles", () => {
        const invalid = pack.puzzles
          .map((p) => ({ id: p.id, result: validatePuzzle(p) }))
          .filter((entry) => !entry.result.valid);
        expect(invalid).toEqual([]);
      });
    });
  }

  // Looked up rather than defaulted to an empty pack: a renamed or mistyped id
  // would otherwise make the assertions below pass over nothing.
  const packById = (id: string) => {
    const pack = BUNDLED_PACKS.find((p) => p.id === id);
    if (!pack) {
      throw new Error(`No bundled pack with id "${id}"`);
    }
    return pack;
  };

  it("keeps every rated pack solvable without guessing", () => {
    for (const [id, maxRating] of Object.entries(MAX_RATING_BY_PACK)) {
      const unsolved = packById(id)
        .puzzles.filter((p) => !solveLogically(p.givens, maxRating).solved)
        .map((p) => p.id);
      expect({ pack: id, unsolved }).toEqual({ pack: id, unsolved: [] });
    }
  });

  it("gives every non-trivial pack at least one non-singles technique", () => {
    for (const id of NON_TRIVIAL_PACKS) {
      const singlesOnly = packById(id)
        .puzzles.filter((p) => solveLogically(p.givens, 1).solved)
        .map((p) => p.id);
      expect({ pack: id, singlesOnly }).toEqual({ pack: id, singlesOnly: [] });
    }
  });
});
