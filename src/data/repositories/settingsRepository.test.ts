jest.mock("../db/client", () => ({
  getDatabase: jest.fn(),
  withWriteLock: <T>(op: () => Promise<T>): Promise<T> => op(),
}));

import { DEFAULT_SETTINGS, MINIMAL_SETTINGS, type Settings } from "@/domain/settings";

import { getDatabase } from "../db/client";
import { loadSettings } from "./settingsRepository";

const mockGetDatabase = getDatabase as jest.Mock;

/**
 * Minimal stand-in for the settings key/value table, so a load can be followed
 * by another load against whatever the first one wrote.
 */
function fakeDb(seed: Record<string, string> = {}) {
  const rows = new Map(Object.entries(seed));
  const runAsync = jest.fn(async (_sql: string, key: string, value: string) => {
    rows.set(key, value);
  });
  return {
    rows,
    getFirstAsync: jest.fn(async (_sql: string, key: string) => {
      const value = rows.get(key);
      return value === undefined ? null : { value };
    }),
    runAsync,
    withExclusiveTransactionAsync: jest.fn(
      async (fn: (txn: { runAsync: typeof runAsync }) => Promise<void>) => {
        await fn({ runAsync });
      },
    ),
  };
}

const stored = (settings: Partial<Settings>) => ({
  app_settings: JSON.stringify({ ...DEFAULT_SETTINGS, ...settings }),
});

describe("auto-clear scope repair", () => {
  beforeEach(() => {
    mockGetDatabase.mockReset();
  });

  it("moves a stored box-only scope to the full row, column, and box", async () => {
    const db = fakeDb(stored({ autoNoteCleanup: true, autoNoteCleanupScope: "box" }));
    mockGetDatabase.mockResolvedValue(db);

    const settings = await loadSettings();

    expect(settings.autoNoteCleanupScope).toBe("all");
    // Persisted, so the repair does not have to run again.
    expect(JSON.parse(db.rows.get("app_settings") ?? "{}").autoNoteCleanupScope).toBe("all");
    expect(db.rows.get("auto_note_cleanup_scope_repaired")).toBe("true");
  });

  it("repairs the minimal preset that shipped with box-only", async () => {
    // What a player who picked "minimal" at onboarding actually has saved.
    const db = fakeDb(stored({ ...MINIMAL_SETTINGS, autoNoteCleanupScope: "box" }));
    mockGetDatabase.mockResolvedValue(db);

    await expect(loadSettings()).resolves.toMatchObject({
      autoNoteCleanup: true,
      autoNoteCleanupScope: "all",
    });
  });

  it("leaves box-only alone once the repair has run", async () => {
    const db = fakeDb({
      ...stored({ autoNoteCleanup: true, autoNoteCleanupScope: "box" }),
      auto_note_cleanup_scope_repaired: "true",
    });
    mockGetDatabase.mockResolvedValue(db);

    await expect(loadSettings()).resolves.toMatchObject({ autoNoteCleanupScope: "box" });
  });

  it("keeps a box-only choice made after the repair, across reloads", async () => {
    const db = fakeDb(stored({ autoNoteCleanup: true, autoNoteCleanupScope: "box" }));
    mockGetDatabase.mockResolvedValue(db);

    // First launch after the update repairs the scope.
    await expect(loadSettings()).resolves.toMatchObject({ autoNoteCleanupScope: "all" });
    // The player then deliberately picks "Box only" again.
    db.rows.set(
      "app_settings",
      JSON.stringify({ ...DEFAULT_SETTINGS, autoNoteCleanup: true, autoNoteCleanupScope: "box" }),
    );

    await expect(loadSettings()).resolves.toMatchObject({ autoNoteCleanupScope: "box" });
  });

  it("does not rewrite settings that were already on the full scope", async () => {
    const db = fakeDb(stored({ autoNoteCleanup: true, autoNoteCleanupScope: "all" }));
    mockGetDatabase.mockResolvedValue(db);

    await expect(loadSettings()).resolves.toMatchObject({ autoNoteCleanupScope: "all" });
    const written = db.runAsync.mock.calls.map((call) => call[1]);
    expect(written).toEqual(["auto_note_cleanup_scope_repaired"]);
  });

  it("flags a fresh install so a first-session box-only choice survives", async () => {
    const db = fakeDb();
    mockGetDatabase.mockResolvedValue(db);

    await expect(loadSettings()).resolves.toEqual(DEFAULT_SETTINGS);
    expect(db.rows.get("auto_note_cleanup_scope_repaired")).toBe("true");
  });
});
