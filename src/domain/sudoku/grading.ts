/**
 * Human-technique solver for 9x9 sudoku. It only makes logical deductions, never
 * guesses, so "solvable with rating N" means a player who knows techniques up to
 * rating N can finish the puzzle without trying numbers.
 *
 * Ratings:
 *   1 — singles (naked and hidden)
 *   2 — locked candidates (pointing and claiming), naked and hidden pairs
 *   3 — naked and hidden triples
 *   4 — X-wing
 *
 * This file is self-contained on purpose: scripts/generate-puzzles.mjs imports it
 * directly through Node's native TypeScript support, so it must not use path
 * aliases or extensionless relative imports.
 */

export type LogicGrade = {
  /** True when the grid was filled using only techniques up to `maxRating`. */
  solved: boolean;
  /** Hardest technique rating the solve needed (0 when the givens were already complete). */
  rating: number;
};

type SolverState = {
  /** Placed digit per cell (1-9), or 0 when empty. */
  vals: Uint8Array;
  /** Candidate bitmask per cell: digit `d` is bit `d - 1`. Zero for filled cells. */
  cand: Uint16Array;
  /** Set when the deductions reach an impossible position (only for invalid input). */
  bad: boolean;
};

const ALL_DIGITS = 0x1ff;

const ROWS: number[][] = Array.from({ length: 9 }, (_, r) =>
  Array.from({ length: 9 }, (_, c) => r * 9 + c),
);
const COLS: number[][] = Array.from({ length: 9 }, (_, c) =>
  Array.from({ length: 9 }, (_, r) => r * 9 + c),
);
const BOXES: number[][] = Array.from({ length: 9 }, (_, b) => {
  const r0 = Math.floor(b / 3) * 3;
  const c0 = (b % 3) * 3;
  const cells: number[] = [];
  for (let dr = 0; dr < 3; dr++) {
    for (let dc = 0; dc < 3; dc++) {
      cells.push((r0 + dr) * 9 + c0 + dc);
    }
  }
  return cells;
});
const UNITS: number[][] = [...ROWS, ...COLS, ...BOXES];

const BOX_OF = new Uint8Array(81);
for (let i = 0; i < 81; i++) {
  BOX_OF[i] = Math.floor(Math.floor(i / 9) / 3) * 3 + Math.floor((i % 9) / 3);
}

const PEERS: number[][] = Array.from({ length: 81 }, (_, i) => {
  const peers = new Set<number>();
  for (const unit of UNITS) {
    if (unit.includes(i)) {
      for (const j of unit) {
        if (j !== i) {
          peers.add(j);
        }
      }
    }
  }
  return [...peers];
});

function popcount(mask: number): number {
  let n = 0;
  for (let m = mask; m !== 0; m &= m - 1) {
    n++;
  }
  return n;
}

/** The digit (1-9) of a mask with exactly one bit set. */
function digitOf(mask: number): number {
  return 32 - Math.clz32(mask);
}

function* combinations<T>(items: readonly T[], k: number, start = 0): Generator<T[]> {
  if (k === 0) {
    yield [];
    return;
  }
  for (let i = start; i <= items.length - k; i++) {
    for (const rest of combinations(items, k - 1, i + 1)) {
      yield [items[i], ...rest];
    }
  }
}

function place(state: SolverState, index: number, digit: number): void {
  state.vals[index] = digit;
  state.cand[index] = 0;
  const bit = 1 << (digit - 1);
  for (const peer of PEERS[index]) {
    state.cand[peer] &= ~bit;
  }
}

/** Remove `digit` (as a bit) from an empty cell. Returns true if it changed. */
function eliminate(state: SolverState, index: number, bit: number): boolean {
  if (state.vals[index] !== 0 || (state.cand[index] & bit) === 0) {
    return false;
  }
  state.cand[index] &= ~bit;
  return true;
}

function nakedSingles(state: SolverState): boolean {
  let changed = false;
  for (let i = 0; i < 81; i++) {
    if (state.vals[i] === 0 && popcount(state.cand[i]) === 1) {
      place(state, i, digitOf(state.cand[i]));
      changed = true;
    }
  }
  return changed;
}

function hiddenSingles(state: SolverState): boolean {
  let changed = false;
  for (const unit of UNITS) {
    for (let digit = 1; digit <= 9; digit++) {
      const bit = 1 << (digit - 1);
      let placed = false;
      let count = 0;
      let where = -1;
      for (const i of unit) {
        if (state.vals[i] === digit) {
          placed = true;
          break;
        }
        if (state.vals[i] === 0 && (state.cand[i] & bit) !== 0) {
          count++;
          where = i;
        }
      }
      if (placed) {
        continue;
      }
      if (count === 0) {
        state.bad = true;
        return changed;
      }
      if (count === 1) {
        place(state, where, digit);
        changed = true;
      }
    }
  }
  return changed;
}

/**
 * Pointing and claiming: when a digit's candidates in a box all sit in one row
 * (or column), eliminate it from the rest of that row (or column), and the
 * reverse for a row or column whose candidates all sit in one box.
 */
function lockedCandidates(state: SolverState): boolean {
  let changed = false;
  for (let box = 0; box < 9; box++) {
    const cells = BOXES[box];
    for (let digit = 1; digit <= 9; digit++) {
      const bit = 1 << (digit - 1);
      const spots = cells.filter((i) => state.vals[i] === 0 && (state.cand[i] & bit) !== 0);
      if (spots.length < 2) {
        continue;
      }
      const row = Math.floor(spots[0] / 9);
      if (spots.every((i) => Math.floor(i / 9) === row)) {
        for (const i of ROWS[row]) {
          if (BOX_OF[i] !== box && eliminate(state, i, bit)) {
            changed = true;
          }
        }
      }
      const col = spots[0] % 9;
      if (spots.every((i) => i % 9 === col)) {
        for (const i of COLS[col]) {
          if (BOX_OF[i] !== box && eliminate(state, i, bit)) {
            changed = true;
          }
        }
      }
    }
  }
  for (const line of [...ROWS, ...COLS]) {
    for (let digit = 1; digit <= 9; digit++) {
      const bit = 1 << (digit - 1);
      const spots = line.filter((i) => state.vals[i] === 0 && (state.cand[i] & bit) !== 0);
      if (spots.length < 2) {
        continue;
      }
      const box = BOX_OF[spots[0]];
      if (spots.every((i) => BOX_OF[i] === box)) {
        for (const i of BOXES[box]) {
          if (!line.includes(i) && eliminate(state, i, bit)) {
            changed = true;
          }
        }
      }
    }
  }
  return changed;
}

/** Naked subset: `k` empty cells whose candidates together hold exactly `k` digits. */
function nakedSubsets(state: SolverState, k: number): boolean {
  let changed = false;
  for (const unit of UNITS) {
    const cells = unit.filter(
      (i) => state.vals[i] === 0 && popcount(state.cand[i]) >= 2 && popcount(state.cand[i]) <= k,
    );
    if (cells.length < k) {
      continue;
    }
    for (const combo of combinations(cells, k)) {
      let union = 0;
      for (const i of combo) {
        union |= state.cand[i];
      }
      if (popcount(union) !== k) {
        continue;
      }
      for (const i of unit) {
        if (state.vals[i] === 0 && !combo.includes(i) && (state.cand[i] & union) !== 0) {
          state.cand[i] &= ~union;
          changed = true;
        }
      }
    }
  }
  return changed;
}

/** Hidden subset: `k` digits that can only go in `k` cells of a unit. */
function hiddenSubsets(state: SolverState, k: number): boolean {
  let changed = false;
  for (const unit of UNITS) {
    const placedMask = unit.reduce(
      (mask, i) => mask | (state.vals[i] ? 1 << (state.vals[i] - 1) : 0),
      0,
    );
    const digits: number[] = [];
    for (let digit = 1; digit <= 9; digit++) {
      if ((placedMask & (1 << (digit - 1))) === 0) {
        digits.push(digit);
      }
    }
    if (digits.length < k) {
      continue;
    }
    for (const combo of combinations(digits, k)) {
      let comboMask = 0;
      for (const digit of combo) {
        comboMask |= 1 << (digit - 1);
      }
      const cells = unit.filter((i) => state.vals[i] === 0 && (state.cand[i] & comboMask) !== 0);
      if (cells.length !== k) {
        continue;
      }
      for (const i of cells) {
        const before = state.cand[i];
        state.cand[i] &= comboMask;
        if (state.cand[i] !== before) {
          changed = true;
        }
      }
    }
  }
  return changed;
}

/**
 * X-wing: a digit that sits in exactly two cells of each of two rows, in the same
 * two columns, can be removed from those columns everywhere else (and the same
 * with rows and columns swapped).
 */
function xWing(state: SolverState): boolean {
  let changed = false;
  for (let digit = 1; digit <= 9; digit++) {
    const bit = 1 << (digit - 1);
    for (const byRows of [true, false]) {
      const pairs: (number[] | null)[] = [];
      for (let line = 0; line < 9; line++) {
        const positions: number[] = [];
        for (let pos = 0; pos < 9; pos++) {
          const i = byRows ? line * 9 + pos : pos * 9 + line;
          if (state.vals[i] === 0 && (state.cand[i] & bit) !== 0) {
            positions.push(pos);
          }
        }
        pairs.push(positions.length === 2 ? positions : null);
      }
      for (let a = 0; a < 9; a++) {
        for (let b = a + 1; b < 9; b++) {
          const pa = pairs[a];
          const pb = pairs[b];
          if (!pa || !pb || pa[0] !== pb[0] || pa[1] !== pb[1]) {
            continue;
          }
          for (const pos of pa) {
            for (let line = 0; line < 9; line++) {
              if (line === a || line === b) {
                continue;
              }
              const i = byRows ? line * 9 + pos : pos * 9 + line;
              if (eliminate(state, i, bit)) {
                changed = true;
              }
            }
          }
        }
      }
    }
  }
  return changed;
}

type Technique = { rating: number; apply: (state: SolverState) => boolean };

/** Ordered easiest first, so each deduction is made with the simplest technique available. */
const TECHNIQUES: readonly Technique[] = [
  { rating: 1, apply: nakedSingles },
  { rating: 1, apply: hiddenSingles },
  { rating: 2, apply: lockedCandidates },
  { rating: 2, apply: (state) => nakedSubsets(state, 2) },
  { rating: 2, apply: (state) => hiddenSubsets(state, 2) },
  { rating: 3, apply: (state) => nakedSubsets(state, 3) },
  { rating: 3, apply: (state) => hiddenSubsets(state, 3) },
  { rating: 4, apply: xWing },
];

function createState(givens: string): SolverState {
  const state: SolverState = {
    vals: new Uint8Array(81),
    cand: new Uint16Array(81).fill(ALL_DIGITS),
    bad: false,
  };
  for (let i = 0; i < 81; i++) {
    const digit = givens.charCodeAt(i) - 48;
    if (digit < 1 || digit > 9) {
      continue;
    }
    for (const peer of PEERS[i]) {
      if (state.vals[peer] === digit) {
        state.bad = true;
      }
    }
    place(state, i, digit);
  }
  return state;
}

/**
 * Solve `givens` (81 chars, "0" or "." for empty) using only logical techniques
 * rated at most `maxRating`. Never guesses: if no allowed technique makes
 * progress, the result is `solved: false`.
 */
export function solveLogically(givens: string, maxRating = 4): LogicGrade {
  const state = createState(givens);
  let rating = 0;
  for (;;) {
    if (state.bad || state.cand.some((mask, i) => state.vals[i] === 0 && mask === 0)) {
      return { solved: false, rating };
    }
    if (state.vals.every((v) => v !== 0)) {
      return { solved: true, rating };
    }
    let progressed = false;
    for (const technique of TECHNIQUES) {
      if (technique.rating > maxRating) {
        break;
      }
      if (technique.apply(state)) {
        rating = Math.max(rating, technique.rating);
        progressed = true;
        break;
      }
    }
    if (!progressed) {
      return { solved: false, rating };
    }
  }
}
