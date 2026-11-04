import { describeCell, type CellDescriptionInput } from "./cellDescription";
import { noteMaskForNumber } from "./notes";

const cell = (overrides: Partial<CellDescriptionInput>): CellDescriptionInput => ({
  index: 0,
  value: null,
  notes: 0,
  isGiven: false,
  isHint: false,
  isConflict: false,
  ...overrides,
});

describe("describeCell", () => {
  it("puts the position first, counting from 1", () => {
    // Index 30 is the fourth row, fourth column.
    expect(describeCell(cell({ index: 30 }))).toBe("Row 4, column 4, empty");
    expect(describeCell(cell({ index: 80 }))).toBe("Row 9, column 9, empty");
  });

  it("lists notes in order", () => {
    const notes = noteMaskForNumber(7) | noteMaskForNumber(2) | noteMaskForNumber(5);
    expect(describeCell(cell({ notes }))).toBe("Row 1, column 1, notes 2, 5, 7");
  });

  it("names clues as clues, not givens", () => {
    expect(describeCell(cell({ value: 5, isGiven: true }))).toBe("Row 1, column 1, 5, clue");
  });

  it("names hint cells", () => {
    expect(describeCell(cell({ value: 5, isHint: true }))).toBe("Row 1, column 1, 5, hint");
  });

  it("says conflict, never mistake, since a correct number can be flagged", () => {
    expect(describeCell(cell({ value: 3, isConflict: true }))).toBe("Row 1, column 1, 3, conflict");
    expect(describeCell(cell({ value: 3, isHint: true, isConflict: true }))).toBe(
      "Row 1, column 1, 3, hint, conflict",
    );
  });

  it("never reports a conflict on a clue", () => {
    // computeConflicts never flags clues; describing one as conflicting would mislead.
    expect(describeCell(cell({ value: 5, isGiven: true, isConflict: true }))).toBe(
      "Row 1, column 1, 5, clue",
    );
  });

  it("ignores stale notes once a number is placed", () => {
    expect(describeCell(cell({ value: 4, notes: noteMaskForNumber(4) }))).toBe(
      "Row 1, column 1, 4",
    );
  });
});
