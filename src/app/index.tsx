import type { DailyTrack } from "@/domain/daily";

import { clsx } from "clsx";
import { Redirect, useFocusEffect, useLocalSearchParams, useRouter } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Alert, useWindowDimensions } from "react-native";

import { AppMark } from "@/components/AppMark";
import { BookTitle, useBookType } from "@/components/BookTitle";
import { Screen } from "@/components/Screen";
import { SimpleIcon } from "@/components/SimpleIcon";
import { getCompletedDailyDateKeys, getDailyProgress } from "@/data/repositories/dailyRepository";
import {
  abandonGame,
  getGameById,
  getResumableGamesByDifficulty,
} from "@/data/repositories/gameRepository";
import { getRandomPuzzleByDifficulty } from "@/data/repositories/puzzleRepository";
import { computeStreak } from "@/domain/streak";
import { completionPercent } from "@/domain/sudoku/board";
import { dailyTrackName, difficultyLabel } from "@/domain/sudoku/difficultyPresentation";
import {
  NEW_GAME_DIFFICULTIES,
  type Difficulty,
  type GameState,
  type Puzzle,
} from "@/domain/sudoku/types";
import { formatDuration } from "@/domain/time";
import { useAnnounceWhen } from "@/hooks/useAnnounceWhen";
import { bookLayoutFor, useLayoutSize } from "@/hooks/useLayoutSize";
import i18n, { getCurrentLocale } from "@/i18n";
import { formatPercent, formatSpokenDuration } from "@/i18n/format";
import { track } from "@/services/analyticsService";
import { getDailyPuzzle, getLocalDateKey } from "@/services/dailyService";
import { launchPuzzle } from "@/services/gameLauncher";
import { useGameStore } from "@/state/useGameStore";
import { useSettingsStore } from "@/state/useSettingsStore";
import { Pressable, ScrollView, Text, View } from "@/tw";

type DailyCardState = {
  game: GameState | null;
  completed: boolean;
};

export default function Home() {
  const type = useBookType();
  const router = useRouter();
  const { t } = useTranslation();
  const [expanded, setExpanded] = useState(false);
  const { height, width, fontScale } = useWindowDimensions();
  const layout = bookLayoutFor(width, height, fontScale);
  const spread = layout === "spread";
  const portrait = layout === "portrait";
  const book = layout !== "single";
  const [today, setToday] = useState(() => new Date());
  const date = new Intl.DateTimeFormat(getCurrentLocale().formatTag, {
    weekday: "long",
    day: "numeric",
    month: "long",
  }).format(today);
  const { large } = useLayoutSize();
  const largeText = fontScale >= 1.6;
  // `daily=1` arrives from a daily-reminder notification tap (see
  // notificationService); it means "take me to today's Daily Puzzle".
  const params = useLocalSearchParams<{ daily?: string }>();
  const setGame = useGameStore((s) => s.setGame);
  const settings = useSettingsStore((s) => s.settings);
  const hydrated = useSettingsStore((s) => s.hydrated);
  const onboardingComplete = useSettingsStore((s) => s.onboardingComplete);
  const [resumables, setResumables] = useState<Partial<Record<Difficulty, GameState>>>({});
  const savedCount = Object.keys(resumables).length;
  const coverHeight = height * (expanded ? 0.2 : Math.max(0.2, 0.36 - savedCount * 0.04));
  const [dailyCards, setDailyCards] = useState<Record<DailyTrack, DailyCardState>>({
    daily: { game: null, completed: false },
    challenge: { game: null, completed: false },
  });
  const [streak, setStreak] = useState(0);
  const [busy, setBusy] = useState(false);
  const [homeLoading, setHomeLoading] = useState(true);
  const [homeLoaded, setHomeLoaded] = useState(false);
  const [homeError, setHomeError] = useState(false);
  useAnnounceWhen(homeError, t("home.loadError"));
  const [homeReloadKey, setHomeReloadKey] = useState(0);

  useFocusEffect(
    useCallback(() => {
      void homeReloadKey;
      let cancelled = false;
      const loadHome = async () => {
        setToday(new Date());
        setHomeLoading(true);
        setHomeError(false);
        try {
          const [byDifficulty, daily, challenge, dailyKeys] = await Promise.all([
            getResumableGamesByDifficulty(),
            loadDailyCard("daily"),
            loadDailyCard("challenge"),
            getCompletedDailyDateKeys("daily"),
          ]);
          if (!cancelled) {
            setResumables(byDifficulty);
            setDailyCards({ daily, challenge });
            setStreak(computeStreak(dailyKeys, getLocalDateKey()).current);
            setHomeLoaded(true);
          }
        } catch {
          if (!cancelled) {
            setHomeError(true);
          }
        } finally {
          if (!cancelled) {
            setHomeLoading(false);
          }
        }
      };
      void loadHome();
      return () => {
        cancelled = true;
      };
    }, [homeReloadKey]),
  );

  const openGame = useCallback(
    (game: GameState) => {
      setGame(game);
      router.push({ pathname: "/game/[gameId]", params: { gameId: game.id } });
    },
    [router, setGame],
  );

  const startFromPuzzle = useCallback(
    async (
      loadPuzzle: () => Promise<Puzzle | null>,
      dailyTrack?: DailyTrack,
      existingGame?: GameState | null,
    ) => {
      if (busy || (!homeLoaded && homeLoading) || homeError) return;
      if (
        existingGame &&
        existingGame.status !== "completed" &&
        existingGame.status !== "abandoned"
      ) {
        openGame(existingGame);
        return;
      }
      setBusy(true);
      try {
        const game = await launchPuzzle(loadPuzzle, { dailyTrack });
        if (game) {
          openGame(game);
        }
      } catch {
        Alert.alert(i18n.t("home.openError"), i18n.t("common.tryAgain"));
      } finally {
        setBusy(false);
      }
    },
    [busy, homeError, homeLoaded, homeLoading, openGame],
  );

  // Start a fresh (non-daily) game of the given difficulty. If that difficulty
  // already has a game in progress, confirm first and abandon it (which never
  // touches stats). Other difficulties' games are untouched.
  const startNewGame = useCallback(
    (difficulty: Difficulty) => {
      const existing = resumables[difficulty];
      const start = async () => {
        if (busy || (!homeLoaded && homeLoading) || homeError) return;
        setBusy(true);
        try {
          if (existing) {
            await abandonGame(existing.id);
            void track("puzzle_abandoned", { difficulty: existing.difficulty });
          }
          const game = await launchPuzzle(() => getRandomPuzzleByDifficulty(difficulty));
          if (game) {
            openGame(game);
          }
        } catch {
          Alert.alert(i18n.t("home.startError"), i18n.t("common.tryAgain"));
        } finally {
          setBusy(false);
        }
      };
      if (existing) {
        Alert.alert(
          i18n.t("home.newGameTitle"),
          i18n.t("home.newGameBody", { difficulty: difficultyLabel(difficulty) }),
          [
            { text: i18n.t("common.cancel"), style: "cancel" },
            { text: i18n.t("home.startNew"), style: "destructive", onPress: () => void start() },
          ],
        );
        return;
      }
      void start();
    },
    [resumables, busy, homeError, homeLoaded, homeLoading, openGame],
  );

  // Row tap: resume that difficulty's game in progress, or start a fresh one.
  const pressDifficulty = useCallback(
    (difficulty: Difficulty) => {
      const existing = resumables[difficulty];
      if (existing) {
        openGame(existing);
      } else {
        startNewGame(difficulty);
      }
    },
    [resumables, openGame, startNewGame],
  );

  // Reminder tap deep link: resume (or start) today's daily, then drop the
  // param so it fires once. Loads progress fresh so an in-progress daily resumes
  // rather than getting replaced by a new game.
  const dailyLinkHandled = useRef(false);
  useEffect(() => {
    if (params.daily !== "1" || !hydrated || !onboardingComplete || dailyLinkHandled.current) {
      return;
    }
    dailyLinkHandled.current = true;
    router.setParams({ daily: undefined });
    void (async () => {
      const card = await loadDailyCard("daily");
      if (card.completed) {
        return; // Already done today — just land on Home.
      }
      await startFromPuzzle(() => getDailyPuzzle("daily"), "daily", card.game);
    })();
  }, [params.daily, hydrated, onboardingComplete, router, startFromPuzzle]);

  // First launch: send the player to the minimal-vs-full setup screen.
  if (hydrated && !onboardingComplete) {
    return <Redirect href="/onboarding" />;
  }

  return (
    <Screen className="bg-cover-paper flex-1">
      <ScrollView
        className="flex-1"
        contentContainerClassName={
          book ? "grow justify-center p-8" : "grow justify-center px-6 py-3"
        }
      >
        <View
          className={clsx(
            "w-full self-center",
            spread
              ? "max-w-[1320px] flex-row items-center gap-12"
              : portrait
                ? "max-w-[940px] gap-10"
                : "max-w-[540px]",
          )}
        >
          <View className={spread ? "flex-1" : "w-full"}>
            <BookTitle
              size={
                book
                  ? Math.min(width * (spread ? 0.13 : 0.21), height * 0.18, 210)
                  : Math.min((width - 48) * 0.31, height * 0.14, 162)
              }
            />
            <View className="mb-3">
              <AppMark
                height={
                  book
                    ? Math.min(height * (spread ? 0.56 : 0.36), width * (spread ? 0.42 : 0.65), 560)
                    : Math.min((width - 48) * 0.9, coverHeight, 440)
                }
              />
            </View>
          </View>
          <View className={spread ? "flex-1" : "w-full"}>
            <View className={portrait ? "flex-row gap-12" : "w-full"}>
              <View className={portrait ? "flex-1 gap-4" : "w-full"}>
                <View className="flex-row flex-wrap items-center justify-between gap-1 pb-3">
                  <Text
                    className={clsx(
                      "text-ink font-rounded font-bold",
                      large ? "text-2xl" : "text-lg",
                    )}
                  >
                    {date}
                  </Text>
                  {streak > 0 && (
                    <Text className="text-ink font-rounded font-semibold">
                      {t("home.streak", { count: streak })}
                    </Text>
                  )}
                </View>
                {homeError ? (
                  <View
                    accessibilityLiveRegion="polite"
                    className="border-danger/40 bg-surface items-center gap-2 rounded-2xl border px-4 py-3"
                  >
                    <Text className="text-ink text-center font-medium">{t("home.loadError")}</Text>
                    <Pressable
                      onPress={() => setHomeReloadKey((key) => key + 1)}
                      accessibilityRole="button"
                      accessibilityLabel={t("common.retry")}
                      accessibilityHint={t("home.retryHint")}
                      className="px-4 py-1 active:opacity-70"
                    >
                      <Text className="text-primary font-semibold">{t("common.retry")}</Text>
                    </Pressable>
                  </View>
                ) : homeLoading && !homeLoaded ? (
                  <Text
                    accessibilityLiveRegion="polite"
                    className="text-ink-soft text-center text-sm"
                  >
                    {t("home.loadingGames")}
                  </Text>
                ) : null}

                <View className="gap-2">
                  <DailyCard
                    track="daily"
                    title={dailyTrackName("daily")}
                    progress={dailyCards.daily}
                    streak={streak}
                    settings={settings}
                    disabled={(!homeLoaded && homeLoading) || homeError || busy}
                    onPress={() =>
                      dailyCards.daily.completed && dailyCards.daily.game
                        ? openGame(dailyCards.daily.game)
                        : startFromPuzzle(
                            () => getDailyPuzzle("daily"),
                            "daily",
                            dailyCards.daily.game,
                          )
                    }
                  />
                  <DailyCard
                    track="challenge"
                    title={dailyTrackName("challenge")}
                    progress={dailyCards.challenge}
                    settings={settings}
                    disabled={(!homeLoaded && homeLoading) || homeError || busy}
                    onPress={() =>
                      dailyCards.challenge.completed && dailyCards.challenge.game
                        ? openGame(dailyCards.challenge.game)
                        : startFromPuzzle(
                            () => getDailyPuzzle("challenge"),
                            "challenge",
                            dailyCards.challenge.game,
                          )
                    }
                  />
                </View>
              </View>
              <View className={portrait ? "flex-1" : "w-full"}>
                {book ? (
                  <Text
                    accessibilityRole="header"
                    style={type}
                    className="text-ink border-ink border-b pb-3 text-3xl"
                  >
                    {t("game.newGame")}
                  </Text>
                ) : (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityState={{ expanded }}
                    onPress={() => setExpanded(!expanded)}
                    className="border-ink flex-row items-center gap-2 border-t border-b py-3 active:opacity-70"
                  >
                    <Text style={type} className="text-ink flex-1 text-2xl">
                      {t("game.newGame")}
                    </Text>
                    <View style={{ transform: [{ rotate: expanded ? "180deg" : "0deg" }] }}>
                      <SimpleIcon tone="ink" name="down" size={24} />
                    </View>
                  </Pressable>
                )}
                {NEW_GAME_DIFFICULTIES.filter(
                  (difficulty) => book || expanded || resumables[difficulty],
                ).map((difficulty, index) => (
                  <DifficultyRow
                    key={difficulty}
                    difficulty={difficulty}
                    game={resumables[difficulty] ?? null}
                    settings={settings}
                    compact={!large}
                    divider={index > 0}
                    disabled={(!homeLoaded && homeLoading) || homeError || busy}
                    onPress={() => pressDifficulty(difficulty)}
                    onNewGame={() => startNewGame(difficulty)}
                  />
                ))}
              </View>
            </View>
            <View
              className={clsx(
                book && "border-ink border-t",
                "mt-2 justify-between gap-3",
                !largeText && "flex-row",
              )}
            >
              <MiniButton
                label={t("home.stats")}
                icon="stats"
                onPress={() => router.push("/stats")}
              />
              <MiniButton
                label={t("home.settings")}
                icon="settings"
                onPress={() => router.push("/settings")}
              />
            </View>
          </View>
        </View>
      </ScrollView>
    </Screen>
  );
}

async function loadDailyCard(track: DailyTrack): Promise<DailyCardState> {
  const progress = await getDailyProgress(getLocalDateKey(), track);
  const game = progress?.gameId ? await getGameById(progress.gameId) : null;
  return { game, completed: progress?.completedAt != null };
}

/**
 * One entry in the Puzzles list: starts a fresh game of its difficulty, or —
 * when that difficulty has a game in progress — resumes it, showing the run's
 * progress and offering a small "New" action to deliberately start over. One
 * slot per difficulty, so switching between an Easy and an Expert solve never
 * loses either.
 */
function DifficultyRow({
  difficulty,
  game,
  settings,
  compact = false,
  divider = false,
  disabled = false,
  onPress,
  onNewGame,
}: {
  difficulty: Difficulty;
  game: GameState | null;
  settings: { timerEnabled: boolean; mistakeTrackingEnabled: boolean };
  compact?: boolean;
  divider?: boolean;
  disabled?: boolean;
  onPress: () => void;
  onNewGame: () => void;
}) {
  const label = difficultyLabel(difficulty);
  const { t } = useTranslation();
  const description = t(`home.difficultyHint.${difficulty}`);
  const percent = game ? formatPercent(completionPercent(game.values, game.givens)) : null;
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      // What the row is goes in the label, what tapping does in the hint. The
      // description is read too: this label replaces the visible text.
      accessibilityLabel={[
        label,
        percent ? t("home.percentComplete", { percent }) : description,
      ].join(t("listSeparator"))}
      accessibilityHint={game ? t("home.resumeHint") : t("home.startHint")}
      accessibilityState={{ disabled }}
      // The row is one accessibility element, which hides the nested New
      // pressable from screen readers; expose it as a custom action instead.
      accessibilityActions={
        game
          ? [{ name: "newGame", label: t("home.newGameLabel", { difficulty: label }) }]
          : undefined
      }
      onAccessibilityAction={(e) => {
        if (!disabled && e.nativeEvent.actionName === "newGame") {
          onNewGame();
        }
      }}
      className={clsx(
        "flex-row items-center gap-3 active:opacity-70",
        compact ? "py-2" : "py-4",
        divider && "border-ink/25 border-t",
        disabled && "opacity-50",
      )}
    >
      <View className={clsx("flex-1 gap-1", game && "flex-row flex-wrap items-baseline gap-x-3")}>
        <Text
          className={clsx("text-ink font-rounded font-bold", compact ? "text-base" : "text-xl")}
        >
          {label}
        </Text>
        <Text className={clsx("text-ink", compact ? "text-sm" : "text-base")}>
          {game ? progressDetail(game, settings) : description}
        </Text>
      </View>
      {game ? (
        <Pressable
          onPress={onNewGame}
          disabled={disabled}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel={t("home.newGameLabel", { difficulty: label })}
          className={clsx(
            "border-ink/40 rounded-full border px-3 py-1.5",
            disabled ? "opacity-50" : "active:opacity-70",
          )}
        >
          <Text className="text-ink text-sm font-semibold">{t("home.newButton")}</Text>
        </Pressable>
      ) : (
        <SimpleIcon name="forward" tone="muted" size={20} />
      )}
    </Pressable>
  );
}

function DailyCard({
  track,
  title,
  progress,
  streak = 0,
  settings,
  disabled = false,
  onPress,
}: {
  track: DailyTrack;
  title: string;
  progress: DailyCardState;
  streak?: number;
  settings: { timerEnabled: boolean; mistakeTrackingEnabled: boolean };
  disabled?: boolean;
  onPress: () => void;
}) {
  const { t } = useTranslation();
  const type = useBookType();
  const { large } = useLayoutSize();
  const { game, completed } = progress;
  const primary = track === "daily";
  const inactive = disabled || (completed && !game);
  const time = game && settings.timerEnabled ? formatDuration(game.elapsedSeconds) : null;
  const status = completed ? (game ? t("home.viewResult") : t("home.doneForToday")) : null;
  const detail = status
    ? time
      ? t("home.footerWithTime", { time, status })
      : status
    : game
      ? t("home.resume", { detail: progressDetail(game, settings) })
      : null;
  const facts = [
    title,
    !primary && t("home.extremeDifficulty"),
    completed
      ? t("home.completedToday")
      : game
        ? t("home.percentComplete", {
            percent: formatPercent(completionPercent(game.values, game.givens)),
          })
        : t("home.notStarted"),
    game && settings.timerEnabled && formatSpokenDuration(game.elapsedSeconds),
    streak > 0 && t("home.streak", { count: streak }),
  ];
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      disabled={inactive}
      accessibilityState={{ disabled: inactive, busy: disabled }}
      accessibilityLabel={facts.filter(Boolean).join(t("listSeparator"))}
      accessibilityHint={
        completed
          ? game
            ? t("home.viewResultHint")
            : undefined
          : game
            ? t("home.dailyResumeHint")
            : t("home.dailyStartHint")
      }
      className={clsx(
        "flex-row items-center gap-2 py-3 active:opacity-75",
        primary && "bg-primary justify-center rounded-[32px] px-6",
        disabled && "opacity-50",
      )}
    >
      <View className={primary ? "shrink items-center" : "flex-1"}>
        <Text
          style={type}
          className={clsx(
            large ? "text-3xl" : "text-2xl",
            primary ? "text-on-primary text-center" : "text-ink",
          )}
        >
          {title}
        </Text>
        {detail && (
          <Text
            className={clsx(
              "text-sm font-medium",
              primary ? "text-on-primary text-center" : "text-ink",
            )}
          >
            {detail}
          </Text>
        )}
      </View>
      <SimpleIcon
        tone={primary ? "onPrimary" : "ink"}
        name={completed ? "check" : "arrow"}
        size={24}
      />
    </Pressable>
  );
}

function MiniButton({
  label,
  icon,
  onPress,
}: {
  label: string;
  icon: "stats" | "settings";
  onPress: () => void;
}) {
  const { large } = useLayoutSize();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      className={clsx("flex-row items-center gap-2 active:opacity-80", large ? "py-4" : "py-3.5")}
    >
      <SimpleIcon name={icon} tone="ink" size={20} />
      <Text className={clsx("text-ink font-semibold", large ? "text-lg" : "text-base")}>
        {label}
      </Text>
    </Pressable>
  );
}

/** Progress without the difficulty (used where difficulty is already implied,
 * e.g. the daily cards): "62% · 03:21 · 1 mistake". */
function progressDetail(
  game: GameState,
  settings: { timerEnabled: boolean; mistakeTrackingEnabled: boolean },
): string {
  const parts = [formatPercent(completionPercent(game.values, game.givens))];
  if (settings.timerEnabled) {
    parts.push(formatDuration(game.elapsedSeconds));
  }
  if (settings.mistakeTrackingEnabled && game.mistakes > 0) {
    parts.push(i18n.t("home.mistakes", { count: game.mistakes }));
  }
  return parts.join(i18n.t("common.dotSeparator"));
}
