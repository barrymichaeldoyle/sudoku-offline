/**
 * English source catalog. Every other language is typed against this shape, so
 * a key missing from a translation is a compile error rather than a blank label.
 *
 * House style for English:
 * - Sentence case for buttons, headings and labels. Product names keep their
 *   capitals: Daily Puzzle, Daily Challenge, Offline Sudoku, and the
 *   difficulty names.
 * - No em dashes, and no soft adjectives ("calm", "gentle", "helpful").
 * - One term per concept: clues (not givens), cells (not squares), numbers
 *   (not values), Restart a puzzle, Resume a game, Reset stats.
 * - Whole sentences with named placeholders. Never glue a translated fragment
 *   to an English one in code: other languages reorder clauses.
 * - Counts use plural keys (`_one`, `_other`) even when English would get away
 *   without, because French treats zero as singular and Japanese has no plural.
 */
export const en = {
  difficulty: {
    easy: "Easy",
    medium: "Medium",
    hard: "Hard",
    expert: "Expert",
    extreme: "Extreme",
  },
  dailyTrack: {
    /** The full product name of each daily track. */
    name: {
      daily: "Daily Puzzle",
      challenge: "Daily Challenge",
    },
    /** Short value under the "Daily" stat label during play. */
    statValue: {
      daily: "Puzzle",
      challenge: "Challenge",
    },
    /** Completion overlay heading. */
    complete: {
      daily: "Daily Puzzle complete",
      challenge: "Daily Challenge complete",
    },
  },
} as const;

type DeepString<T> = { readonly [K in keyof T]: T[K] extends string ? string : DeepString<T[K]> };

/** The shape every translation must match exactly. */
export type Catalog = DeepString<typeof en>;
