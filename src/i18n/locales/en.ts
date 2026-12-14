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
    goBack: "Go back",
    loading: "Loading…",
    cancel: "Cancel",
    retry: "Retry",
    tryAgain: "Please try again.",
    /** Joins the parts of a compact status line: "62% · 03:21 · 1 mistake". */
    dotSeparator: " · ",
  },
  /** Spoken durations for screen readers, which read "04:32" as a clock time. */
  duration: {
    hours_one: "{{count}} hour",
    hours_other: "{{count}} hours",
    minutes_one: "{{count}} minute",
    minutes_other: "{{count}} minutes",
    seconds_one: "{{count}} second",
    seconds_other: "{{count}} seconds",
    /** Joins the parts: "4 minutes 32 seconds". Japanese uses none. */
    separator: " ",
  },
  /** Joins items read aloud as a list: "Easy, Nov 4, 12 minutes". */
  listSeparator: ", ",
  numberPad: {
    number: "Number {{number}}",
    remaining_one: "Number {{number}}, {{count}} remaining",
    remaining_other: "Number {{number}}, {{count}} remaining",
    /** Screen-reader hint in number-first mode, where a number is picked first. */
    placeHint: "Then tap cells to place it",
  },
  controls: {
    undo: "Undo",
    redo: "Redo",
    erase: "Erase",
    notes: "Notes",
    hint: "Hint",
    /** Visible label while hints are cooling down. */
    hintCooldown: "Hint {{seconds}}s",
    hintCooldownHint_one: "Available in {{count}} second",
    hintCooldownHint_other: "Available in {{count}} seconds",
    /** Screen-reader hint in number-first mode, where Erase is armed first. */
    eraseHint: "Then tap cells to erase them",
  },
  inputMode: {
    cell: "Cell-first",
    number: "Number-first",
    label: "Input mode: {{mode}}",
    switchHint: "Switches to {{mode}}",
  },
  recent: {
    title: "Recent games",
    filter: "Filter",
    filterAll: "All",
    filterDaily: "Daily puzzles",
    filterLabel: "Filter recent games",
    filterHint: "Opens a menu of filters",
    loading: "Loading recent games…",
    loadError: "Couldn't load recent games",
    retryHint: "Loads your recent games again",
    // "Completed" matters: an unfinished game in this category may still exist.
    empty: "No completed games yet",
    emptyFiltered: "No completed games in {{filter}} yet",
    showAll: "Show all games",
    showMore: "Show more",
    showMoreLabel: "Show more recent games",
    mistakes_one: "{{count}} mistake",
    mistakes_other: "{{count}} mistakes",
    hints_one: "{{count}} hint",
    hints_other: "{{count}} hints",
    /** Shown on a row whose board was replaced by a later run of the same puzzle. */
    summaryOnly: "Previous run · summary only",
    rowLabel: "{{title}}, {{details}}",
    rowLabelSummaryOnly: "{{title}}, {{details}}, previous run, summary only",
    rowHint: "Opens this result",
  },
  home: {
    title: "Sudoku",
    tagline: "Classic puzzles · Works offline",
    loadError: "Couldn't load your saved games",
    retryHint: "Loads your saved games again",
    loadingGames: "Loading your games…",
    dailySubtitle: "Today's puzzle",
    challengeSubtitle: "A tougher grid",
    puzzlesHeading: "Puzzles",
    stats: "Stats",
    settings: "Settings",
    /** What each difficulty is like. Kept factual: every pack is graded by technique. */
    difficultyHint: {
      easy: "Many clues, simple steps",
      medium: "Fewer clues, simple steps",
      hard: "Needs more than simple steps",
      expert: "Fewer clues than Hard",
      extreme: "The fewest clues",
    },
    resume: "Resume · {{detail}}",
    mistakes_one: "{{count}} mistake",
    mistakes_other: "{{count}} mistakes",
    newButton: "New",
    newGameLabel: "Start a new {{difficulty}} game",
    resumeHint: "Resumes your game",
    startHint: "Starts a new game",
    /** The unit beside the streak count on the Daily Puzzle card. */
    streakUnit_one: "day",
    streakUnit_other: "days",
    solved: "Solved",
    viewResult: "View result",
    doneForToday: "Done for today",
    footerWithTime: "{{time}} · {{status}}",
    keepStreak: "Keep your streak going",
    // Facts read by a screen reader for a daily card, joined as a list.
    extremeDifficulty: "extreme difficulty",
    completedToday: "completed today",
    percentComplete: "{{percent}} complete",
    notStarted: "not started",
    streak_one: "{{count}}-day streak",
    streak_other: "{{count}}-day streak",
    viewResultHint: "Opens today's result",
    dailyResumeHint: "Resumes today's puzzle",
    dailyStartHint: "Starts today's puzzle",
    openError: "Couldn't open puzzle",
    startError: "Couldn't start puzzle",
    newGameTitle: "Start a new game?",
    newGameBody:
      "Your current {{difficulty}} game will be abandoned. This won't affect your stats.",
    startNew: "Start new",
  },
  game: {
    statDifficulty: "Difficulty",
    statDaily: "Daily",
    statTime: "Time",
    statMistakes: "Mistakes",
    pause: "Pause game",
    resume: "Resume game",
    pauseUnavailableHint: "Unavailable while a hint is open",
    progress: "Progress",
    restartButton: "Restart",
    restartLabel: "Restart puzzle",
    restartTitle: "Restart puzzle?",
    restartCompletedTitle: "Restart this puzzle?",
    restartBody:
      "This clears your numbers, notes, and mistakes, and starts the puzzle over. This can't be undone.",
    restartCompletedBody:
      "This starts the puzzle over. Your result stays in your stats, but you won't be able to view this solved board again.",
    keepTime: "Keep my time",
    keepTimeOnRestart: "Keep my time on restart",
    keepTimeDescription:
      "Carry over the time you've already spent instead of resetting to {{zero}}.",
    restart: "Restart",
    cancelRestartHint: "Keeps playing this puzzle",
    incorrectTitle: "Not quite right",
    incorrectBodyChecking:
      "The board's full, but some cells don't match the solution. They're highlighted in red.",
    incorrectBody: "The board's full, but it doesn't match the solution yet.",
    showMistakes: "Show my mistakes",
    showMistakesHint: "Turns on mistake checking so wrong cells are highlighted",
    showMistakesNote: "Turns on mistake checking. You can turn it off again in Settings.",
    keepTrying: "Keep trying",
    paused: "Paused",
    progressSaved: "Your progress is saved",
    resumeButton: "Resume",
    settingsButton: "Settings",
    hintTitle: "Need a hint?",
    hintConfirmBody: "This fills one empty cell with the correct number and locks it.",
    revealHint: "Reveal hint",
    notNow: "Not now",
    closeHintPromptHint: "Closes the hint prompt",
    hintAdBody: "Watch an ad to fill one empty cell with the correct number and lock it.",
    watchAd: "Watch ad",
    watchAdHint: "Plays a video ad, then reveals a hint",
    puzzleComplete: "Puzzle complete",
    viewResults: "View results",
    viewBoard: "View board",
    viewBoardHint: "Hides this card so you can see the finished board",
    shareResult: "Share result",
    newGame: "New game",
    newGameHint: "Starts another {{difficulty}} puzzle",
    resumeNext: "Resume {{difficulty}} · {{percent}}",
    resumeNextLabel: "Resume your {{difficulty}} game, {{percent}} complete",
    backToHome: "Back to home",
    streak_one: "{{count}}-day streak",
    streak_other: "{{count}}-day streak",
    reminderPromptTitle: "Want a daily reminder?",
    reminderPromptBody:
      "Get a reminder to finish the Daily Puzzle each day and keep your streak going.",
    turnOnReminder: "Turn on reminder",
    summaryMistakes: "Mistakes: {{count}}",
    summaryHints: "Hints: {{count}}",
    mistakesSpoken_one: "{{count}} mistake",
    mistakesSpoken_other: "{{count}} mistakes",
    hintsSpoken_one: "{{count}} hint",
    hintsSpoken_other: "{{count}} hints",
  },
  stats: {
    title: "Stats",
    loadError: "Couldn't load your stats",
    emptyTitle: "No completed puzzles yet",
    emptyWithTimer:
      "Finish a puzzle to start tracking your times. Finish the Daily Puzzle each day to build a streak.",
    emptyNoTimer: "Finish the Daily Puzzle each day to build a streak.",
    puzzlesHeading: "Puzzles",
    completed: "Completed",
    mistakeFree: "Mistake-free",
    mistakeFreeShare: "{{percent}} of completed",
    timePlayed: "Time played",
    byDifficulty: "By difficulty",
    dailyHeading: "Daily puzzles",
    currentStreak: "Current streak",
    longestStreak: "Longest streak",
    /** Follows the count on a meter row ("12 done"); plural for French and Spanish. */
    done_one: "done",
    done_other: "done",
    doneCount_one: "{{count}} done",
    doneCount_other: "{{count}} done",
    bestAverage: "best {{best}} · avg {{average}}",
    bestAverageSpoken: "best {{best}}, average {{average}}",
    trackNoteDaily: "{{difficulty}} · builds your streak",
    playtimeHoursMinutes: "{{hours}}h {{minutes}}m",
    playtimeMinutes: "{{minutes}}m",
    playtimeUnderMinute: "< 1m",
    playtimeUnderMinuteSpoken: "Less than a minute",
    gamesShown_one: "{{count}} game shown",
    gamesShown_other: "{{count}} games shown",
    gamesShownMore_one: "{{count}} game shown, more available",
    gamesShownMore_other: "{{count}} games shown, more available",
    figure: "{{label}}, {{value}}",
    figureWithHint: "{{label}}, {{value}}, {{hint}}",
  },
  settings: {
    title: "Settings",
    currentGame: "Current game",
    showSolution: "Show solution",
    showSolutionDescription: "Read-only. Your board and stats stay as they are",
    showSolutionHint: "Opens a read-only view of this puzzle's solution",
    sectionTheme: "Theme",
    theme: {
      system: "System",
      light: "Light",
      dark: "Dark",
    },
    /** Spoken name of each theme button. Whole phrases: German adjectives inflect. */
    themeOption: {
      system: "System theme",
      light: "Light theme",
      dark: "Dark theme",
    },
    sectionGameplay: "Gameplay",
    inputModeTitle: "Input mode",
    inputModeDescription: {
      cell: "Tap a cell, then a number to fill it.",
      number: "Tap a number, then the cells to place it in.",
    },
    inputModeOption: {
      cell: "Cell-first input",
      number: "Number-first input",
    },
    group: {
      mistakes: "Mistakes",
      highlights: "Highlights",
      colors: "Number colors",
      notes: "Notes",
      numberPad: "Number pad",
    },
    toggle: {
      progressBarEnabled: {
        label: "Progress bar",
        hint: "Show how much of the board you've filled",
      },
      timerEnabled: {
        label: "Timer",
        hint: "Track elapsed time, pause and resume, and time stats",
      },
      hapticsEnabled: {
        label: "Haptics",
        hint: "Vibration feedback on actions",
      },
      mistakeCheckingEnabled: {
        label: "Mistake checking",
        hint: "Flag wrong numbers in red as you place them",
      },
      mistakeTrackingEnabled: {
        label: "Mistake counter",
        hint: "Count your mistakes and show them in stats",
      },
      highlightPeers: {
        label: "Highlight related cells",
        hint: "Shade the selected cell's row, column, and box",
      },
      highlightSameNumbers: {
        label: "Highlight same numbers",
        hint: "Shade cells matching the selected number",
      },
      colorUserValues: {
        label: "Your numbers",
        hint: "Show numbers you enter in a different color from clues",
      },
      colorHintValues: {
        label: "Hint numbers",
        hint: "Show numbers from hints in a different color from clues",
      },
      autoNoteCleanup: {
        label: "Auto-clear notes",
        hint: "Remove notes a placed number rules out, and block adding them",
      },
      autoCarryNotes: {
        label: "Carry notes",
        hint: "Cell-first only. Your last note copies onto the next cell you tap in the same box and row or column",
      },
      showRemainingCounts: {
        label: "Remaining counts",
        hint: "Show how many of each number are left under the number pad",
      },
      disableCompletedNumbers: {
        label: "Disable completed numbers",
        hint: "Gray out and lock a number once all nine are placed",
      },
    },
    cleanupScope: {
      all: {
        label: "Row, column & box",
        hint: "Clear that number from notes in the same row, column, and box",
      },
      box: {
        label: "Box only",
        hint: "Clear that number from notes in the same 3×3 box only",
      },
    },
    cleanupScopeLabel: "Auto-clear scope: {{scope}}",
    sectionReminders: "Reminders",
    reminderTitle: "Daily Puzzle reminder",
    reminderDescription:
      "A reminder to finish today's Daily Puzzle, and another in the evening if your streak is at risk",
    reminderTime: "Reminder time",
    remindAt: "Remind me at {{time}}",
    sectionPurchases: "Ads & purchases",
    adsRemoved: "Ads removed",
    adsRemovedDescription: "No ads, and hints no longer need an ad. Thanks for your support.",
    instantHints: "Instant hints",
    instantHintsDescription: "Reveal hints immediately without a confirmation prompt",
    purchaseDescription: "One-time purchase. Removes all ads, and hints no longer need an ad.",
    restore: "Restore purchases",
    restoring: "Restoring…",
    sectionHelp: "Help",
    helpLink: "Help & about",
    helpDescription: "How to play, support, privacy, and app information",
    sectionData: "Data",
    resetStats: "Reset stats",
    resetting: "Resetting…",
    resetDescription: "Clears all your stats, game history, and daily streak",
    notificationsOffTitle: "Notifications are off",
    notificationsOffBody:
      "To get a daily reminder, turn on notifications for Sudoku in your device settings.",
    reminderError: "Couldn't enable reminders",
    resetTitle: "Reset stats?",
    resetBody: "This permanently clears your completed games, daily progress, and streak.",
    reset: "Reset",
    resetError: "Couldn't reset stats",
    restoredTitle: "Purchases restored",
    restoredBody: "Ads are removed. Thanks for your support.",
    nothingToRestoreTitle: "Nothing to restore",
    nothingToRestoreBody: "We couldn't find a previous purchase to restore.",
    restoreError: "Couldn't restore purchases",
  },
  onboarding: {
    welcome: "Welcome to Sudoku",
    question: "How would you like to play?",
    changeLater: "You can change everything later in Settings.",
    minimalTitle: "Minimal",
    minimalDescription: "No timer, mistake checking, or highlights.",
    fullTitle: "Everything on",
    fullDescription: "Timer, mistake checking, and highlights are on.",
  },
  solution: {
    title: "Solution",
    explainer:
      "Bold numbers are the clues the puzzle started with. Viewing the solution doesn't change your board, stats, or streak.",
    notOpen: "This puzzle is no longer open.",
  },
  help: {
    title: "Help & about",
    howToPlay: "How to play",
    getHelp: "Get help",
    about: "About",
    fillTitle: "Fill the grid",
    fillBody: "Every row, column, and 3×3 box must contain the numbers 1 to 9 exactly once.",
    notesTitle: "Use notes",
    notesBody:
      "Turn on Notes to pencil possible numbers into an empty cell. Notes never count as answers.",
    inputTitle: "Choose your input style",
    inputBody:
      "In cell-first mode, tap a cell, then a number. In number-first mode, tap a number, then one or more cells.",
    hintsTitle: "Hints and mistakes",
    hintsBody:
      "A hint fills one empty cell with the correct number and locks it. Mistake checking and the mistake counter can be turned on and off separately in Settings.",
    supportTitle: "Support and FAQs",
    supportDescription: "Troubleshooting and ways to get in touch",
    privacyTitle: "Privacy policy",
    privacyDescription: "What the app stores and how it is used",
    /** The link's hint: its description, then what tapping does. */
    linkHint: "{{description}}. Opens in your browser.",
    appName: "Offline Sudoku",
    aboutBody:
      "Core puzzles and progress stay available without an internet connection. No account is required.",
    version: "Version {{version}}",
    versionUnknown: "Unknown",
  },
  /** The web page a shared link opens for someone without the app. */
  landing: {
    loading: "Loading puzzle…",
    heading: "You've been challenged to a Sudoku",
    body: "Get Offline Sudoku to play this exact puzzle and try to beat their run.",
    getApp: "Get it on the App Store",
    openApp: "Already have the app? Open it",
  },
  ads: {
    sponsored: "Sponsored",
    removeAds: "Remove ads",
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
    beatThisRun: "Beat this run",
    targetTime: "Time to beat: {{time}}",
    targetMistakes_one: "{{count}} mistake to beat",
    targetMistakes_other: "{{count}} mistakes to beat",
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
    notesOn: "Notes on",
    notesOff: "Notes off",
    noteRuledOut: "{{digit}} is already placed in this row, column, or box",
  },
} as const;

type DeepString<T> = { readonly [K in keyof T]: T[K] extends string ? string : DeepString<T[K]> };

/** The shape every translation must match exactly. */
export type Catalog = DeepString<typeof en>;
