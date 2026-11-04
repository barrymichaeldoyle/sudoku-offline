import type { InputMode, NoteCleanupScope, Settings, ThemePreference } from "@/domain/settings";

import { useLocalSearchParams, useRouter } from "expo-router";
import { lazy, Suspense, useState } from "react";
import { Alert, Platform, Switch, useWindowDimensions } from "react-native";

import { RemoveAdsButton } from "@/components/RemoveAdsButton";
import { Screen } from "@/components/Screen";
import { ScreenHeader } from "@/components/ScreenHeader";
import { SimpleIcon } from "@/components/SimpleIcon";
import { resetStats } from "@/data/repositories/statsRepository";
import { ENTITLEMENT_REMOVE_ADS, IAP_ENABLED } from "@/domain/entitlements";
import { formatReminderTime } from "@/domain/reminder";
import { track } from "@/services/analyticsService";
import { requestDailyReminderPermission } from "@/services/notificationService";
import { useEntitlementStore } from "@/state/useEntitlementStore";
import { useGameStore } from "@/state/useGameStore";
import { useSettingsStore } from "@/state/useSettingsStore";
import { Pressable, ScrollView, Text, View } from "@/tw";

// Dev-only tools, lazily loaded so they stay out of release bundles' hot path.
const DevTools = __DEV__ ? lazy(() => import("@/components/DevTools")) : null;

const THEME_OPTIONS: { value: ThemePreference; label: string }[] = [
  { value: "system", label: "System" },
  { value: "light", label: "Light" },
  { value: "dark", label: "Dark" },
];

const INPUT_MODE_OPTIONS: { value: InputMode; label: string }[] = [
  { value: "cell", label: "Cell-first" },
  { value: "number", label: "Number-first" },
];

type ToggleKey = {
  [K in keyof Settings]: Settings[K] extends boolean ? K : never;
}[keyof Settings];

type ToggleDef = { key: ToggleKey; label: string; hint: string };

// Toggles that sit alongside the input-mode picker in the "Gameplay" section.
const GAMEPLAY_TOGGLES: ToggleDef[] = [
  {
    key: "progressBarEnabled",
    label: "Progress bar",
    hint: "Show how much of the board you've filled",
  },
  {
    key: "timerEnabled",
    label: "Timer",
    hint: "Track elapsed time, pause/resume, and time stats",
  },
  { key: "hapticsEnabled", label: "Haptics", hint: "Vibration feedback on actions" },
];

// Remaining toggles, grouped into labeled subsections so the list stays scannable.
const TOGGLE_GROUPS: { title: string; toggles: ToggleDef[] }[] = [
  {
    title: "Mistakes",
    toggles: [
      {
        key: "mistakeCheckingEnabled",
        label: "Mistake checking",
        hint: "Flag wrong numbers in red as you place them",
      },
      {
        key: "mistakeTrackingEnabled",
        label: "Mistake counter",
        hint: "Count your mistakes and show them in stats",
      },
    ],
  },
  {
    title: "Highlights",
    toggles: [
      {
        key: "highlightPeers",
        label: "Highlight peers",
        hint: "Shade the selected row, column, and box",
      },
      {
        key: "highlightSameNumbers",
        label: "Highlight same numbers",
        hint: "Shade cells matching the selected value",
      },
    ],
  },
  {
    title: "Value colors",
    toggles: [
      {
        key: "colorUserValues",
        label: "Player input color",
        hint: "Show numbers you enter in a different color from clues",
      },
      {
        key: "colorHintValues",
        label: "Hint color",
        hint: "Show locked hint values in a different color from clues",
      },
    ],
  },
  {
    title: "Notes",
    toggles: [
      {
        key: "autoNoteCleanup",
        label: "Auto-clear notes",
        hint: "Remove notes a placed number rules out",
      },
      {
        key: "autoCarryNotes",
        label: "Carry notes",
        hint: "Cell-first: repeat a note onto an aligned cell in the same box",
      },
    ],
  },
  {
    title: "Number pad",
    toggles: [
      {
        key: "showRemainingCounts",
        label: "Remaining counts",
        hint: "Show how many of each number are left under the number pad",
      },
      {
        key: "disableCompletedNumbers",
        label: "Disable completed numbers",
        hint: "Grey out and lock a number once all nine are placed",
      },
    ],
  },
];

const CLEANUP_SCOPE_OPTIONS: { value: NoteCleanupScope; label: string; hint: string }[] = [
  {
    value: "all",
    label: "Row, column & box",
    hint: "Clear every cell the number rules out (standard)",
  },
  { value: "box", label: "Box only", hint: "Clear notes only within the same 3x3 box" },
];

// A few sensible reminder times (minutes after local midnight). Kept to presets
// so we don't need a native time-picker dependency for v1.
const REMINDER_TIMES = [8 * 60, 9 * 60, 12 * 60, 18 * 60, 20 * 60];

export default function SettingsScreen() {
  const router = useRouter();
  // Set when opened from a game. Only an in-progress game of that id offers its
  // solution, so a stale game left in the store never shows up here.
  const { gameId } = useLocalSearchParams<{ gameId?: string }>();
  const openGame = useGameStore((s) =>
    gameId && s.game?.id === gameId && (s.game.status === "active" || s.game.status === "paused")
      ? s.game
      : null,
  );
  const settings = useSettingsStore((s) => s.settings);
  const setSetting = useSettingsStore((s) => s.setSetting);
  // Routed through the game store so the live board's selection state is cleared
  // alongside persisting the choice — same entry point as the in-game toggle.
  const setInputMode = useGameStore((s) => s.setInputMode);
  const isPremium = useEntitlementStore((s) => s.entitlements[ENTITLEMENT_REMOVE_ADS] === true);
  const restorePurchases = useEntitlementStore((s) => s.restorePurchases);
  const { fontScale } = useWindowDimensions();
  const largeText = fontScale >= 1.6;
  const [reminderBusy, setReminderBusy] = useState(false);
  const [restoreBusy, setRestoreBusy] = useState(false);
  const [resetBusy, setResetBusy] = useState(false);

  const onToggleReminder = async (next: boolean) => {
    if (reminderBusy) {
      return;
    }
    if (!next) {
      setSetting("dailyReminderEnabled", false);
      void track("daily_reminder_disabled");
      return;
    }
    setReminderBusy(true);
    try {
      const granted = await requestDailyReminderPermission();
      if (!granted) {
        // Permission denied — keep the app-level setting off and point the player
        // at system settings (we don't re-ask automatically).
        Alert.alert(
          "Notifications are off",
          "To get a daily reminder, enable notifications for Sudoku in your device settings.",
        );
        return;
      }
      setSetting("dailyReminderEnabled", true);
      void track("daily_reminder_enabled");
    } catch {
      Alert.alert("Couldn’t enable reminders", "Please try again.");
    } finally {
      setReminderBusy(false);
    }
  };

  const onChangeReminderTime = (minutes: number) => {
    setSetting("dailyReminderTimeMinutes", minutes);
    void track("daily_reminder_time_changed", { minutes });
  };

  const onResetStats = () => {
    Alert.alert("Reset stats?", "This permanently clears your completed games and daily streak.", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Reset",
        style: "destructive",
        onPress: () => {
          setResetBusy(true);
          void resetStats()
            .catch(() => Alert.alert("Couldn’t reset stats", "Please try again."))
            .finally(() => setResetBusy(false));
        },
      },
    ]);
  };

  const onRestore = async () => {
    if (restoreBusy) {
      return;
    }
    setRestoreBusy(true);
    try {
      await restorePurchases();
      const restored = useEntitlementStore.getState().entitlements[ENTITLEMENT_REMOVE_ADS] === true;
      Alert.alert(
        restored ? "Purchases restored" : "Nothing to restore",
        restored
          ? "Ads are removed. Thanks for your support."
          : "We couldn’t find a previous purchase to restore.",
      );
    } catch {
      Alert.alert("Couldn’t restore purchases", "Please try again.");
    } finally {
      setRestoreBusy(false);
    }
  };

  const renderToggle = (t: ToggleDef) => (
    <View key={t.key} className="border-line bg-surface gap-3 rounded-2xl border px-4 py-3">
      <View className="flex-row items-center justify-between gap-3">
        <View className="flex-1 gap-0.5">
          <Text className="text-ink text-base font-medium">{t.label}</Text>
          <Text className="text-ink-soft text-sm">{t.hint}</Text>
        </View>
        <Switch
          value={settings[t.key]}
          onValueChange={(v) => setSetting(t.key, v)}
          accessibilityLabel={t.label}
        />
      </View>
      {t.key === "autoNoteCleanup" && settings.autoNoteCleanup ? (
        <View className={largeText ? "gap-2" : "flex-row gap-2"}>
          {CLEANUP_SCOPE_OPTIONS.map((opt) => {
            const active = settings.autoNoteCleanupScope === opt.value;
            return (
              <Pressable
                key={opt.value}
                onPress={() => setSetting("autoNoteCleanupScope", opt.value)}
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
                accessibilityLabel={`Auto-clear scope: ${opt.label}`}
                accessibilityHint={opt.hint}
                className={
                  active
                    ? "bg-primary flex-1 rounded-xl px-3 py-2.5"
                    : "border-line bg-canvas flex-1 rounded-xl border px-3 py-2.5"
                }
              >
                <Text
                  className={
                    active
                      ? "text-on-primary text-center text-sm font-semibold"
                      : "text-ink text-center text-sm font-medium"
                  }
                >
                  {opt.label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      ) : null}
    </View>
  );

  return (
    <Screen className="bg-canvas flex-1">
      <ScreenHeader title="Settings" onBack={() => router.back()} />

      <ScrollView contentContainerClassName="p-6">
        <View className="w-full max-w-[640px] gap-6 self-center">
          {openGame ? (
            <View className="gap-3">
              <Text
                maxFontSizeMultiplier={1.5}
                className="text-ink-soft px-1 text-xs font-semibold tracking-widest uppercase"
              >
                Current game
              </Text>
              <Pressable
                onPress={() => router.push({ pathname: "/solution", params: { gameId } })}
                accessibilityRole="button"
                accessibilityLabel="Show solution"
                accessibilityHint="Opens a read-only view of this puzzle's solution"
                className="border-line bg-surface flex-row items-center gap-3 rounded-2xl border px-4 py-4 active:opacity-80"
              >
                <SimpleIcon name="eye" size={22} />
                <View className="flex-1 gap-0.5">
                  <Text className="text-ink text-base font-medium">Show solution</Text>
                  <Text className="text-ink-soft text-sm">
                    Read-only. Your board and stats stay as they are
                  </Text>
                </View>
                <SimpleIcon name="forward" tone="muted" size={20} />
              </Pressable>
            </View>
          ) : null}

          <View className="gap-3">
            <Text
              maxFontSizeMultiplier={1.5}
              className="text-ink-soft px-1 text-xs font-semibold tracking-widest uppercase"
            >
              Theme
            </Text>
            <View className={largeText ? "gap-2" : "flex-row gap-2"}>
              {THEME_OPTIONS.map((opt) => {
                const active = settings.theme === opt.value;
                return (
                  <Pressable
                    key={opt.value}
                    onPress={() => setSetting("theme", opt.value)}
                    accessibilityRole="button"
                    accessibilityState={{ selected: active }}
                    accessibilityLabel={`${opt.label} theme`}
                    className={
                      active
                        ? "bg-primary flex-1 items-center rounded-xl py-3"
                        : "border-line bg-surface flex-1 items-center rounded-xl border py-3"
                    }
                  >
                    <Text
                      className={active ? "text-on-primary font-semibold" : "text-ink font-medium"}
                    >
                      {opt.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          <View className="gap-3">
            <Text
              maxFontSizeMultiplier={1.5}
              className="text-ink-soft px-1 text-xs font-semibold tracking-widest uppercase"
            >
              Gameplay
            </Text>
            <View className="border-line bg-surface gap-3 rounded-2xl border px-4 py-3">
              <View className="gap-0.5">
                <Text className="text-ink text-base font-medium">Input mode</Text>
                <Text className="text-ink-soft text-sm">
                  {settings.inputMode === "cell"
                    ? "Tap a cell, then a number to fill it."
                    : "Tap a number, then the cells to place it in."}
                </Text>
              </View>
              <View className={largeText ? "gap-2" : "flex-row gap-2"}>
                {INPUT_MODE_OPTIONS.map((opt) => {
                  const active = settings.inputMode === opt.value;
                  return (
                    <Pressable
                      key={opt.value}
                      onPress={() => setInputMode(opt.value)}
                      accessibilityRole="button"
                      accessibilityState={{ selected: active }}
                      accessibilityLabel={`${opt.label} input`}
                      className={
                        active
                          ? "bg-primary flex-1 rounded-xl px-3 py-2.5"
                          : "border-line bg-canvas flex-1 rounded-xl border px-3 py-2.5"
                      }
                    >
                      <Text
                        className={
                          active
                            ? "text-on-primary text-center text-sm font-semibold"
                            : "text-ink text-center text-sm font-medium"
                        }
                      >
                        {opt.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>
            {GAMEPLAY_TOGGLES.map(renderToggle)}
          </View>

          {TOGGLE_GROUPS.map((group) => (
            <View key={group.title} className="gap-3">
              <Text
                maxFontSizeMultiplier={1.5}
                className="text-ink-soft px-1 text-xs font-semibold tracking-widest uppercase"
              >
                {group.title}
              </Text>
              {group.toggles.map(renderToggle)}
            </View>
          ))}

          {Platform.OS === "web" ? null : (
            <View className="gap-3">
              <Text
                maxFontSizeMultiplier={1.5}
                className="text-ink-soft px-1 text-xs font-semibold tracking-widest uppercase"
              >
                Reminders
              </Text>
              <View className="border-line bg-surface flex-row items-center justify-between gap-3 rounded-2xl border px-4 py-3">
                <View className="flex-1 gap-0.5">
                  <Text className="text-ink text-base font-medium">Daily puzzle reminder</Text>
                  <Text className="text-ink-soft text-sm">
                    A nudge to finish today's Daily Puzzle, plus a last call in the evening when
                    your streak is at risk
                  </Text>
                </View>
                <Switch
                  value={settings.dailyReminderEnabled}
                  onValueChange={(v) => void onToggleReminder(v)}
                  disabled={reminderBusy}
                  accessibilityLabel="Daily puzzle reminder"
                  accessibilityState={{ busy: reminderBusy, disabled: reminderBusy }}
                />
              </View>
              {settings.dailyReminderEnabled ? (
                <View className="border-line bg-surface gap-3 rounded-2xl border px-4 py-3">
                  <Text className="text-ink text-base font-medium">Reminder time</Text>
                  <View className="flex-row flex-wrap gap-2">
                    {REMINDER_TIMES.map((minutes) => {
                      const active = settings.dailyReminderTimeMinutes === minutes;
                      const label = formatReminderTime(minutes);
                      return (
                        <Pressable
                          key={minutes}
                          onPress={() => onChangeReminderTime(minutes)}
                          accessibilityRole="button"
                          accessibilityState={{ selected: active }}
                          accessibilityLabel={`Remind me at ${label}`}
                          className={
                            active
                              ? "bg-primary rounded-xl px-4 py-2.5"
                              : "border-line bg-canvas rounded-xl border px-4 py-2.5"
                          }
                        >
                          <Text
                            className={
                              active ? "text-on-primary font-semibold" : "text-ink font-medium"
                            }
                          >
                            {label}
                          </Text>
                        </Pressable>
                      );
                    })}
                  </View>
                </View>
              ) : null}
            </View>
          )}

          {IAP_ENABLED ? (
            <View className="gap-3">
              <Text
                maxFontSizeMultiplier={1.5}
                className="text-ink-soft px-1 text-xs font-semibold tracking-widest uppercase"
              >
                Ads & Purchases
              </Text>
              {isPremium ? (
                <View className="gap-3">
                  <View className="border-line bg-surface gap-0.5 rounded-2xl border px-4 py-3">
                    <Text className="text-ink text-base font-medium">Premium active</Text>
                    <Text className="text-ink-soft text-sm">
                      No ads. Unlimited hints, with optional instant reveal. Thanks for your
                      support.
                    </Text>
                  </View>
                  <View className="border-line bg-surface flex-row items-center justify-between gap-3 rounded-2xl border px-4 py-3">
                    <View className="flex-1 gap-0.5">
                      <Text className="text-ink text-base font-medium">Instant hints</Text>
                      <Text className="text-ink-soft text-sm">
                        Reveal hints immediately without a confirmation prompt
                      </Text>
                    </View>
                    <Switch
                      value={settings.instantHintsEnabled}
                      onValueChange={(v) => setSetting("instantHintsEnabled", v)}
                      accessibilityLabel="Instant hints"
                    />
                  </View>
                </View>
              ) : (
                <>
                  <RemoveAdsButton source="settings" />
                  <Text className="text-ink-soft text-sm">
                    One-time purchase. Skip rewarded-ad prompts for hints. No ads ever appear while
                    you play.
                  </Text>
                </>
              )}
              <Pressable
                onPress={onRestore}
                disabled={restoreBusy}
                accessibilityRole="button"
                accessibilityLabel="Restore purchases"
                accessibilityState={{ busy: restoreBusy, disabled: restoreBusy }}
                className={
                  restoreBusy
                    ? "border-line bg-surface items-center rounded-2xl border py-4 opacity-50"
                    : "border-line bg-surface items-center rounded-2xl border py-4 active:opacity-80"
                }
              >
                <Text className="text-ink text-base font-medium">
                  {restoreBusy ? "Restoring…" : "Restore Purchases"}
                </Text>
              </Pressable>
            </View>
          ) : null}

          <View className="gap-3">
            <Text
              maxFontSizeMultiplier={1.5}
              className="text-ink-soft px-1 text-xs font-semibold tracking-widest uppercase"
            >
              Help
            </Text>
            <Pressable
              onPress={() => router.push("/help")}
              accessibilityRole="button"
              accessibilityLabel="Help and about"
              className="border-line bg-surface flex-row items-center gap-3 rounded-2xl border px-4 py-4 active:opacity-80"
            >
              <SimpleIcon name="help" size={22} />
              <View className="flex-1 gap-0.5">
                <Text className="text-ink text-base font-medium">Help & About</Text>
                <Text className="text-ink-soft text-sm">
                  How to play, support, privacy, and app information
                </Text>
              </View>
              <SimpleIcon name="forward" tone="muted" size={20} />
            </Pressable>
          </View>

          <View className="gap-3">
            <Text
              maxFontSizeMultiplier={1.5}
              className="text-ink-soft px-1 text-xs font-semibold tracking-widest uppercase"
            >
              Data
            </Text>
            <Pressable
              onPress={onResetStats}
              disabled={resetBusy}
              accessibilityRole="button"
              accessibilityLabel="Reset stats, including recent game history and daily streak"
              accessibilityState={{ busy: resetBusy, disabled: resetBusy }}
              className={
                resetBusy
                  ? "border-danger items-center gap-1 rounded-2xl border px-4 py-3.5 opacity-50"
                  : "border-danger items-center gap-1 rounded-2xl border px-4 py-3.5 active:opacity-80"
              }
            >
              <Text className="text-danger text-base font-medium">
                {resetBusy ? "Resetting…" : "Reset Stats"}
              </Text>
              <Text className="text-ink-soft text-center text-sm">
                Clears recent game history and your daily streak
              </Text>
            </Pressable>
          </View>

          {DevTools ? (
            <Suspense fallback={null}>
              <DevTools />
            </Suspense>
          ) : null}
        </View>
      </ScrollView>
    </Screen>
  );
}
