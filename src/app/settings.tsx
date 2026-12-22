import type { InputMode, NoteCleanupScope, ThemePreference } from "@/domain/settings";

import { useLocalSearchParams, useRouter } from "expo-router";
import { type ComponentRef, lazy, Suspense, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Alert, Platform, ScrollView as NativeScrollView, useWindowDimensions } from "react-native";

import { BrandSwitch } from "@/components/BrandSwitch";
import { GroupedList } from "@/components/GroupedList";
import { RemoveAdsButton } from "@/components/RemoveAdsButton";
import { Screen } from "@/components/Screen";
import { ScreenHeader } from "@/components/ScreenHeader";
import { Segmented } from "@/components/Segmented";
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
  const { width, fontScale } = useWindowDimensions();
  const sidebar = width >= 780 && fontScale < 1.4;
  const scroll = useRef<ComponentRef<typeof NativeScrollView>>(null);
  const offsets = useRef(new Map<string, number>());
  const sections = [
    ...(openGame ? [t("settings.currentGame")] : []),
    t("settings.sectionTheme"),
    t("settings.sectionGameplay"),
    ...TOGGLE_GROUPS.map((group) => t(`settings.group.${group.title}`)),
    ...(Platform.OS === "web" ? [] : [t("settings.sectionReminders")]),
    ...(IAP_ENABLED ? [t("settings.sectionPurchases")] : []),
    t("settings.sectionHelp"),
    t("settings.sectionData"),
  ];
  const locate =
    (section: string) =>
    ({ nativeEvent }: { nativeEvent: { layout: { y: number } } }) => {
      offsets.current.set(section, nativeEvent.layout.y);
    };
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
      <View key={key} className="gap-3 px-4 py-3">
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
          <BrandSwitch
            value={settings[key]}
            onValueChange={(v) => setSetting(key, v)}
            accessibilityLabel={label}
            accessibilityHint={hint}
          />
        </View>
        {key === "autoNoteCleanup" && settings.autoNoteCleanup ? (
          <Segmented
            stacked={largeText}
            value={settings.autoNoteCleanupScope}
            onChange={(scope) => setSetting("autoNoteCleanupScope", scope)}
            options={CLEANUP_SCOPE_OPTIONS.map((scope) => {
              const scopeLabel = t(`settings.cleanupScope.${scope}.label`);
              return {
                value: scope,
                label: scopeLabel,
                a11yLabel: t("settings.cleanupScopeLabel", { scope: scopeLabel }),
                a11yHint: t(`settings.cleanupScope.${scope}.hint`),
              };
            })}
          />
        ) : null}
      </View>
    );
  };

  return (
    <Screen className="bg-canvas flex-1">
      <ScreenHeader title={t("settings.title")} onBack={() => router.back()} />

      <View className="flex-1 flex-row">
        {sidebar && (
          <ScrollView
            className="bg-surface-muted max-w-[260px] flex-1"
            contentContainerClassName="p-4"
          >
            {sections.map((section) => (
              <Pressable
                key={section}
                accessibilityRole="button"
                className="border-line min-h-12 justify-center border-b px-2 py-3 active:opacity-60"
                onPress={() => scroll.current?.scrollTo({ y: offsets.current.get(section) ?? 0 })}
              >
                <Text className="text-ink font-rounded text-lg font-semibold">{section}</Text>
              </Pressable>
            ))}
          </ScrollView>
        )}
        <NativeScrollView ref={scroll} style={{ flex: 1 }} contentContainerStyle={{ padding: 24 }}>
          <View className="w-full max-w-[640px] gap-6 self-center">
            {openGame ? (
              <View className="gap-3" onLayout={locate(t("settings.currentGame"))}>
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

            <View className="gap-3" onLayout={locate(t("settings.sectionTheme"))}>
              <SectionTitle>{t("settings.sectionTheme")}</SectionTitle>
              <Segmented
                stacked={largeText}
                value={settings.theme}
                onChange={(theme) => setSetting("theme", theme)}
                options={THEME_OPTIONS.map((theme) => ({
                  value: theme,
                  label: t(`settings.theme.${theme}`),
                  a11yLabel: t(`settings.themeOption.${theme}`),
                }))}
              />
            </View>

            <View className="gap-3" onLayout={locate(t("settings.sectionGameplay"))}>
              <SectionTitle>{t("settings.sectionGameplay")}</SectionTitle>
              <GroupedList>
                <View key="input-mode" className="gap-3 px-4 py-3">
                  <View className="gap-0.5">
                    <Text className="text-ink text-base font-medium">
                      {t("settings.inputModeTitle")}
                    </Text>
                    <Text className="text-ink-soft text-sm">
                      {t(`settings.inputModeDescription.${settings.inputMode}`)}
                    </Text>
                  </View>
                  <Segmented
                    stacked={largeText}
                    value={settings.inputMode}
                    onChange={setInputMode}
                    options={INPUT_MODE_OPTIONS.map((mode) => ({
                      value: mode,
                      label: t(`inputMode.${mode}`),
                      a11yLabel: t(`settings.inputModeOption.${mode}`),
                    }))}
                  />
                </View>
                {GAMEPLAY_TOGGLES.map(renderToggle)}
              </GroupedList>
            </View>

            {TOGGLE_GROUPS.map((group) => (
              <View
                key={group.title}
                className="gap-3"
                onLayout={locate(t(`settings.group.${group.title}`))}
              >
                <SectionTitle>{t(`settings.group.${group.title}`)}</SectionTitle>
                <GroupedList>{group.toggles.map(renderToggle)}</GroupedList>
              </View>
            ))}

            {Platform.OS === "web" ? null : (
              <View className="gap-3" onLayout={locate(t("settings.sectionReminders"))}>
                <SectionTitle>{t("settings.sectionReminders")}</SectionTitle>
                <GroupedList>
                  <View
                    key="reminder"
                    className="flex-row items-center justify-between gap-3 px-4 py-3"
                  >
                    <View
                      accessible={false}
                      importantForAccessibility="no-hide-descendants"
                      accessibilityElementsHidden
                      className="flex-1 gap-0.5"
                    >
                      <Text className="text-ink text-base font-medium">
                        {t("settings.reminderTitle")}
                      </Text>
                      <Text className="text-ink-soft text-sm">
                        {t("settings.reminderDescription")}
                      </Text>
                    </View>
                    <BrandSwitch
                      value={settings.dailyReminderEnabled}
                      onValueChange={(v) => void onToggleReminder(v)}
                      disabled={reminderBusy}
                      accessibilityLabel={t("settings.reminderTitle")}
                      accessibilityHint={t("settings.reminderDescription")}
                      accessibilityState={{ busy: reminderBusy, disabled: reminderBusy }}
                    />
                  </View>
                  {settings.dailyReminderEnabled ? (
                    <View key="reminder-time" className="gap-3 px-4 py-3">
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
                </GroupedList>
              </View>
            )}

            {IAP_ENABLED ? (
              <View className="gap-3" onLayout={locate(t("settings.sectionPurchases"))}>
                <SectionTitle>{t("settings.sectionPurchases")}</SectionTitle>
                {isPremium ? (
                  <GroupedList>
                    <View key="ads-removed" className="gap-0.5 px-4 py-3">
                      <Text className="text-ink text-base font-medium">
                        {t("settings.adsRemoved")}
                      </Text>
                      <Text className="text-ink-soft text-sm">
                        {t("settings.adsRemovedDescription")}
                      </Text>
                    </View>
                    <View
                      key="instant-hints"
                      className="flex-row items-center justify-between gap-3 px-4 py-3"
                    >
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
                      <BrandSwitch
                        value={settings.instantHintsEnabled}
                        onValueChange={(v) => setSetting("instantHintsEnabled", v)}
                        accessibilityLabel={t("settings.instantHints")}
                        accessibilityHint={t("settings.instantHintsDescription")}
                      />
                    </View>
                  </GroupedList>
                ) : (
                  <>
                    <RemoveAdsButton source="settings" />
                    <Text className="text-ink-soft text-sm">
                      {t("settings.purchaseDescription")}
                    </Text>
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

            <View className="gap-3" onLayout={locate(t("settings.sectionHelp"))}>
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

            <View className="gap-3" onLayout={locate(t("settings.sectionData"))}>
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
        </NativeScrollView>
      </View>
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
