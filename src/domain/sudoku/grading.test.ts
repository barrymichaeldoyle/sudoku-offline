import { solveLogically } from "./grading";

// Fixtures taken from the bundled packs. Each one needs its stated rating:
// singles only for the first, locked candidates or pairs for the second, triples
// for the third, and an X-wing for the last.
const SINGLES_ONLY =
  "309100007000052489284067500821000300400030002003000891002580934635410000900003105";
const NEEDS_RATING_2 =
  "069000080800500003000807900080302006054000390600405020006703000900004007070000230";
const NEEDS_RATING_3 =
  "002050070700290300806000002060700003508030706300001020600000907007063001050070600";
const NEEDS_X_WING =
  "000900260501002380000004009000080070109000000720000006010000000008020030030700590";

describe("solveLogically", () => {
  it("solves a singles-only puzzle at rating 1", () => {
    expect(solveLogically(SINGLES_ONLY, 1)).toEqual({ solved: true, rating: 1 });
  });

  it.each([
    [NEEDS_RATING_2, 2],
    [NEEDS_RATING_3, 3],
    [NEEDS_X_WING, 4],
  ])("needs its full rating and no less (fixture %#)", (givens, rating) => {
    expect(solveLogically(givens, rating - 1).solved).toBe(false);
    expect(solveLogically(givens, rating)).toEqual({ solved: true, rating });
  });

  it("never guesses: an empty grid is not solved at any rating", () => {
    expect(solveLogically("0".repeat(81), 4)).toEqual({ solved: false, rating: 0 });
  });

  it("reports unsolved for a grid that breaks the sudoku rules", () => {
    // Two 3s in the first row.
    const invalid = `33${"0".repeat(79)}`;
    expect(solveLogically(invalid, 4).solved).toBe(false);
  });
});
