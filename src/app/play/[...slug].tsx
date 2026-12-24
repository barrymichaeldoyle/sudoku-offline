import type { DailyTrack } from "@/domain/daily";
import type { ParsedChallenge } from "@/domain/shareLink";
import type { GameState, Puzzle } from "@/domain/sudoku/types";

import { useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useRef } from "react";
import { useTranslation } from "react-i18next";
import { ActivityIndicator, Linking, Platform } from "react-native";

import { AppMark } from "@/components/AppMark";
import { Screen } from "@/components/Screen";
import { SimpleIcon, type SimpleIconName } from "@/components/SimpleIcon";
import { getDailyProgress } from "@/data/repositories/dailyRepository";
import { getGameById } from "@/data/repositories/gameRepository";
import { getPuzzleById, getRandomPuzzleByDifficulty } from "@/data/repositories/puzzleRepository";
import { APP_SCHEME, parseChallengeRoute, STORE_URLS } from "@/domain/shareLink";
import { dailyTrackName, difficultyLabel } from "@/domain/sudoku/difficultyPresentation";
import { formatDuration } from "@/domain/time";
import { formatSpokenDuration } from "@/i18n/format";
import { track } from "@/services/analyticsService";
import { getDailyPuzzle } from "@/services/dailyService";
import { launchPuzzle } from "@/services/gameLauncher";
import { useGameStore } from "@/state/useGameStore";
import { Pressable, Text, View } from "@/tw";

type PlayParams = {
  slug?: string | string[];
  t?: string | string[];
  m?: string | string[];
  d?: string | string[];
};

/**
 * Resolve a shared link to a concrete puzzle. A `puzzle` link is by id, with a
 * same-difficulty fallback for recipients on a different pack version; a
 * `daily`/`challenge` link is re-derived deterministically from its date so it
 * matches every install and needs no payload.
 */
async function resolveChallengePuzzle(parsed: ParsedChallenge): Promise<Puzzle | null> {
  if (parsed.kind === "puzzle") {
    const byId = await getPuzzleById(parsed.ref);
    if (byId) {
      return byId;
    }
    return parsed.difficulty ? getRandomPuzzleByDifficulty(parsed.difficulty) : null;
  }
  const track = parsed.kind === "challenge" ? "challenge" : "daily";
  return getDailyPuzzle(track, parsed.ref);
}

/**
 * Resolve the concrete game to open for a shared link. For a shared
 * daily/challenge the recipient may already have their *own* game for that exact
 * date+track (started or completed from Home) — reopen that one so they land on
 * the puzzle they actually played, complete with their result and the "beat
 * this" verdict, instead of a blank one-off copy. This only *reads* the daily
 * progress; a shared link still never records or alters the recipient's streak,
 * so unplayed dailies fall through to a fresh one-off game as before.
 */
async function resolveChallengeGame(parsed: ParsedChallenge): Promise<GameState | null> {
  if (parsed.kind === "daily" || parsed.kind === "challenge") {
    const track = parsed.kind === "challenge" ? "challenge" : "daily";
    const progress = await getDailyProgress(parsed.ref, track);
    if (progress?.gameId) {
      const existing = await getGameById(progress.gameId);
      if (existing) {
        return existing;
      }
    }
  }
  const puzzle = await resolveChallengePuzzle(parsed);
  if (!puzzle) {
    return null;
  }
  // One-off launch: tag it so labels/share text still read as Daily Puzzle /
  // Daily Challenge, but it stays off the recipient's own daily_progress/streak.
  const sharedDaily: { track: DailyTrack; dateKey: string } | undefined =
    parsed.kind === "daily" || parsed.kind === "challenge"
      ? { track: parsed.kind === "challenge" ? "challenge" : "daily", dateKey: parsed.ref }
      : undefined;
  return launchPuzzle(() => Promise.resolve(puzzle), { sharedDaily });
}

/**
 * Universal Link / App Link target for shared puzzle challenges
 * (`/play/<kind>/<ref>`). On native it loads the exact puzzle and drops the
 * player straight into it (carrying the sharer's time/mistakes as a target to
 * beat); on web it renders a DB-free landing page that links to both stores.
 *
 * A shared daily/challenge reopens the recipient's own game for that day if they
 * already have one; otherwise it opens as a one-off puzzle. Either way it never
 * *writes* to their streak or daily progress, which stay tied to their calendar.
 */
export default function PlayDeepLink() {
  const params = useLocalSearchParams<PlayParams>();

  if (Platform.OS === "web") {
    return <ChallengeLanding parsed={parseChallengeRoute(params)} />;
  }
  return <ChallengeLauncher params={params} />;
}

function ChallengeLauncher({ params }: { params: PlayParams }) {
  const { t } = useTranslation();
  const router = useRouter();
  const setGame = useGameStore((s) => s.setGame);
  const handled = useRef(false);

  useEffect(() => {
    if (handled.current) {
      return;
    }
    handled.current = true;

    const parsed = parseChallengeRoute(params);
    if (!parsed) {
      router.replace("/");
      return;
    }

    void (async () => {
      const game = await resolveChallengeGame(parsed);
      void track("challenge_link_opened", { kind: parsed.kind });
      if (!game) {
        router.replace("/");
        return;
      }
      setGame(game);
      const target: Record<string, string> = {};
      if (parsed.target.timeSeconds != null) {
        target.bt = String(parsed.target.timeSeconds);
      }
      if (parsed.target.mistakes != null) {
        target.bm = String(parsed.target.mistakes);
      }
      const gameHref = {
        pathname: "/game/[gameId]" as const,
        params: { gameId: game.id, ...target },
      };
      // A warm deep link (tapped while another game is open) pushes /play on top
      // of that game, so a plain replace would leave the old game in the stack
      // and Back would need two presses to reach Home. Collapse to the stack root
      // (Home) first, then push the game so Back lands on Home in one press.
      if (router.canDismiss()) {
        router.dismissAll();
        router.push(gameHref);
      } else {
        router.replace(gameHref);
      }
    })();
  }, [params, router, setGame]);

  return (
    <Screen className="bg-canvas flex-1">
      <View className="flex-1 items-center justify-center gap-3">
        <ActivityIndicator />
        <Text className="text-ink-soft">{t("landing.loading")}</Text>
      </View>
    </Screen>
  );
}

/** Web fallback for recipients without the app installed. Pure presentation —
 * never touches SQLite (unsupported on web). */
function ChallengeLanding({ parsed }: { parsed: ParsedChallenge | null }) {
  const { t } = useTranslation();
  // `spoken` is what a screen reader hears: the bare number on the mistakes chip
  // only means something next to its icon, and a time reads as a clock time.
  const chips: { label: string; spoken?: string; icon?: SimpleIconName }[] = [];
  if (parsed) {
    if (parsed.kind === "challenge") {
      chips.push({ label: dailyTrackName("challenge") });
    } else if (parsed.kind === "daily") {
      chips.push({ label: dailyTrackName("daily") });
    } else if (parsed.difficulty) {
      chips.push({ label: difficultyLabel(parsed.difficulty) });
    }
    if (parsed.target.timeSeconds != null) {
      chips.push({
        label: formatDuration(parsed.target.timeSeconds),
        spoken: t("challenge.targetTime", {
          time: formatSpokenDuration(parsed.target.timeSeconds),
        }),
        icon: "timer",
      });
    }
    if (parsed.target.mistakes != null) {
      chips.push({
        label: String(parsed.target.mistakes),
        spoken: t("challenge.targetMistakes", { count: parsed.target.mistakes }),
        icon: "mistake",
      });
    }
  }

  const openInApp = () => {
    // Reconstruct the custom-scheme equivalent of the current URL so an installed
    // user who landed here anyway can still jump into the app.
    if (typeof window !== "undefined") {
      const { pathname, search } = window.location;
      void Linking.openURL(`${APP_SCHEME}://${pathname}${search}`);
    }
  };

  return (
    <Screen className="bg-canvas flex-1">
      <View className="flex-1 items-center justify-center gap-5 p-8">
        <AppMark />
        <View className="items-center gap-2">
          <Text className="text-ink text-center text-2xl font-bold">{t("landing.heading")}</Text>
          <Text className="text-ink-soft text-center text-base">{t("landing.body")}</Text>
        </View>

        {chips.length > 0 ? (
          <View className="flex-row flex-wrap items-center justify-center gap-2">
            {chips.map((chip) => (
              <View
                key={chip.label}
                accessible
                accessibilityLabel={chip.spoken ?? chip.label}
                className="border-line bg-surface-muted flex-row items-center gap-1.5 rounded-full border px-3 py-1.5"
              >
                {chip.icon ? <SimpleIcon name={chip.icon} tone="muted" size={14} /> : null}
                <Text className="text-ink text-sm font-semibold">{chip.label}</Text>
              </View>
            ))}
          </View>
        ) : null}

        <View className="w-full max-w-[360px] gap-3">
          {[
            { label: t("landing.getApp"), url: STORE_URLS.ios },
            { label: t("landing.getAppAndroid"), url: STORE_URLS.android },
          ].map(({ label, url }) => (
            <Pressable
              key={url}
              onPress={() => void Linking.openURL(url)}
              accessibilityRole="button"
              accessibilityLabel={label}
              className="bg-primary items-center rounded-2xl py-4 active:opacity-80"
            >
              <Text className="text-on-primary text-lg font-semibold">{label}</Text>
            </Pressable>
          ))}
          <Pressable
            onPress={openInApp}
            accessibilityRole="button"
            accessibilityLabel={t("landing.openApp")}
            className="items-center py-2 active:opacity-70"
          >
            <Text className="text-ink-soft text-sm font-medium">{t("landing.openApp")}</Text>
          </Pressable>
        </View>
      </View>
    </Screen>
  );
}
