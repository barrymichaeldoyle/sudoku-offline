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
  common: {
    unknownDate: "Unknown date",
  },
  share: {
    headingPuzzle: "Sudoku · {{difficulty}}",
    headingDaily: "Sudoku Daily Puzzle · {{date}}",
    headingChallenge: "Sudoku Daily Challenge · {{date}}",
    mistakes_one: "{{count}} mistake",
    mistakes_other: "{{count}} mistakes",
    hints_one: "{{count}} hint",
    hints_other: "{{count}} hints",
    // "day" stays singular in English: it is a compound modifier, "5-day streak".
    streak_one: "{{count}}-day streak",
    streak_other: "{{count}}-day streak",
    ctaBeat: "Think you can beat it? Tap to play the same puzzle:",
    ctaPlay: "Tap to play this exact puzzle:",
    sheetTitle: "My Sudoku result",
    dialogTitle: "Share your result",
  },
  /** Verdict comparing a run to the challenge it was started from. */
  challenge: {
    beatTime: "You beat their time by {{delta}}!",
    tieTime: "Dead heat with their {{time}}.",
    slowerTime: "{{delta}} behind their {{time}}. Run it back!",
    fewerMistakes: "Fewer mistakes than them.",
    tieMistakes_one: "Matched their {{count}} mistake.",
    tieMistakes_other: "Matched their {{count}} mistakes.",
    moreMistakes: "They had {{theirs}}, you had {{yours}}. Run it back!",
  },
  notifications: {
    /** Shown by Android in the app's notification settings. */
    channelName: "Daily reminders",
    dailyTitle: "Today's Daily Puzzle is ready",
    dailyBody: "Keep your daily streak going.",
    streakTitle_one: "Your streak ends at midnight",
    streakTitle_other: "Your {{count}}-day streak ends at midnight",
    streakBody: "Finish today's Daily Puzzle to keep it going.",
  },
  /** Screen-reader description of one board cell. Position comes first. */
  cell: {
    empty: "Row {{row}}, column {{column}}, empty",
    notes: "Row {{row}}, column {{column}}, notes {{notes}}",
    /** Joins the note numbers in `notes`: "1, 2, 3". */
    noteSeparator: ", ",
    value: "Row {{row}}, column {{column}}, {{value}}",
    valueConflict: "Row {{row}}, column {{column}}, {{value}}, conflict",
    clue: "Row {{row}}, column {{column}}, {{value}}, clue",
    hint: "Row {{row}}, column {{column}}, {{value}}, hint",
    hintConflict: "Row {{row}}, column {{column}}, {{value}}, hint, conflict",
  },
  /** Screen-reader announcements for changes on the board. */
  board: {
    digitLocked: "{{digit}} is locked, all nine are placed",
    hintRevealed: "Hint revealed {{value}} in row {{row}}, column {{column}}",
  },
} as const;

type DeepString<T> = { readonly [K in keyof T]: T[K] extends string ? string : DeepString<T[K]> };

/** The shape every translation must match exactly. */
export type Catalog = DeepString<typeof en>;
