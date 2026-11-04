import type { InputMode, NoteCleanupScope, ThemePreference } from "@/domain/settings";

import { useLocalSearchParams, useRouter } from "expo-router";
import { lazy, Suspense, useState } from "react";
import { useTranslation } from "react-i18next";
import { Alert, Platform, Switch, useWindowDimensions } from "react-native";

import { RemoveAdsButton } from "@/components/RemoveAdsButton";
import { Screen } from "@/components/Screen";
import { ScreenHeader } from "@/components/ScreenHeader";
import { SimpleIcon } from "@/components/SimpleIcon";
import { resetStats } from "@/data/repositories/statsRepository";
import { ENTITLEMENT_REMOVE_ADS, IAP_ENABLED } from "@/domain/entitlements";
import i18n from "@/i18n";
import { formatClockTime } from "@/i18n/format";
import { track } from "@/services/analyticsService";
import { requestDailyReminderPermission } from "@/services/notificationService";
import { useEntitlementStore } from "@/state/useEntitlementStore";
import { useGameStore } from "@/state/useGameStore";
import { useSettingsStore } from "@/state/useSettingsStore";
import { Pressable, ScrollView, Text, View } from "@/tw";

// Dev-only tools, lazily loaded so they stay out of release bundles' hot path.
const DevTools = __DEV__ ? lazy(() => import("@/components/DevTools")) : null;

// Option lists hold keys only; every label is read from the catalog on render so
// it follows the current language. (Text in a module-level table would freeze in
// whatever language the app launched in.)
const THEME_OPTIONS: readonly ThemePreference[] = ["system", "light", "dark"];

const INPUT_MODE_OPTIONS: readonly InputMode[] = ["cell", "number"];

// Toggles that sit alongside the input-mode picker in the "Gameplay" section.
const GAMEPLAY_TOGGLES = ["progressBarEnabled", "timerEnabled", "hapticsEnabled"] as const;

// Remaining toggles, grouped into labeled subsections so the list stays scannable.
const TOGGLE_GROUPS = [
  { title: "mistakes", toggles: ["mistakeCheckingEnabled", "mistakeTrackingEnabled"] },
  { title: "highlights", toggles: ["highlightPeers", "highlightSameNumbers"] },
  { title: "colors", toggles: ["colorUserValues", "colorHintValues"] },
  { title: "notes", toggles: ["autoNoteCleanup", "autoCarryNotes"] },
  { title: "numberPad", toggles: ["showRemainingCounts", "disableCompletedNumbers"] },
] as const;

/** Every toggle the screen lists; each has a label and hint in the catalog. */
type ListedToggle =
  | (typeof GAMEPLAY_TOGGLES)[number]
  | (typeof TOGGLE_GROUPS)[number]["toggles"][number];

const CLEANUP_SCOPE_OPTIONS: readonly NoteCleanupScope[] = ["all", "box"];

// A few sensible reminder times (minutes after local midnight). Kept to presets
// so we don't need a native time-picker dependency for v1.
const REMINDER_TIMES = [8 * 60, 9 * 60, 12 * 60, 18 * 60, 20 * 60];

export default function SettingsScreen() {
  const router = useRouter();
  const { t } = useTranslation();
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
          i18n.t("settings.notificationsOffTitle"),
          i18n.t("settings.notificationsOffBody"),
        );
        return;
      }
      setSetting("dailyReminderEnabled", true);
      void track("daily_reminder_enabled");
    } catch {
      Alert.alert(i18n.t("settings.reminderError"), i18n.t("common.tryAgain"));
    } finally {
      setReminderBusy(false);
    }
  };

  const onChangeReminderTime = (minutes: number) => {
    setSetting("dailyReminderTimeMinutes", minutes);
    void track("daily_reminder_time_changed", { minutes });
  };

  const onResetStats = () => {
    Alert.alert(i18n.t("settings.resetTitle"), i18n.t("settings.resetBody"), [
      { text: i18n.t("common.cancel"), style: "cancel" },
      {
        text: i18n.t("settings.reset"),
        style: "destructive",
        onPress: () => {
          setResetBusy(true);
          void resetStats()
            .catch(() => Alert.alert(i18n.t("settings.resetError"), i18n.t("common.tryAgain")))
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
        i18n.t(restored ? "settings.restoredTitle" : "settings.nothingToRestoreTitle"),
        i18n.t(restored ? "settings.restoredBody" : "settings.nothingToRestoreBody"),
      );
    } catch {
      Alert.alert(i18n.t("settings.restoreError"), i18n.t("common.tryAgain"));
    } finally {
      setRestoreBusy(false);
    }
  };

  const renderToggle = (key: ListedToggle) => {
    const label = t(`settings.toggle.${key}.label`);
    const hint = t(`settings.toggle.${key}.hint`);
    return (
      <View key={key} className="border-line bg-surface gap-3 rounded-2xl border px-4 py-3">
        <View className="flex-row items-center justify-between gap-3">
          {/* Read once, through the switch: otherwise the label, the hint, and
              then the switch repeating the label are three separate stops. */}
          <View
            accessible={false}
            importantForAccessibility="no-hide-descendants"
            accessibilityElementsHidden
            className="flex-1 gap-0.5"
          >
            <Text className="text-ink text-base font-medium">{label}</Text>
            <Text className="text-ink-soft text-sm">{hint}</Text>
          </View>
          <Switch
            value={settings[key]}
            onValueChange={(v) => setSetting(key, v)}
            accessibilityLabel={label}
            accessibilityHint={hint}
          />
        </View>
        {key === "autoNoteCleanup" && settings.autoNoteCleanup ? (
          <View className={largeText ? "gap-2" : "flex-row gap-2"}>
            {CLEANUP_SCOPE_OPTIONS.map((scope) => {
              const active = settings.autoNoteCleanupScope === scope;
              const scopeLabel = t(`settings.cleanupScope.${scope}.label`);
              return (
                <Pressable
                  key={scope}
                  onPress={() => setSetting("autoNoteCleanupScope", scope)}
                  accessibilityRole="button"
                  accessibilityState={{ selected: active }}
                  accessibilityLabel={t("settings.cleanupScopeLabel", { scope: scopeLabel })}
                  accessibilityHint={t(`settings.cleanupScope.${scope}.hint`)}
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
                    {scopeLabel}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        ) : null}
      </View>
    );
  };

  return (
    <Screen className="bg-canvas flex-1">
      <ScreenHeader title={t("settings.title")} onBack={() => router.back()} />

      <ScrollView contentContainerClassName="p-6">
        <View className="w-full max-w-[640px] gap-6 self-center">
          {openGame ? (
            <View className="gap-3">
              <SectionTitle>{t("settings.currentGame")}</SectionTitle>
              <Pressable
                onPress={() => router.push({ pathname: "/solution", params: { gameId } })}
                accessibilityRole="button"
                accessibilityLabel={t("settings.showSolution")}
                accessibilityHint={t("settings.showSolutionHint")}
                className="border-line bg-surface flex-row items-center gap-3 rounded-2xl border px-4 py-4 active:opacity-80"
              >
                <SimpleIcon name="eye" size={22} />
                <View className="flex-1 gap-0.5">
                  <Text className="text-ink text-base font-medium">
                    {t("settings.showSolution")}
                  </Text>
                  <Text className="text-ink-soft text-sm">
                    {t("settings.showSolutionDescription")}
                  </Text>
                </View>
                <SimpleIcon name="forward" tone="muted" size={20} />
              </Pressable>
            </View>
          ) : null}

          <View className="gap-3">
            <SectionTitle>{t("settings.sectionTheme")}</SectionTitle>
            <View className={largeText ? "gap-2" : "flex-row gap-2"}>
              {THEME_OPTIONS.map((theme) => {
                const active = settings.theme === theme;
                return (
                  <Pressable
                    key={theme}
                    onPress={() => setSetting("theme", theme)}
                    accessibilityRole="button"
                    accessibilityState={{ selected: active }}
                    accessibilityLabel={t(`settings.themeOption.${theme}`)}
                    className={
                      active
                        ? "bg-primary flex-1 items-center rounded-xl py-3"
                        : "border-line bg-surface flex-1 items-center rounded-xl border py-3"
                    }
                  >
                    <Text
                      className={active ? "text-on-primary font-semibold" : "text-ink font-medium"}
                    >
                      {t(`settings.theme.${theme}`)}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          <View className="gap-3">
            <SectionTitle>{t("settings.sectionGameplay")}</SectionTitle>
            <View className="border-line bg-surface gap-3 rounded-2xl border px-4 py-3">
              <View className="gap-0.5">
                <Text className="text-ink text-base font-medium">
                  {t("settings.inputModeTitle")}
                </Text>
                <Text className="text-ink-soft text-sm">
                  {t(`settings.inputModeDescription.${settings.inputMode}`)}
                </Text>
              </View>
              <View className={largeText ? "gap-2" : "flex-row gap-2"}>
                {INPUT_MODE_OPTIONS.map((mode) => {
                  const active = settings.inputMode === mode;
                  return (
                    <Pressable
                      key={mode}
                      onPress={() => setInputMode(mode)}
                      accessibilityRole="button"
                      accessibilityState={{ selected: active }}
                      accessibilityLabel={t(`settings.inputModeOption.${mode}`)}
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
                        {t(`inputMode.${mode}`)}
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
              <SectionTitle>{t(`settings.group.${group.title}`)}</SectionTitle>
              {group.toggles.map(renderToggle)}
            </View>
          ))}

          {Platform.OS === "web" ? null : (
            <View className="gap-3">
              <SectionTitle>{t("settings.sectionReminders")}</SectionTitle>
              <View className="border-line bg-surface flex-row items-center justify-between gap-3 rounded-2xl border px-4 py-3">
                <View
                  accessible={false}
                  importantForAccessibility="no-hide-descendants"
                  accessibilityElementsHidden
                  className="flex-1 gap-0.5"
                >
                  <Text className="text-ink text-base font-medium">
                    {t("settings.reminderTitle")}
                  </Text>
                  <Text className="text-ink-soft text-sm">{t("settings.reminderDescription")}</Text>
                </View>
                <Switch
                  value={settings.dailyReminderEnabled}
                  onValueChange={(v) => void onToggleReminder(v)}
                  disabled={reminderBusy}
                  accessibilityLabel={t("settings.reminderTitle")}
                  accessibilityHint={t("settings.reminderDescription")}
                  accessibilityState={{ busy: reminderBusy, disabled: reminderBusy }}
                />
              </View>
              {settings.dailyReminderEnabled ? (
                <View className="border-line bg-surface gap-3 rounded-2xl border px-4 py-3">
                  <Text className="text-ink text-base font-medium">
                    {t("settings.reminderTime")}
                  </Text>
                  <View className="flex-row flex-wrap gap-2">
                    {REMINDER_TIMES.map((minutes) => {
                      const active = settings.dailyReminderTimeMinutes === minutes;
                      const label = formatClockTime(minutes);
                      return (
                        <Pressable
                          key={minutes}
                          onPress={() => onChangeReminderTime(minutes)}
                          accessibilityRole="button"
                          accessibilityState={{ selected: active }}
                          accessibilityLabel={t("settings.remindAt", { time: label })}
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
              <SectionTitle>{t("settings.sectionPurchases")}</SectionTitle>
              {isPremium ? (
                <View className="gap-3">
                  <View className="border-line bg-surface gap-0.5 rounded-2xl border px-4 py-3">
                    <Text className="text-ink text-base font-medium">
                      {t("settings.adsRemoved")}
                    </Text>
                    <Text className="text-ink-soft text-sm">
                      {t("settings.adsRemovedDescription")}
                    </Text>
                  </View>
                  <View className="border-line bg-surface flex-row items-center justify-between gap-3 rounded-2xl border px-4 py-3">
                    <View
                      accessible={false}
                      importantForAccessibility="no-hide-descendants"
                      accessibilityElementsHidden
                      className="flex-1 gap-0.5"
                    >
                      <Text className="text-ink text-base font-medium">
                        {t("settings.instantHints")}
                      </Text>
                      <Text className="text-ink-soft text-sm">
                        {t("settings.instantHintsDescription")}
                      </Text>
                    </View>
                    <Switch
                      value={settings.instantHintsEnabled}
                      onValueChange={(v) => setSetting("instantHintsEnabled", v)}
                      accessibilityLabel={t("settings.instantHints")}
                      accessibilityHint={t("settings.instantHintsDescription")}
                    />
                  </View>
                </View>
              ) : (
                <>
                  <RemoveAdsButton source="settings" />
                  <Text className="text-ink-soft text-sm">{t("settings.purchaseDescription")}</Text>
                </>
              )}
              <Pressable
                onPress={onRestore}
                disabled={restoreBusy}
                accessibilityRole="button"
                accessibilityLabel={t("settings.restore")}
                accessibilityState={{ busy: restoreBusy, disabled: restoreBusy }}
                className={
                  restoreBusy
                    ? "border-line bg-surface items-center rounded-2xl border py-4 opacity-50"
                    : "border-line bg-surface items-center rounded-2xl border py-4 active:opacity-80"
                }
              >
                <Text className="text-ink text-base font-medium">
                  {restoreBusy ? t("settings.restoring") : t("settings.restore")}
                </Text>
              </Pressable>
            </View>
          ) : null}

          <View className="gap-3">
            <SectionTitle>{t("settings.sectionHelp")}</SectionTitle>
            <Pressable
              onPress={() => router.push("/help")}
              accessibilityRole="button"
              accessibilityLabel={t("settings.helpLink")}
              accessibilityHint={t("settings.helpDescription")}
              className="border-line bg-surface flex-row items-center gap-3 rounded-2xl border px-4 py-4 active:opacity-80"
            >
              <SimpleIcon name="help" size={22} />
              <View className="flex-1 gap-0.5">
                <Text className="text-ink text-base font-medium">{t("settings.helpLink")}</Text>
                <Text className="text-ink-soft text-sm">{t("settings.helpDescription")}</Text>
              </View>
              <SimpleIcon name="forward" tone="muted" size={20} />
            </Pressable>
          </View>

          <View className="gap-3">
            <SectionTitle>{t("settings.sectionData")}</SectionTitle>
            <Pressable
              onPress={onResetStats}
              disabled={resetBusy}
              accessibilityRole="button"
              accessibilityLabel={t("settings.resetStats")}
              accessibilityHint={t("settings.resetDescription")}
              accessibilityState={{ busy: resetBusy, disabled: resetBusy }}
              className={
                resetBusy
                  ? "border-danger items-center gap-1 rounded-2xl border px-4 py-3.5 opacity-50"
                  : "border-danger items-center gap-1 rounded-2xl border px-4 py-3.5 active:opacity-80"
              }
            >
              <Text className="text-danger text-base font-medium">
                {resetBusy ? t("settings.resetting") : t("settings.resetStats")}
              </Text>
              <Text className="text-ink-soft text-center text-sm">
                {t("settings.resetDescription")}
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

/** Uppercase label over a group of settings, exposed as a heading for the rotor. */
function SectionTitle({ children }: { children: string }) {
  return (
    <Text
      accessibilityRole="header"
      maxFontSizeMultiplier={1.5}
      className="text-ink-soft px-1 text-xs font-semibold tracking-widest uppercase"
    >
      {children}
    </Text>
  );
}
