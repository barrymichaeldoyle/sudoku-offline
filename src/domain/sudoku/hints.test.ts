import { parseValuesString } from "./board";
import { findHintCell } from "./hints";

const SOLUTION =
  "534678912672195348198342567859761423426853791713924856961537284287419635345286179";

describe("findHintCell", () => {
  const givens = "0".repeat(81);

  it("returns null when there are no empty non-given cells", () => {
    const values = parseValuesString(SOLUTION);
    expect(findHintCell(values, SOLUTION, SOLUTION)).toBeNull();
  });

  it("reveals the solution value for the chosen cell", () => {
    const values = parseValuesString(SOLUTION);
    values[40] = null; // single empty cell
    const hint = findHintCell(values, givens, SOLUTION);
    expect(hint).toEqual({
      index: 40,
      value: Number(SOLUTION[40]),
    });
  });

  it("reveals the first empty non-given cell", () => {
    const values = parseValuesString("0".repeat(81));
    values[0] = Number(SOLUTION[0]);
    const givensWithFirstCell = `${SOLUTION[0]}${"0".repeat(80)}`;
    const hint = findHintCell(values, givensWithFirstCell, SOLUTION);

    expect(hint).toEqual({
      index: 1,
      value: Number(SOLUTION[1]),
    });
  });
});
