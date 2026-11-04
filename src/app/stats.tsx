import { clsx } from "clsx";
import { useFocusEffect, useLocalSearchParams, useRouter } from "expo-router";
import { useCallback, useRef, useState } from "react";
import { useWindowDimensions } from "react-native";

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
import { SCREENSHOT_MODE } from "@/domain/screenshotMode";
import {
  DAILY_TRACK_DOT,
  DIFFICULTY_DOT,
  DIFFICULTY_LABELS,
} from "@/domain/sudoku/difficultyPresentation";
import { NEW_GAME_DIFFICULTIES } from "@/domain/sudoku/types";
import { formatDuration } from "@/domain/time";
import { announce } from "@/services/announce";
import { getGameStats, type GameStats } from "@/services/statsService";
import { useGameStore } from "@/state/useGameStore";
import { useSettingsStore } from "@/state/useSettingsStore";
import { Pressable, ScrollView, Text, View } from "@/tw";

// The two daily tracks, shown as their own cards so normal and daily never blend.
const DAILY_TRACK_LABELS: Record<DailyTrack, string> = {
  daily: "Daily",
  challenge: "Challenge",
};

const DAILY_TRACK_NOTES: Record<DailyTrack, string> = {
  daily: "Medium · feeds your streak",
  challenge: "Extreme",
};

const RECENT_PAGE_SIZE = 10;

export default function StatsScreen() {
  const router = useRouter();
  const { view } = useLocalSearchParams<{ view?: string }>();
  const settings = useSettingsStore((s) => s.settings);
  const setGame = useGameStore((s) => s.setGame);
  const [stats, setStats] = useState<GameStats | null>(null);
  const [recentGames, setRecentGames] = useState<RecentGame[]>([]);
  const [recentFilter, setRecentFilter] = useState<RecentGameFilter>("all");
  const [recentLimit, setRecentLimit] = useState(RECENT_PAGE_SIZE);
  const [recentHasMore, setRecentHasMore] = useState(false);
  const [recentLoading, setRecentLoading] = useState(false);
  const [statsError, setStatsError] = useState(false);
  const [recentError, setRecentError] = useState(false);
  const [statsReloadKey, setStatsReloadKey] = useState(0);
  const [recentReloadKey, setRecentReloadKey] = useState(0);
  const announceFilterResults = useRef(false);
  // Wide screens (iPad) use a wider column and a single 4-across stat row so the
  // content fills the canvas instead of floating as a narrow strip.
  const { width, fontScale } = useWindowDimensions();
  const large = width >= 700;
  const largeText = fontScale >= 1.6;
  const historyOnly = SCREENSHOT_MODE && view === "history";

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
              const qualifier = rows.length > recentLimit ? " or more" : "";
              announce(
                `${visibleCount}${qualifier} ${visibleCount === 1 ? "game" : "games"} shown`,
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
    }, [recentFilter, recentLimit, recentReloadKey]),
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
      <ScreenHeader title="Stats" onBack={() => router.back()} />

      {stats == null && statsError ? (
        <View className="flex-1 items-center justify-center gap-3 p-8">
          <Text accessibilityLiveRegion="polite" className="text-ink text-center font-medium">
            Couldn’t load your stats
          </Text>
          <Pressable
            onPress={() => setStatsReloadKey((key) => key + 1)}
            accessibilityRole="button"
            className="bg-primary rounded-xl px-5 py-3 active:opacity-80"
          >
            <Text className="text-on-primary font-semibold">Retry</Text>
          </Pressable>
        </View>
      ) : stats == null ? (
        <View accessibilityState={{ busy: true }} className="flex-1 items-center justify-center">
          <Text accessibilityLiveRegion="polite" className="text-ink-soft">
            Loading…
          </Text>
        </View>
      ) : isStatsEmpty(stats) ? (
        <View className="flex-1 items-center justify-center gap-2 p-8">
          <Text className="text-ink text-center text-lg font-medium">No completed puzzles yet</Text>
          <Text className="text-ink-soft text-center">
            {settings.timerEnabled
              ? "Finish a puzzle to start tracking your times. Finish the Daily Puzzle each day to build a streak."
              : "Finish the Daily Puzzle each day to build a streak."}
          </Text>
        </View>
      ) : (
        <ScrollView
          className="flex-1"
          contentContainerClassName={clsx(
            "grow p-6",
            largeText ? "justify-start" : "justify-center",
          )}
        >
          <View
            className={clsx("w-full gap-8 self-center", large ? "max-w-[820px]" : "max-w-[640px]")}
          >
            {/* Normal Puzzles — ordinary play, kept apart from the daily tracks. */}
            {historyOnly ? null : (
              <View className="gap-5">
                <SectionHeading>Normal Puzzles</SectionHeading>

                <FigureRow>
                  <Figure value={String(stats.normal.totalCompleted)} label="Completed" />
                  {settings.mistakeTrackingEnabled && stats.normal.totalCompleted > 0 ? (
                    <Figure
                      value={String(stats.normal.mistakeFreeCompleted)}
                      label="Mistake-free"
                      hint={`${Math.round(
                        (stats.normal.mistakeFreeCompleted / stats.normal.totalCompleted) * 100,
                      )}% of completed`}
                    />
                  ) : null}
                  {settings.timerEnabled ? (
                    <Figure value={formatPlaytime(stats.normal.totalSeconds)} label="Time played" />
                  ) : null}
                </FigureRow>

                <View className="gap-0">
                  <SectionHeading>By Difficulty</SectionHeading>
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
                      return (
                        <MeterRow
                          key={difficulty}
                          first={index === 0}
                          label={DIFFICULTY_LABELS[difficulty]}
                          colorClass={DIFFICULTY_DOT[difficulty]}
                          count={stat.completed}
                          countLabel="done"
                          share={stat.completed / total}
                          detail={
                            settings.timerEnabled && stat.bestSeconds != null
                              ? `best ${formatDuration(stat.bestSeconds)} · avg ${formatDuration(
                                  stat.averageSeconds ?? 0,
                                )}`
                              : undefined
                          }
                        />
                      );
                    });
                  })()}
                </View>
              </View>
            )}

            {/* Daily Puzzles: the streak plus each track on its own. */}
            {historyOnly ? null : (
              <View className="gap-5">
                <SectionHeading>Daily Puzzles</SectionHeading>

                <FigureRow>
                  <Figure
                    value={String(stats.daily.streak.current)}
                    label="Current streak"
                    tone="primary"
                  />
                  <Figure value={String(stats.daily.streak.longest)} label="Longest streak" />
                </FigureRow>

                <View className="gap-0">
                  {(() => {
                    const total = Math.max(
                      1,
                      DAILY_TRACKS.reduce((sum, t) => sum + stats.daily.byTrack[t].completed, 0),
                    );
                    return DAILY_TRACKS.map((track, index) => {
                      const stat = stats.daily.byTrack[track];
                      return (
                        <MeterRow
                          key={track}
                          first={index === 0}
                          label={DAILY_TRACK_LABELS[track]}
                          note={DAILY_TRACK_NOTES[track]}
                          colorClass={DAILY_TRACK_DOT[track]}
                          count={stat.completed}
                          countLabel="done"
                          share={stat.completed / total}
                          detail={
                            settings.timerEnabled && stat.bestSeconds != null
                              ? `best ${formatDuration(stat.bestSeconds)} · avg ${formatDuration(
                                  stat.averageSeconds ?? 0,
                                )}`
                              : undefined
                          }
                        />
                      );
                    });
                  })()}
                </View>
              </View>
            )}

            <RecentGamesSection
              games={recentGames}
              filter={recentFilter}
              hasMore={recentHasMore}
              loading={recentLoading}
              error={recentError}
              settings={settings}
              onFilterChange={changeRecentFilter}
              onShowMore={() => setRecentLimit((limit) => Math.min(100, limit + RECENT_PAGE_SIZE))}
              onRetry={() => setRecentReloadKey((key) => key + 1)}
              onOpen={(game) => void openRecentGame(game)}
            />

            {/* Calm, non-gameplay surface — a single native card below the stats.
                Self-gates on premium / no-fill, so it just renders nothing when
                there's no ad or the user has Remove Ads. */}
            {historyOnly ? null : <NativeAdCard unitId={NATIVE_AD_UNIT_IDS.stats} />}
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

/** Human total playtime, e.g. "2h 14m" / "37m" / "< 1m". */
function formatPlaytime(totalSeconds: number): string {
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  if (hours > 0) {
    return `${hours}h ${minutes}m`;
  }
  if (minutes > 0) {
    return `${minutes}m`;
  }
  return "< 1m";
}
