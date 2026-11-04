import { DEFAULT_SETTINGS, normalizeSettings, type Settings } from "@/domain/settings";

import { getDatabase, withWriteLock } from "../db/client";

// All settings are stored under a single JSON blob keyed in the settings table.
const SETTINGS_KEY = "app_settings";

/**
 * Marks that the one-time auto-clear scope repair below has run. Kept out of
 * the user-facing settings blob, like the onboarding and reminder flags.
 */
const CLEANUP_SCOPE_REPAIR_KEY = "auto_note_cleanup_scope_repaired";

/**
 * "Box only" auto-clear shipped as the minimal onboarding preset's value, so a
 * player holding it almost certainly never chose it: the preset set it for them,
 * and the control only appears once auto-clear is already on. Clearing the box
 * but leaving the row and column is the half-done case players report as a bug,
 * so move those saves to the standard full scope exactly once. After this runs,
 * picking "Box only" in Settings sticks for good.
 */
async function repairCleanupScope(settings: Settings): Promise<Settings> {
  const db = await getDatabase();
  const done = await db.getFirstAsync<{ value: string }>(
    "SELECT value FROM settings WHERE key = ?",
    CLEANUP_SCOPE_REPAIR_KEY,
  );
  if (done?.value === "true") {
    return settings;
  }
  const repaired: Settings =
    settings.autoNoteCleanupScope === "box"
      ? { ...settings, autoNoteCleanupScope: "all" }
      : settings;
  await withWriteLock(() =>
    db.withExclusiveTransactionAsync(async (txn) => {
      if (repaired !== settings) {
        await txn.runAsync(
          "INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)",
          SETTINGS_KEY,
          JSON.stringify(repaired),
        );
      }
      await txn.runAsync(
        "INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)",
        CLEANUP_SCOPE_REPAIR_KEY,
        "true",
      );
    }),
  );
  return repaired;
}

export async function loadSettings(): Promise<Settings> {
  const db = await getDatabase();
  const row = await db.getFirstAsync<{ value: string }>(
    "SELECT value FROM settings WHERE key = ?",
    SETTINGS_KEY,
  );
  if (!row) {
    // Fresh install: nothing to repair, but flag it so a "Box only" chosen in
    // this first session is not undone on the next launch.
    return await repairCleanupScope({ ...DEFAULT_SETTINGS });
  }
  try {
    return await repairCleanupScope(normalizeSettings(JSON.parse(row.value) as Partial<Settings>));
  } catch {
    return await repairCleanupScope({ ...DEFAULT_SETTINGS });
  }
}

export async function saveSettings(settings: Settings): Promise<void> {
  await withWriteLock(async () => {
    const db = await getDatabase();
    await db.runAsync(
      "INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)",
      SETTINGS_KEY,
      JSON.stringify(settings),
    );
  });
}

// Whether the first-launch onboarding (minimal vs full) has been completed.
const ONBOARDING_KEY = "onboarding_complete";

export async function loadOnboardingComplete(): Promise<boolean> {
  const db = await getDatabase();
  const row = await db.getFirstAsync<{ value: string }>(
    "SELECT value FROM settings WHERE key = ?",
    ONBOARDING_KEY,
  );
  return row?.value === "true";
}

export async function setOnboardingComplete(): Promise<void> {
  await withWriteLock(async () => {
    const db = await getDatabase();
    await db.runAsync(
      "INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)",
      ONBOARDING_KEY,
      "true",
    );
  });
}

// Whether the one-time "want a daily reminder?" prompt has been shown after a
// daily completion. Kept out of the user-facing Settings blob.
const REMINDER_PROMPT_KEY = "daily_reminder_prompt_seen";

export async function loadReminderPromptSeen(): Promise<boolean> {
  const db = await getDatabase();
  const row = await db.getFirstAsync<{ value: string }>(
    "SELECT value FROM settings WHERE key = ?",
    REMINDER_PROMPT_KEY,
  );
  return row?.value === "true";
}

export async function setReminderPromptSeen(): Promise<void> {
  await withWriteLock(async () => {
    const db = await getDatabase();
    await db.runAsync(
      "INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)",
      REMINDER_PROMPT_KEY,
      "true",
    );
  });
}

export type ReviewPromptState = {
  sessionCount: number;
  lastAttemptAt: string | null;
};

const REVIEW_PROMPT_KEY = "review_prompt_state";

export async function loadReviewPromptState(): Promise<ReviewPromptState> {
  const db = await getDatabase();
  const row = await db.getFirstAsync<{ value: string }>(
    "SELECT value FROM settings WHERE key = ?",
    REVIEW_PROMPT_KEY,
  );
  if (!row) {
    return { sessionCount: 0, lastAttemptAt: null };
  }
  try {
    const parsed = JSON.parse(row.value) as Partial<ReviewPromptState>;
    return {
      sessionCount: Math.max(0, Math.trunc(parsed.sessionCount ?? 0)),
      lastAttemptAt: typeof parsed.lastAttemptAt === "string" ? parsed.lastAttemptAt : null,
    };
  } catch {
    return { sessionCount: 0, lastAttemptAt: null };
  }
}

export async function saveReviewPromptState(state: ReviewPromptState): Promise<void> {
  await withWriteLock(async () => {
    const db = await getDatabase();
    await db.runAsync(
      "INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)",
      REVIEW_PROMPT_KEY,
      JSON.stringify(state),
    );
  });
}
