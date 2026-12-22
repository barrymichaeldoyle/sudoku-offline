import { clsx } from "clsx";
import { useFocusEffect, useLocalSearchParams, useRouter } from "expo-router";
import { useCallback, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { useWindowDimensions } from "react-native";

import { useBookType } from "@/components/BookTitle";
import { NativeAdCard } from "@/components/NativeAdCard";
import { RecentGamesSection } from "@/components/RecentGamesSection";
import { Screen } from "@/components/Screen";
import { ScreenHeader } from "@/components/ScreenHeader";
import { Figure, FigureRow, MeterRow, SectionHeading } from "@/components/StatsPrimitives";
import { getGameById } from "@/data/repositories/gameRepository";
import {
  getRecentGames,
  type RecentGame,
  type RecentGameFilter,
} from "@/data/repositories/statsRepository";
import { NATIVE_AD_UNIT_IDS } from "@/domain/adUnits";
import { DAILY_TRACKS, type DailyTrack } from "@/domain/daily";
import {
  DAILY_TRACK_DIFFICULTY,
  DAILY_TRACK_DOT,
  dailyTrackName,
  DIFFICULTY_DOT,
  difficultyLabel,
} from "@/domain/sudoku/difficultyPresentation";
import { NEW_GAME_DIFFICULTIES } from "@/domain/sudoku/types";
import { formatDuration } from "@/domain/time";
import { useAnnounceWhen } from "@/hooks/useAnnounceWhen";
import { useLayoutSize } from "@/hooks/useLayoutSize";
import i18n, { getCurrentLocale } from "@/i18n";
import { formatNumber, formatPercent, formatSpokenDuration } from "@/i18n/format";
import { announce } from "@/services/announce";
import { getGameStats, type GameStats } from "@/services/statsService";
import { useGameStore } from "@/state/useGameStore";
import { useSettingsStore } from "@/state/useSettingsStore";
import { Pressable, ScrollView, Text, View } from "@/tw";

/**
 * The note beside each daily track's name. Only the Daily Puzzle builds the
 * streak, so only it says so. Evaluated on render to follow the language.
 */
function dailyTrackNote(track: DailyTrack): string {
  const difficulty = difficultyLabel(DAILY_TRACK_DIFFICULTY[track]);
  return track === "daily" ? i18n.t("stats.trackNoteDaily", { difficulty }) : difficulty;
}

/** "best 03:10 · avg 04:05" on screen, and in words for screen readers. */
function bestAndAverage(bestSeconds: number, averageSeconds: number) {
  return {
    visible: i18n.t("stats.bestAverage", {
      best: formatDuration(bestSeconds),
      average: formatDuration(averageSeconds),
    }),
    spoken: i18n.t("stats.bestAverageSpoken", {
      best: formatSpokenDuration(bestSeconds),
      average: formatSpokenDuration(averageSeconds),
    }),
  };
}

const RECENT_PAGE_SIZE = 10;

export default function StatsScreen() {
  const router = useRouter();
  const { view } = useLocalSearchParams<{ view?: string }>();
  const settings = useSettingsStore((s) => s.settings);
  const setGame = useGameStore((s) => s.setGame);
  const { t } = useTranslation();
  const [stats, setStats] = useState<GameStats | null>(null);
  const [recentGames, setRecentGames] = useState<RecentGame[]>([]);
  const [recentFilter, setRecentFilter] = useState<RecentGameFilter>("all");
  const [recentLimit, setRecentLimit] = useState(RECENT_PAGE_SIZE);
  const [recentHasMore, setRecentHasMore] = useState(false);
  const [recentLoading, setRecentLoading] = useState(false);
  const [statsError, setStatsError] = useState(false);
  useAnnounceWhen(stats == null && statsError, t("stats.loadError"));
  const [recentError, setRecentError] = useState(false);
  const [statsReloadKey, setStatsReloadKey] = useState(0);
  const [recentReloadKey, setRecentReloadKey] = useState(0);
  const announceFilterResults = useRef(false);
  // Keep puzzle totals and difficulty beside daily play and recent games on
  // wide windows. Large text returns to one column to preserve reading space.
  const { fontScale, width } = useWindowDimensions();
  const { large } = useLayoutSize();
  const largeText = fontScale >= 1.6;
  const historyOnly = view === "history";
  const gallery = width >= 600 && !largeText;
  const columns = width >= 800 && fontScale < 1.4;
  const type = useBookType();

  useFocusEffect(
    useCallback(() => {
      void statsReloadKey;
      let cancelled = false;
      setStatsError(false);
      getGameStats()
        .then((nextStats) => {
          if (!cancelled) setStats(nextStats);
        })
        .catch(() => {
          if (!cancelled) setStatsError(true);
        });
      return () => {
        cancelled = true;
      };
    }, [statsReloadKey]),
  );

  useFocusEffect(
    useCallback(() => {
      void recentReloadKey;
      let cancelled = false;
      setRecentLoading(true);
      setRecentError(false);
      getRecentGames({ filter: recentFilter, limit: recentLimit + 1 })
        .then((rows) => {
          if (!cancelled) {
            setRecentHasMore(rows.length > recentLimit);
            setRecentGames(rows.slice(0, recentLimit));
            if (announceFilterResults.current) {
              const visibleCount = Math.min(rows.length, recentLimit);
              // The count is what is on screen; "more available" says the list goes on.
              announce(
                rows.length > recentLimit
                  ? t("stats.gamesShownMore", { count: visibleCount })
                  : t("stats.gamesShown", { count: visibleCount }),
              );
              announceFilterResults.current = false;
            }
          }
        })
        .catch(() => {
          if (!cancelled) {
            setRecentHasMore(false);
            setRecentGames([]);
            setRecentError(true);
            announceFilterResults.current = false;
          }
        })
        .finally(() => {
          if (!cancelled) setRecentLoading(false);
        });
      return () => {
        cancelled = true;
      };
    }, [recentFilter, recentLimit, recentReloadKey, t]),
  );

  const changeRecentFilter = useCallback((filter: RecentGameFilter) => {
    announceFilterResults.current = true;
    setRecentFilter(filter);
    setRecentLimit(RECENT_PAGE_SIZE);
  }, []);

  const openRecentGame = useCallback(
    async (recent: RecentGame) => {
      if (!recent.canReopen) {
        return;
      }
      const game = await getGameById(recent.gameId);
      if (!game) {
        return;
      }
      setGame(game);
      router.push({ pathname: "/game/[gameId]", params: { gameId: game.id } });
    },
    [router, setGame],
  );

  return (
    <Screen className="bg-canvas flex-1">
      <ScreenHeader
        title={gallery ? t("home.title") : t("stats.title")}
        onBack={() => router.back()}
      />

      {stats == null && statsError ? (
        <View className="flex-1 items-center justify-center gap-3 p-8">
          <Text accessibilityLiveRegion="polite" className="text-ink text-center font-medium">
            {t("stats.loadError")}
          </Text>
          <Pressable
            onPress={() => setStatsReloadKey((key) => key + 1)}
            accessibilityRole="button"
            className="bg-primary rounded-xl px-5 py-3 active:opacity-80"
          >
            <Text className="text-on-primary font-semibold">{t("common.retry")}</Text>
          </Pressable>
        </View>
      ) : stats == null ? (
        <View accessibilityState={{ busy: true }} className="flex-1 items-center justify-center">
          <Text accessibilityLiveRegion="polite" className="text-ink-soft">
            {t("common.loading")}
          </Text>
        </View>
      ) : isStatsEmpty(stats) ? (
        <View className="flex-1 items-center justify-center gap-2 p-8">
          <Text className="text-ink text-center text-lg font-medium">{t("stats.emptyTitle")}</Text>
          <Text className="text-ink-soft text-center">
            {settings.timerEnabled ? t("stats.emptyWithTimer") : t("stats.emptyNoTimer")}
          </Text>
        </View>
      ) : (
        <ScrollView
          className="flex-1"
          contentContainerClassName={clsx(
            "grow p-6",
            large || largeText ? "justify-start" : "justify-center",
          )}
        >
          <View
            className={clsx(
              "w-full gap-8 self-center",
              gallery ? "max-w-[1160px] gap-10" : "max-w-[640px]",
            )}
          >
            {gallery && !historyOnly && (
              <Text style={type} className="text-ink text-5xl">
                {t("stats.title")}
              </Text>
            )}
            {!historyOnly && (
              <View className={columns ? "flex-row gap-10" : "gap-8"}>
                {/* Puzzles: ordinary play, kept apart from the daily tracks. */}
                <View className={clsx("gap-5", columns && "flex-1")}>
                  <SectionHeading>{t("stats.puzzlesHeading")}</SectionHeading>

                  <FigureRow>
                    <Figure
                      value={formatNumber(stats.normal.totalCompleted)}
                      label={t("stats.completed")}
                    />
                    {settings.mistakeTrackingEnabled && stats.normal.totalCompleted > 0 ? (
                      <Figure
                        value={formatNumber(stats.normal.mistakeFreeCompleted)}
                        label={t("stats.mistakeFree")}
                        hint={t("stats.mistakeFreeShare", {
                          percent: formatPercent(
                            (stats.normal.mistakeFreeCompleted / stats.normal.totalCompleted) * 100,
                          ),
                        })}
                      />
                    ) : null}
                    {settings.timerEnabled ? (
                      <Figure
                        value={formatPlaytime(stats.normal.totalSeconds)}
                        spokenValue={formatSpokenPlaytime(stats.normal.totalSeconds)}
                        label={t("stats.timePlayed")}
                      />
                    ) : null}
                  </FigureRow>

                  <View className="gap-0">
                    <SectionHeading>{t("stats.byDifficulty")}</SectionHeading>
                    {(() => {
                      // Bars show each difficulty's share of all completions —
                      // the reading the donut used to carry — attached to the row
                      // that already holds the exact count.
                      const total = Math.max(
                        1,
                        NEW_GAME_DIFFICULTIES.reduce(
                          (sum, d) => sum + stats.normal.byDifficulty[d].completed,
                          0,
                        ),
                      );
                      return NEW_GAME_DIFFICULTIES.map((difficulty, index) => {
                        const stat = stats.normal.byDifficulty[difficulty];
                        const label = difficultyLabel(difficulty);
                        const times =
                          settings.timerEnabled && stat.bestSeconds != null
                            ? bestAndAverage(stat.bestSeconds, stat.averageSeconds ?? 0)
                            : null;
                        return (
                          <MeterRow
                            key={difficulty}
                            first={index === 0}
                            label={label}
                            spoken={[
                              label,
                              t("stats.doneCount", { count: stat.completed }),
                              times?.spoken,
                            ]
                              .filter(Boolean)
                              .join(t("listSeparator"))}
                            colorClass={DIFFICULTY_DOT[difficulty]}
                            count={stat.completed}
                            countLabel={t("stats.done", { count: stat.completed })}
                            share={stat.completed / total}
                            detail={times?.visible}
                          />
                        );
                      });
                    })()}
                  </View>
                </View>

                <View className={clsx("gap-8", columns && "flex-1")}>
                  {/* Daily Puzzles: the streak plus each track on its own. */}
                  <View className="gap-5">
                    <SectionHeading>{t("stats.dailyHeading")}</SectionHeading>

                    <FigureRow>
                      <Figure
                        value={formatNumber(stats.daily.streak.current)}
                        label={t("stats.currentStreak")}
                        tone="primary"
                      />
                      <Figure
                        value={formatNumber(stats.daily.streak.longest)}
                        label={t("stats.longestStreak")}
                      />
                    </FigureRow>

                    {gallery && (
                      <View className="flex-row gap-2">
                        {stats.daily.week.map(({ dateKey, completed }) => {
                          const date = new Date(dateKey + "T12:00:00");
                          const locale = getCurrentLocale().formatTag;
                          return (
                            <View
                              key={dateKey}
                              accessible
                              accessibilityLabel={date.toLocaleDateString(locale)}
                              accessibilityState={{ checked: completed }}
                              accessibilityRole="checkbox"
                              className="flex-1 items-center gap-1"
                            >
                              <Text className="text-ink-soft text-sm">
                                {date.toLocaleDateString(locale, { weekday: "short" })}
                              </Text>
                              <View
                                className={clsx(
                                  "h-11 w-11 items-center justify-center rounded-full",
                                  completed ? "bg-primary" : "bg-surface-muted",
                                )}
                              >
                                <Text
                                  className={clsx(
                                    "text-lg font-bold",
                                    completed ? "text-on-primary" : "text-ink",
                                  )}
                                >
                                  {date.getDate()}
                                </Text>
                              </View>
                            </View>
                          );
                        })}
                      </View>
                    )}
                    <View className="gap-0">
                      {(() => {
                        const total = Math.max(
                          1,
                          DAILY_TRACKS.reduce(
                            (sum, tr) => sum + stats.daily.byTrack[tr].completed,
                            0,
                          ),
                        );
                        return DAILY_TRACKS.map((track, index) => {
                          const stat = stats.daily.byTrack[track];
                          const label = dailyTrackName(track);
                          const note = dailyTrackNote(track);
                          const times =
                            settings.timerEnabled && stat.bestSeconds != null
                              ? bestAndAverage(stat.bestSeconds, stat.averageSeconds ?? 0)
                              : null;
                          return (
                            <MeterRow
                              key={track}
                              first={index === 0}
                              label={label}
                              note={note}
                              spoken={[
                                label,
                                note,
                                t("stats.doneCount", { count: stat.completed }),
                                times?.spoken,
                              ]
                                .filter(Boolean)
                                .join(t("listSeparator"))}
                              colorClass={DAILY_TRACK_DOT[track]}
                              count={stat.completed}
                              countLabel={t("stats.done", { count: stat.completed })}
                              share={stat.completed / total}
                              detail={times?.visible}
                            />
                          );
                        });
                      })()}
                    </View>
                  </View>
                </View>
              </View>
            )}
            <View className="gap-6">
              <RecentGamesSection
                onViewAll={
                  gallery && !historyOnly
                    ? () => router.push({ pathname: "/stats", params: { view: "history" } })
                    : undefined
                }
                games={recentGames}
                filter={recentFilter}
                hasMore={recentHasMore}
                loading={recentLoading}
                error={recentError}
                settings={settings}
                onFilterChange={changeRecentFilter}
                onShowMore={() =>
                  setRecentLimit((limit) => Math.min(100, limit + RECENT_PAGE_SIZE))
                }
                onRetry={() => setRecentReloadKey((key) => key + 1)}
                onOpen={(game) => void openRecentGame(game)}
              />

              {/* Calm, non-gameplay surface — a single native card below the stats.
                Self-gates on premium / no-fill, so it just renders nothing when
                there's no ad or the user has Remove Ads. */}
              {historyOnly ? null : <NativeAdCard unitId={NATIVE_AD_UNIT_IDS.stats} />}
            </View>
          </View>
        </ScrollView>
      )}
    </Screen>
  );
}

/** No play at all — neither a normal completion nor a completed daily on any track. */
function isStatsEmpty(stats: GameStats): boolean {
  return (
    stats.normal.totalCompleted === 0 &&
    DAILY_TRACKS.every((t) => stats.daily.byTrack[t].completed === 0)
  );
}

/** Compact total playtime, e.g. "2h 14m" / "37m" / "< 1m". */
function formatPlaytime(totalSeconds: number): string {
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  if (hours > 0) {
    return i18n.t("stats.playtimeHoursMinutes", { hours, minutes });
  }
  if (minutes > 0) {
    return i18n.t("stats.playtimeMinutes", { minutes });
  }
  return i18n.t("stats.playtimeUnderMinute");
}

/** The same playtime in words, to the minute: "2 hours 14 minutes". */
function formatSpokenPlaytime(totalSeconds: number): string {
  if (totalSeconds < 60) {
    return i18n.t("stats.playtimeUnderMinuteSpoken");
  }
  return formatSpokenDuration(Math.floor(totalSeconds / 60) * 60);
}
