import type { DailyTrack } from "@/domain/daily";
import type { PropsWithChildren } from "react";

import { clsx } from "clsx";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { AppState, Share, useWindowDimensions, View as NativeView } from "react-native";

import { SudokuBoard } from "@/components/Board/SudokuBoard";
import { BookTitle } from "@/components/BookTitle";
import { BrandSwitch } from "@/components/BrandSwitch";
import { ConfettiBurst } from "@/components/ConfettiBurst";
import { GameControls } from "@/components/GameControls";
import { HardwareKeyboardCapture } from "@/components/HardwareKeyboardCapture";
import { InputModeToggle } from "@/components/InputModeToggle";
import { NativeAdCard } from "@/components/NativeAdCard";
import { NavBackButton } from "@/components/NavBackButton";
import { NumberPad } from "@/components/NumberPad";
import { RemoveAdsButton } from "@/components/RemoveAdsButton";
import { Screen } from "@/components/Screen";
import { SimpleIcon, type SimpleIconName } from "@/components/SimpleIcon";
import { getResumableGamesByDifficulty } from "@/data/repositories/gameRepository";
import { getRandomPuzzleByDifficulty } from "@/data/repositories/puzzleRepository";
import {
  loadReminderPromptSeen,
  setReminderPromptSeen,
} from "@/data/repositories/settingsRepository";
import { SCREENSHOT_MODE } from "@/domain/screenshotMode";
import { describeChallengeOutcome, type ChallengeTarget } from "@/domain/shareLink";
import { formatShareText } from "@/domain/shareText";
import { completionPercent, isGivenCell } from "@/domain/sudoku/board";
import {
  dailyTrackCompleteHeading,
  dailyTrackName,
  dailyTrackStatValue,
  difficultyLabel,
} from "@/domain/sudoku/difficultyPresentation";
import { NEW_GAME_DIFFICULTIES, type GameState } from "@/domain/sudoku/types";
import { useAccessibilityFocus } from "@/hooks/useAccessibilityFocus";
import { useLayoutSize } from "@/hooks/useLayoutSize";
import i18n from "@/i18n";
import { formatPercent, formatSpokenDuration } from "@/i18n/format";
import { track } from "@/services/analyticsService";
import { launchPuzzle } from "@/services/gameLauncher";
import {
  canOfferReminderPrompt,
  requestDailyReminderPermission,
  syncDailyReminderSchedule,
} from "@/services/notificationService";
import { suppressReviewPromptTemporarily } from "@/services/reviewService";
import {
  getDailyCompletionInfo,
  getDailyDisplayForGame,
  type DailyCompletionInfo,
} from "@/services/statsService";
import { formatDuration, useElapsedSeconds } from "@/state/useElapsedSeconds";
import { useEntitlementStore } from "@/state/useEntitlementStore";
import { useGameStore } from "@/state/useGameStore";
import { useSettingsStore } from "@/state/useSettingsStore";
import { Pressable, ScrollView, Text, View } from "@/tw";

/**
 * Spare height (pt) above the board before the controls grow. The roomy sizes
 * add about 30pt, so this leaves the board its full width after they do.
 */
const ROOMY_PAD_SLACK = 44;

/** Marks the completion card's challenge verdict with its standing. */
const CHALLENGE_STANDING_ICONS: Record<"win" | "tie" | "loss", SimpleIconName> = {
  win: "medal",
  tie: "handshake",
  loss: "timer",
};

export default function GameScreen() {
  const router = useRouter();
  // `bt`/`bm` (beat-time / beat-mistakes) arrive when this game was opened from a
  // shared challenge link — the target the player is trying to beat.
  const { gameId, bt, bm } = useLocalSearchParams<{ gameId: string; bt?: string; bm?: string }>();
  const beatTarget = parseBeatTarget(bt, bm);

  const game = useGameStore((s) => s.game);
  const loading = useGameStore((s) => s.loading);
  const justCompleted = useGameStore((s) => s.justCompleted);
  const hintPromptVisible = useGameStore((s) => s.hintPromptVisible);
  const incorrectComplete = useGameStore((s) => s.incorrectComplete);
  const dismissIncorrectComplete = useGameStore((s) => s.dismissIncorrectComplete);
  const loadGame = useGameStore((s) => s.loadGame);
  const restart = useGameStore((s) => s.restart);
  const flushAndPause = useGameStore((s) => s.flushAndPause);
  const syncTimerFromSettings = useGameStore((s) => s.syncTimerFromSettings);
  const timerEnabled = useSettingsStore((s) => s.settings.timerEnabled);
  const progressBarEnabled = useSettingsStore((s) => s.settings.progressBarEnabled);
  const { fontScale, width: windowWidth } = useWindowDimensions();
  const { large, sideBySide, compactChrome } = useLayoutSize();
  const [boardArea, setBoardArea] = useState({ width: 0, height: 0 });
  // Reserve room for the input-mode toggle row above the grid, plus the progress
  // bar when it's shown, so the grid never gets clipped. Both rows are
  // text-driven, so the reservation grows with Dynamic Type up to the same 1.5x
  // ceiling the tw Text default caps at. Derived during render rather than in
  // onLayout so a text-size change resizes the board without a relayout.
  // When height is scarce the progress bar drops its label row (see GameProgressBar).
  const progressRow = progressBarEnabled ? (compactChrome ? 16 : 40) : 0;
  // Outside compact chrome the stats row sits in this column too, above the
  // progress bar: label + value, plus the space that separates it from the bar.
  const statsRow = compactChrome ? 0 : large ? 78 : 66;
  const reserved = sideBySide
    ? 0
    : Math.round(((large ? 60 : 44) + progressRow + statsRow) * Math.min(fontScale, 1.5));
  // Wide and short (an unfolded iPhone Duo held sideways, iPad in landscape): the
  // controls take a column beside the board, sized to stay comfortable to tap.
  const sideColumnWidth = Math.round(
    Math.min(Math.max(windowWidth * 0.36, 254), large ? 440 : 350),
  );
  const boardSize = Math.floor(Math.min(boardArea.width, boardArea.height - reserved));
  // A tall phone leaves spare height above the width-limited board. Spend it on
  // taller controls and number keys (bigger thumb targets) instead of an empty
  // band. Two thresholds so the decision can't oscillate: growing the keys
  // shrinks the board area, so once on, it only turns off if the board would
  // have to shrink.
  const [roomyPad, setRoomyPad] = useState(false);
  const [showResetConfirm, setShowResetConfirm] = useState(false);

  useEffect(() => {
    if (gameId) {
      void loadGame(gameId);
    }
  }, [gameId, loadGame]);

  useEffect(() => {
    syncTimerFromSettings();
  }, [timerEnabled, syncTimerFromSettings]);

  // Auto-pause (and persist) when the app leaves the foreground — only when timing.
  useEffect(() => {
    if (!timerEnabled) {
      return;
    }
    const sub = AppState.addEventListener("change", (next) => {
      if (next !== "active") {
        flushAndPause();
      }
    });
    return () => {
      sub.remove();
      flushAndPause();
    };
  }, [flushAndPause, timerEnabled]);

  // Persist progress when leaving the game screen without pausing.
  useEffect(() => {
    if (timerEnabled) {
      return;
    }
    return () => {
      flushAndPause();
    };
  }, [flushAndPause, timerEnabled]);

  if (!game) {
    return (
      <Screen className="bg-canvas flex-1">
        <View className="flex-1 items-center justify-center">
          <Text className="text-ink-soft">{loading ? "Loading…" : "Game not found"}</Text>
        </View>
      </Screen>
    );
  }

  const padRoomy = roomyPad && !large && !compactChrome;
  const paused = timerEnabled && game.status === "paused" && !justCompleted;
  // A finished board is read-only: the inputs are locked while the player
  // reviews it, but Reset stays live so they can start the puzzle over.
  const completed = game.status === "completed";
  // Reset is only meaningful once the player has entered a value or a note.
  const hasProgress =
    game.values.some((v, i) => v != null && !isGivenCell(game.givens, i)) ||
    game.notes.some((n) => n !== 0);

  // Hardware-keyboard input is live only while the board itself is editable —
  // any overlay (pause, reset, hint prompt, wrong-solution, completion) unmounts the
  // capture so keystrokes can't edit the board behind it.
  // Never in screenshot builds: the simulator's connected hardware keyboard
  // makes iPadOS float its shortcut bar over the number pad while it's focused.
  const keyboardCaptureActive =
    !SCREENSHOT_MODE &&
    !completed &&
    !paused &&
    !hintPromptVisible &&
    !showResetConfirm &&
    !incorrectComplete;

  const tools = (
    <>
      <GameProgressBar />
      <View className="flex-row items-center justify-between">
        <ResetButton disabled={!hasProgress} onPress={() => setShowResetConfirm(true)} />
        <InputModeToggle />
      </View>
    </>
  );
  return (
    <Screen className="bg-canvas flex-1">
      {keyboardCaptureActive ? <HardwareKeyboardCapture /> : null}
      <View
        className={clsx(
          "w-full flex-1 self-center",
          large && sideBySide ? "gap-6 p-8" : sideBySide ? "gap-1 px-3 py-1" : "gap-3 p-4",
        )}
      >
        {/* Lifted above the completion scrim (z-10) so its back/settings stay
            tappable while the results card is up; back goes Home once finished
            so a tap there does the obvious thing instead of a dead click. */}
        <View className="z-20">
          <GameHeader
            onBack={() => (game.status === "completed" ? router.replace("/") : router.back())}
            onSettings={() => router.push({ pathname: "/settings", params: { gameId: game.id } })}
          />
        </View>
        {beatTarget && game.status !== "completed" ? <ChallengeBanner target={beatTarget} /> : null}
        <View
          className={
            sideBySide
              ? large
                ? "flex-1 flex-row gap-10"
                : "flex-1 flex-row gap-4"
              : "flex-1 gap-3"
          }
        >
          <View
            // Bottom-aligned so the grid→actions gap equals the actions→numbers
            // gap (both the column's gap-3); leftover slack sits above the grid.
            // Beside the controls, the grid is centered in its column instead.
            className={
              sideBySide ? "flex-1 items-center justify-center" : "flex-1 items-center justify-end"
            }
            onLayout={(e) => {
              const { width, height } = e.nativeEvent.layout;
              setBoardArea((current) =>
                current.width === width && current.height === height ? current : { width, height },
              );
              const slack = height - reserved - width;
              setRoomyPad((on) => (on ? slack >= 0 : slack >= ROOMY_PAD_SLACK));
            }}
          >
            {boardSize > 0 ? (
              <View style={{ width: boardSize }} className="gap-2">
                {compactChrome ? null : (
                  <View className="mb-3">
                    <GameStats />
                  </View>
                )}
                {!sideBySide && tools}
                <View style={{ width: boardSize, height: boardSize }}>
                  <SudokuBoard size={boardSize} />
                  {paused ? <PausedOverlay boardSize={boardSize} /> : null}
                </View>
              </View>
            ) : null}
          </View>
          <View
            className={sideBySide ? "justify-center gap-3" : "gap-3"}
            style={
              sideBySide
                ? { width: sideColumnWidth }
                : large && boardSize > 0
                  ? { width: boardSize, alignSelf: "center" }
                  : undefined
            }
          >
            {sideBySide ? (
              <ScrollView
                contentContainerClassName={
                  large ? "grow justify-center gap-6" : "grow justify-center gap-2"
                }
              >
                {tools}
                <GameControls />
                <NumberPad grid />
              </ScrollView>
            ) : (
              <>
                <GameControls roomy={padRoomy} />
                <NumberPad roomy={padRoomy} />
              </>
            )}
          </View>
        </View>
        {/* Sits inside the content column (not the Screen) so the header above
            can out-rank its scrim and stay tappable. */}
        {game.status === "completed" ? (
          <CompletionOverlay justCompleted={justCompleted} beatTarget={beatTarget} />
        ) : null}
      </View>
      {/* Confetti only celebrates the actual win, not a later revisit of a
          completed daily/challenge from Home. Kept at the Screen level so it
          bleeds to the edges. */}
      {game.status === "completed" && justCompleted ? <ConfettiBurst /> : null}
      {hintPromptVisible && !paused && !justCompleted ? <HintPromptOverlay /> : null}
      {showResetConfirm ? (
        <ResetConfirmOverlay
          timerEnabled={timerEnabled}
          completed={completed}
          onConfirm={(keepTime) => {
            restart({ keepTime });
            setShowResetConfirm(false);
          }}
          onCancel={() => setShowResetConfirm(false)}
        />
      ) : null}
      {incorrectComplete && !paused && game.status !== "completed" ? (
        <IncorrectCompleteOverlay
          timerEnabled={timerEnabled}
          onKeepTrying={dismissIncorrectComplete}
          onRestart={(keepTime) => restart({ keepTime })}
        />
      ) : null}
    </Screen>
  );
}

/** Pill that opens the restart confirmation; mirrors the InputModeToggle's look. */
function ResetButton({ onPress, disabled }: { onPress: () => void; disabled?: boolean }) {
  const { large } = useLayoutSize();
  const { t } = useTranslation();
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={t("game.restartLabel")}
      accessibilityState={{ disabled: !!disabled }}
      className={clsx(
        "bg-surface-muted flex-row items-center gap-2 rounded-full px-3",
        large ? "min-h-11 py-2" : "py-1.5",
        disabled ? "opacity-40" : "active:opacity-70",
      )}
    >
      <SimpleIcon name="restart" tone="muted" size={16} />
      <Text className={clsx("text-ink text-center font-semibold", large ? "text-sm" : "text-xs")}>
        {t("game.restartButton")}
      </Text>
    </Pressable>
  );
}

/** "Are you sure?" before wiping the current board back to its givens. */
function ResetConfirmOverlay({
  timerEnabled,
  completed,
  onConfirm,
  onCancel,
}: {
  timerEnabled: boolean;
  completed?: boolean;
  onConfirm: (keepTime: boolean) => void;
  onCancel: () => void;
}) {
  const [keepTime, setKeepTime] = useState(false);
  const { t } = useTranslation();

  return (
    <OverlayScrim onEscape={onCancel}>
      <OverlayHeading className="text-ink text-center text-2xl font-bold">
        {completed ? t("game.restartCompletedTitle") : t("game.restartTitle")}
      </OverlayHeading>
      <Text className="text-ink-soft text-center">
        {completed ? t("game.restartCompletedBody") : t("game.restartBody")}
      </Text>

      {/* A finished run always restarts from a fresh clock, so the keep-time
            option only makes sense mid-game. */}
      {timerEnabled && !completed ? (
        <View className="border-line bg-canvas mt-4 flex-row items-center justify-between gap-3 rounded-2xl border px-4 py-3">
          <View className="flex-1 gap-0.5">
            <Text className="text-ink text-base font-medium">{t("game.keepTime")}</Text>
            <Text className="text-ink-soft text-sm">
              {t("game.keepTimeDescription", { zero: formatDuration(0) })}
            </Text>
          </View>
          <BrandSwitch
            value={keepTime}
            onValueChange={setKeepTime}
            accessibilityLabel={t("game.keepTime")}
            accessibilityHint={t("game.keepTimeDescription", { zero: formatDuration(0) })}
          />
        </View>
      ) : null}

      <Pressable
        onPress={() => onConfirm(keepTime)}
        accessibilityRole="button"
        accessibilityLabel={t("game.restart")}
        className="bg-danger mt-4 flex-row items-center justify-center gap-2 rounded-2xl py-4 active:opacity-80"
      >
        <SimpleIcon name="restart" tone="onPrimary" />
        <Text className="text-on-primary text-lg font-semibold">{t("game.restart")}</Text>
      </Pressable>

      <Pressable
        onPress={onCancel}
        accessibilityRole="button"
        accessibilityLabel={t("common.cancel")}
        accessibilityHint={t("game.cancelRestartHint")}
        className="mt-2 flex-row items-center justify-center gap-2 rounded-2xl py-3 active:opacity-60"
      >
        <SimpleIcon name="close" tone="muted" />
        <Text className="text-ink-soft text-base font-medium">{t("common.cancel")}</Text>
      </Pressable>
    </OverlayScrim>
  );
}

/**
 * Shown when the board is completely filled but doesn't match the solution.
 * Offers to keep trying, restart, or — when mistake checking is off — turn it on
 * so the wrong cells light up red (it can be turned off again in Settings).
 */
function IncorrectCompleteOverlay({
  timerEnabled,
  onKeepTrying,
  onRestart,
}: {
  timerEnabled: boolean;
  onKeepTrying: () => void;
  onRestart: (keepTime: boolean) => void;
}) {
  const mistakeChecking = useSettingsStore((s) => s.settings.mistakeCheckingEnabled);
  const setSetting = useSettingsStore((s) => s.setSetting);
  const [keepTime, setKeepTime] = useState(false);
  const { t } = useTranslation();

  const onEnableChecking = () => {
    setSetting("mistakeCheckingEnabled", true);
    onKeepTrying(); // close the modal so the now-highlighted cells are visible
  };

  return (
    <OverlayScrim onEscape={onKeepTrying}>
      <OverlayHeading className="text-ink text-center text-2xl font-bold">
        {t("game.incorrectTitle")}
      </OverlayHeading>
      <Text className="text-ink-soft text-center">
        {mistakeChecking ? t("game.incorrectBodyChecking") : t("game.incorrectBody")}
      </Text>

      {mistakeChecking ? null : (
        <>
          <Pressable
            onPress={onEnableChecking}
            accessibilityRole="button"
            accessibilityLabel={t("game.showMistakes")}
            accessibilityHint={t("game.showMistakesHint")}
            className="bg-primary mt-4 flex-row items-center justify-center gap-2 rounded-2xl py-4 active:opacity-80"
          >
            <SimpleIcon name="eye" tone="onPrimary" />
            <Text className="text-on-primary text-lg font-semibold">{t("game.showMistakes")}</Text>
          </Pressable>
          <Text className="text-ink-soft text-center text-sm">{t("game.showMistakesNote")}</Text>
        </>
      )}

      <Pressable
        onPress={onKeepTrying}
        accessibilityRole="button"
        accessibilityLabel={t("game.keepTrying")}
        className={clsx(
          "flex-row items-center justify-center gap-2 rounded-2xl active:opacity-80",
          mistakeChecking
            ? "bg-primary mt-4 py-4"
            : "border-line bg-surface-muted mt-2 border py-3",
        )}
      >
        <SimpleIcon name="undo" tone={mistakeChecking ? "onPrimary" : "muted"} />
        <Text
          className={clsx(
            "font-semibold",
            mistakeChecking ? "text-on-primary text-lg" : "text-ink text-base",
          )}
        >
          {t("game.keepTrying")}
        </Text>
      </Pressable>

      {timerEnabled ? (
        <View className="border-line bg-canvas mt-2 flex-row items-center justify-between gap-3 rounded-2xl border px-4 py-3">
          <View className="flex-1 gap-0.5">
            <Text className="text-ink text-base font-medium">{t("game.keepTimeOnRestart")}</Text>
            <Text className="text-ink-soft text-sm">
              {t("game.keepTimeDescription", { zero: formatDuration(0) })}
            </Text>
          </View>
          <BrandSwitch
            value={keepTime}
            onValueChange={setKeepTime}
            accessibilityLabel={t("game.keepTimeOnRestart")}
            accessibilityHint={t("game.keepTimeDescription", { zero: formatDuration(0) })}
          />
        </View>
      ) : null}

      <Pressable
        onPress={() => onRestart(keepTime)}
        accessibilityRole="button"
        accessibilityLabel={t("game.restart")}
        className="mt-2 flex-row items-center justify-center gap-2 rounded-2xl py-3 active:opacity-60"
      >
        <SimpleIcon name="restart" tone="muted" />
        <Text className="text-ink-soft text-base font-medium">{t("game.restart")}</Text>
      </Pressable>
    </OverlayScrim>
  );
}

/**
 * Difficulty (or daily track), time and mistakes: a small uppercase label over a
 * bold value, each column centered. tabular-nums keeps the timer and mistakes
 * from shifting.
 */
function GameStats() {
  const game = useGameStore((s) => s.game);
  const running = useGameStore((s) => s.running);
  const hintInteractionActive = useGameStore((s) => s.hintPromptVisible);
  const pause = useGameStore((s) => s.pause);
  const resume = useGameStore((s) => s.resume);
  const timerEnabled = useSettingsStore((s) => s.settings.timerEnabled);
  const mistakeTrackingEnabled = useSettingsStore((s) => s.settings.mistakeTrackingEnabled);
  const elapsed = useElapsedSeconds();
  const { large } = useLayoutSize();
  const { t } = useTranslation();

  // Daily puzzles surface their track ("Daily Puzzle"/"Daily Challenge") in place
  // of the raw difficulty, so the player can see they're on the special game.
  const [dailyTrack, setDailyTrack] = useState<DailyTrack | null>(null);
  const gameId = game?.id;
  useEffect(() => {
    if (!gameId) {
      // oxlint-disable-next-line react/set-state-in-effect -- clears the async-loaded track when the game changes; the value only ever arrives from a promise
      setDailyTrack(null);
      return;
    }
    let cancelled = false;
    getDailyDisplayForGame(gameId).then((d) => {
      if (!cancelled) {
        setDailyTrack(d?.track ?? null);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [gameId]);

  if (!game) {
    return null;
  }

  // Daily games show "Daily" as the label with "Puzzle"/"Challenge" as the value
  // (single words, so they never wrap); regular games show their difficulty.
  const levelValue =
    dailyTrack != null ? dailyTrackStatValue(dailyTrack) : difficultyLabel(game.difficulty);

  return (
    <View className="flex-row">
      <StatItem label={dailyTrack ? t("game.statDaily") : t("game.statDifficulty")}>
        {/* The longest value here ("Challenge") has a third of the width to
            live in, so at large text sizes it shrinks rather than wrapping
            the whole stats row taller. */}
        <Text
          adjustsFontSizeToFit
          numberOfLines={1}
          minimumFontScale={0.7}
          className={clsx("text-ink text-center font-bold", large ? "text-3xl" : "text-xl")}
        >
          {levelValue}
        </Text>
      </StatItem>
      {timerEnabled ? (
        <StatItem label={t("game.statTime")}>
          <View className="flex-row items-center gap-2">
            <Text
              adjustsFontSizeToFit
              numberOfLines={1}
              minimumFontScale={0.7}
              className={clsx("text-ink font-bold", large ? "text-3xl" : "text-xl")}
              style={{ fontVariant: ["tabular-nums"] }}
            >
              {formatDuration(elapsed)}
            </Text>
            {/* Toggles pause/resume while the game is live; once completed the
                timer is frozen, so there's nothing to pause and the control is
                dropped. (No reflow concern after a win.) */}
            {game.status === "completed" ? null : (
              <Pressable
                onPress={running ? pause : resume}
                disabled={hintInteractionActive}
                accessibilityRole="button"
                // The label stays the control's name; why it is unavailable goes
                // in the hint rather than replacing the name with a status.
                accessibilityLabel={running ? t("game.pause") : t("game.resume")}
                accessibilityHint={
                  hintInteractionActive ? t("game.pauseUnavailableHint") : undefined
                }
                accessibilityState={{ disabled: hintInteractionActive }}
                className={clsx(
                  "bg-surface-muted h-7 w-7 items-center justify-center rounded-full active:opacity-70",
                  hintInteractionActive && "opacity-50",
                )}
              >
                <SimpleIcon name={running ? "pause" : "play"} tone="muted" size={14} />
              </Pressable>
            )}
          </View>
        </StatItem>
      ) : null}
      {mistakeTrackingEnabled ? (
        <StatItem label={t("game.statMistakes")}>
          <Text
            className={clsx(
              "font-bold",
              large ? "text-3xl" : "text-xl",
              game.mistakes > 0 ? "text-danger" : "text-ink",
            )}
            style={{ fontVariant: ["tabular-nums"] }}
          >
            {game.mistakes}
          </Text>
        </StatItem>
      ) : null}
    </View>
  );
}

/**
 * Top bar: back, title, settings. When height is scarce (a folded iPhone Duo, a
 * small iPhone, or the board beside the controls on a wide screen) the stats
 * take the title's place, giving the board the height their own row would take.
 * Otherwise the stats sit with the board (see GameScreen), so on a tall phone
 * the spare height opens under this bar instead of between the stats and grid.
 */
function GameHeader({ onBack, onSettings }: { onBack: () => void; onSettings: () => void }) {
  const { large, compactChrome } = useLayoutSize();
  const { t } = useTranslation();
  const hasGame = useGameStore((s) => s.game != null);
  if (!hasGame) {
    return null;
  }

  return (
    <View>
      {/* Top bar: back · centered title · settings. The flex-1 side zones keep
          the title centered regardless of the two buttons' widths. */}
      <View className="flex-row items-center">
        <View className={compactChrome ? "items-start" : "flex-1 items-start"}>
          <NavBackButton onPress={onBack} />
        </View>
        {compactChrome ? (
          <View className="flex-1">
            <GameStats />
          </View>
        ) : (
          <BookTitle size={large ? 36 : 29} />
        )}
        <View className={compactChrome ? "items-end" : "flex-1 items-end"}>
          <Pressable
            onPress={onSettings}
            accessibilityRole="button"
            accessibilityLabel={t("game.settingsButton")}
            className="bg-surface-muted h-9 w-9 items-center justify-center rounded-full active:opacity-70"
          >
            <SimpleIcon name="settings" tone="muted" />
          </Pressable>
        </View>
      </View>
    </View>
  );
}

/** Slim board-completion bar with a percent readout, sitting just above the
 * board's action row to give a sense of momentum as the grid fills in. */
function GameProgressBar() {
  const game = useGameStore((s) => s.game);
  const enabled = useSettingsStore((s) => s.settings.progressBarEnabled);
  const { t } = useTranslation();
  const { compactChrome } = useLayoutSize();
  if (!game || !enabled) {
    return null;
  }
  const percent = completionPercent(game.values, game.givens);
  return (
    <View className="gap-1.5 px-2">
      {/* When height is scarce only the bar is shown: the label row costs height the
          board needs, and the bar carries the same fact. */}
      {compactChrome ? null : (
        <View
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          className="flex-row items-center justify-between"
        >
          {/* Visual only: the bar below carries the same facts for screen readers,
            so the label and percent are not read twice. The row is hidden as a
            View, because accessible={false} on a Text does not hide it on iOS. */}
          <Text className="text-ink-soft text-xs font-semibold tracking-widest uppercase">
            {t("game.progress")}
          </Text>
          <Text
            className="text-ink-soft text-xs font-semibold"
            style={{ fontVariant: ["tabular-nums"] }}
          >
            {formatPercent(percent)}
          </Text>
        </View>
      )}
      <View
        className="bg-surface-muted h-2 overflow-hidden rounded-full"
        accessibilityRole="progressbar"
        accessibilityValue={{ min: 0, max: 100, now: percent }}
        accessible
        accessibilityLabel={t("game.progress")}
      >
        <View className="bg-primary h-full rounded-full" style={{ width: `${percent}%` }} />
      </View>
    </View>
  );
}

/** One game stat: a small uppercase label above its value, centered and
 * equal-width so a row of them is evenly spaced. */
function StatItem({ label, children }: PropsWithChildren<{ label: string }>) {
  const { large } = useLayoutSize();
  return (
    <View className="flex-1 items-center gap-0.5">
      <Text
        adjustsFontSizeToFit
        numberOfLines={1}
        minimumFontScale={0.7}
        className={clsx(
          "text-ink-soft font-semibold tracking-widest uppercase",
          large ? "text-sm" : "text-xs",
        )}
      >
        {label}
      </Text>
      {children}
    </View>
  );
}

function PausedOverlay({ boardSize }: { boardSize: number }) {
  const router = useRouter();
  const game = useGameStore((s) => s.game);
  const resume = useGameStore((s) => s.resume);
  const inset = Math.round(boardSize * 0.04);
  const { t } = useTranslation();

  return (
    <View accessibilityViewIsModal onAccessibilityEscape={resume} className="absolute inset-0">
      <View className="bg-scrim absolute inset-0 rounded-2xl" />
      <View
        className="border-line bg-surface absolute items-center justify-center gap-3 rounded-3xl border p-6"
        style={{ top: inset, bottom: inset, left: inset, right: inset }}
      >
        <OverlayHeading className="text-ink text-2xl font-bold">{t("game.paused")}</OverlayHeading>
        <Text className="text-ink-soft -mt-1 text-sm">{t("game.progressSaved")}</Text>
        <OverlayButton
          icon="play"
          label={t("game.resumeButton")}
          primary
          onPress={resume}
          className="mt-2"
        />
        <OverlayButton
          icon="settings"
          label={t("game.settingsButton")}
          onPress={() => router.push({ pathname: "/settings", params: { gameId: game?.id ?? "" } })}
        />
      </View>
    </View>
  );
}

function HintPromptOverlay() {
  const hintPromptMode = useGameStore((s) => s.hintPromptMode);
  const confirmHint = useGameStore((s) => s.confirmHint);
  const confirmRewardedHint = useGameStore((s) => s.confirmRewardedHint);
  const dismissHintPrompt = useGameStore((s) => s.dismissHintPrompt);
  const purchaseRemoveAds = useEntitlementStore((s) => s.purchaseRemoveAds);
  const [busy, setBusy] = useState(false);
  const { t } = useTranslation();

  if (hintPromptMode === "confirm") {
    return (
      <OverlayScrim onEscape={dismissHintPrompt}>
        <OverlayHeading className="text-ink text-center text-2xl font-bold">
          {t("game.hintTitle")}
        </OverlayHeading>
        <Text className="text-ink-soft text-center">{t("game.hintConfirmBody")}</Text>

        <Pressable
          onPress={confirmHint}
          accessibilityRole="button"
          accessibilityLabel={t("game.revealHint")}
          className="bg-primary mt-4 flex-row items-center justify-center gap-2 rounded-2xl py-4 active:opacity-80"
        >
          <SimpleIcon name="hint" tone="onPrimary" />
          <Text className="text-on-primary text-lg font-semibold">{t("game.revealHint")}</Text>
        </Pressable>

        <Pressable
          onPress={dismissHintPrompt}
          accessibilityRole="button"
          accessibilityLabel={t("game.notNow")}
          accessibilityHint={t("game.closeHintPromptHint")}
          className="mt-2 flex-row items-center justify-center gap-2 rounded-2xl py-3 active:opacity-60"
        >
          <SimpleIcon name="close" tone="muted" />
          <Text className="text-ink-soft text-base font-medium">{t("game.notNow")}</Text>
        </Pressable>
      </OverlayScrim>
    );
  }

  const onWatch = async () => {
    if (busy) {
      return;
    }
    setBusy(true);
    try {
      await confirmRewardedHint();
    } finally {
      setBusy(false);
    }
  };

  const onUpgrade = async () => {
    if (busy) {
      return;
    }
    void track("premium_upgrade_tapped", { source: "hint_prompt" });
    suppressReviewPromptTemporarily();
    setBusy(true);
    try {
      const ok = await purchaseRemoveAds();
      if (ok) {
        // Player already asked for a hint — reveal it now that they are premium.
        confirmHint();
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <OverlayScrim onEscape={dismissHintPrompt}>
      <OverlayHeading className="text-ink text-center text-2xl font-bold">
        {t("game.hintTitle")}
      </OverlayHeading>
      <Text className="text-ink-soft text-center">{t("game.hintAdBody")}</Text>

      {/* Icon pinned left, label centered in the remaining space. */}
      <Pressable
        onPress={onWatch}
        disabled={busy}
        accessibilityRole="button"
        accessibilityLabel={t("game.watchAd")}
        accessibilityHint={t("game.watchAdHint")}
        accessibilityState={{ busy, disabled: busy }}
        className={clsx(
          "mt-4 flex-row items-center rounded-2xl bg-primary px-5 py-4 active:opacity-80",
          busy && "opacity-50",
        )}
      >
        <SimpleIcon name="play" tone="onPrimary" />
        <Text className="text-on-primary flex-1 text-center text-lg font-semibold">
          {busy ? t("common.loading") : t("game.watchAd")}
        </Text>
      </Pressable>

      {/* Premium upsell — skip hint ads when online. */}
      <Pressable
        onPress={onUpgrade}
        disabled={busy}
        accessibilityRole="button"
        accessibilityLabel={t("ads.removeAds")}
        accessibilityState={{ busy, disabled: busy }}
        className={clsx(
          "mt-2 flex-row items-center rounded-2xl border border-primary px-5 py-4 active:opacity-80",
          busy && "opacity-50",
        )}
      >
        <SimpleIcon name="plus" tone="primary" />
        <Text className="text-primary flex-1 text-center text-base font-semibold">
          {t("ads.removeAds")}
        </Text>
      </Pressable>

      <Pressable
        onPress={dismissHintPrompt}
        accessibilityRole="button"
        accessibilityLabel={t("game.notNow")}
        accessibilityHint={t("game.closeHintPromptHint")}
        className="mt-2 flex-row items-center justify-center gap-2 rounded-2xl py-3 active:opacity-60"
      >
        <SimpleIcon name="close" tone="muted" />
        <Text className="text-ink-soft text-base font-medium">{t("game.notNow")}</Text>
      </Pressable>
    </OverlayScrim>
  );
}

/** Scrim plus the centered card the game's modal prompts share. The card
 * scrolls and is bounded by the screen, so a tall prompt at large Dynamic Type
 * stays reachable instead of running off both ends. */
function OverlayScrim({ onEscape, children }: PropsWithChildren<{ onEscape: () => void }>) {
  return (
    <View
      accessibilityViewIsModal
      onAccessibilityEscape={onEscape}
      // Above the header (z-20): a prompt blocks everything behind it.
      className="bg-scrim absolute inset-0 z-30 items-center justify-center p-8"
    >
      <View className="border-line bg-surface max-h-full w-full max-w-[560px] shrink overflow-hidden rounded-3xl border">
        <ScrollView contentContainerClassName="gap-2 p-6" bounces={false}>
          {children}
        </ScrollView>
      </View>
    </View>
  );
}

function CompletionOverlay({
  justCompleted,
  beatTarget,
}: {
  justCompleted: boolean;
  beatTarget: ChallengeTarget | null;
}) {
  const router = useRouter();
  const { t } = useTranslation();
  const game = useGameStore((s) => s.game);
  const setGame = useGameStore((s) => s.setGame);
  const settings = useSettingsStore((s) => s.settings);
  const [daily, setDaily] = useState<DailyCompletionInfo | null>(null);
  const [busy, setBusy] = useState(false);
  const [showReminderPrompt, setShowReminderPrompt] = useState(false);
  // The most recently played of the other difficulties' in-progress games, so
  // the results card can hand the player straight to their next unfinished
  // puzzle instead of dead-ending at Home.
  const [nextUp, setNextUp] = useState<GameState | null>(null);
  // Lets the player peek at the solved grid behind the results card; a floating
  // button brings the results back.
  const [viewingBoard, setViewingBoard] = useState(false);

  const gameId = game?.id;
  useEffect(() => {
    if (!gameId) {
      return;
    }
    let cancelled = false;
    getResumableGamesByDifficulty().then((slots) => {
      if (cancelled) {
        return;
      }
      // The completion write may not have landed yet, so the finished game can
      // still be reported as resumable — never offer to "continue" it.
      const candidates = Object.values(slots).filter((g) => g.id !== gameId);
      candidates.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
      setNextUp(candidates[0] ?? null);
    });
    return () => {
      cancelled = true;
    };
  }, [gameId]);

  useEffect(() => {
    if (!game) {
      return;
    }
    let cancelled = false;
    // Always load daily info so the heading, streak, and share text are correct
    // — even when revisiting an already-completed daily from Home.
    getDailyCompletionInfo(game.id).then(async (info) => {
      if (cancelled || !info) {
        return;
      }
      setDaily(info);
      // The one-time celebration side effects (analytics, reminder rescheduling,
      // the reminder opt-in) belong to the user's own daily — not a shared link.
      if (!justCompleted || !info.isOwnedDaily) {
        return;
      }
      void track("daily_completed", { track: info.track });
      if (info.track === "daily") {
        // Don't nag about a daily the player just finished — push the reminder
        // out to tomorrow. Pass the date key because the completion write may
        // not have landed in SQLite yet.
        void syncDailyReminderSchedule(useSettingsStore.getState().settings, info.dateKey);
      }
      // Finishing a daily/challenge is a high-trust moment: offer the reminder
      // once, here, instead of cold-prompting elsewhere.
      if (!useSettingsStore.getState().settings.dailyReminderEnabled) {
        const [seen, canOffer] = await Promise.all([
          loadReminderPromptSeen(),
          canOfferReminderPrompt(),
        ]);
        if (!cancelled && !seen && canOffer) {
          setShowReminderPrompt(true);
          void setReminderPromptSeen(); // shown once, ever
        }
      }
    });
    return () => {
      cancelled = true;
    };
  }, [game, justCompleted]);

  const onEnableReminder = async () => {
    setShowReminderPrompt(false);
    const granted = await requestDailyReminderPermission();
    if (granted) {
      useSettingsStore.getState().setSetting("dailyReminderEnabled", true);
      void track("daily_reminder_enabled");
    }
  };

  if (!game) {
    return null;
  }

  // Verdict against a shared challenge's target, gated by the same settings that
  // decide which stats the player can see.
  const challengeOutcome = beatTarget
    ? describeChallengeOutcome(beatTarget, {
        timeSeconds: settings.timerEnabled ? game.elapsedSeconds : null,
        mistakes: settings.mistakeTrackingEnabled ? game.mistakes : null,
      })
    : null;

  const onShare = async () => {
    void track("share_result_tapped", { difficulty: game.difficulty });
    try {
      const result = await Share.share(
        {
          title: t("share.sheetTitle"),
          message: formatShareText({
            difficulty: game.difficulty,
            puzzleId: game.puzzleId,
            elapsedSeconds: game.elapsedSeconds,
            mistakes: game.mistakes,
            hintsUsed: game.hintsUsed,
            showTimer: settings.timerEnabled,
            showMistakes: settings.mistakeTrackingEnabled,
            daily: daily
              ? { kind: daily.track, dateKey: daily.dateKey, streak: daily.streak?.current ?? 0 }
              : null,
          }),
        },
        { dialogTitle: t("share.dialogTitle") },
      );
      // result.action distinguishes a real send from a dismissed share sheet, so
      // we only count completions when the player actually shared.
      if (result.action === Share.sharedAction) {
        void track("share_result_completed", { difficulty: game.difficulty });
      }
    } catch {
      // Share sheet failed to open — nothing actionable for the player.
    }
  };

  const onNewGame = async () => {
    if (busy) {
      return;
    }
    setBusy(true);
    try {
      const next = await launchPuzzle(() => getRandomPuzzleByDifficulty(game.difficulty));
      if (next) {
        setGame(next);
        router.replace({ pathname: "/game/[gameId]", params: { gameId: next.id } });
      }
    } finally {
      setBusy(false);
    }
  };

  const heading = daily ? dailyTrackCompleteHeading(daily.track) : t("game.puzzleComplete");
  // "New Game" replays the same difficulty — only meaningful for the ordinary
  // difficulty-pool games (daily/challenge have no such pool to draw from).
  const canReplay = !daily && NEW_GAME_DIFFICULTIES.includes(game.difficulty);

  // Peeking at the completed grid: hide the card (and its dimming scrim) and
  // float a single control to bring the results back.
  if (viewingBoard) {
    return (
      <View className="absolute inset-x-0 bottom-0 z-10 items-center p-8">
        <OverlayButton
          icon="trophy"
          label={t("game.viewResults")}
          primary
          onPress={() => setViewingBoard(false)}
        />
      </View>
    );
  }

  return (
    <View
      accessibilityViewIsModal
      onAccessibilityEscape={() => setViewingBoard(true)}
      // Bleed horizontally and below the content column, but start beneath the
      // header so the results card can never overlap its title or controls.
      className="absolute -inset-x-4 top-14 -bottom-4 z-10 items-center justify-center px-6 py-4"
    >
      {/* A tap on the dimmed area peeks the finished board rather than being a
          dead zone — same outcome as the "View Board" button. The card below is
          a sibling, so taps on it never fall through to this scrim. */}
      {/* Fades the board into the canvas instead of darkening it: this layer
          stops below the header, where a dark one would end in a hard edge. */}
      {/* Hidden from screen readers: it duplicates "View board" and would
          otherwise be the first thing read when the card appears. */}
      <Pressable
        className="bg-canvas/85 absolute inset-0"
        onPress={() => setViewingBoard(true)}
        accessible={false}
        importantForAccessibility="no"
      />
      <View
        className="border-line bg-surface max-h-full w-full max-w-[560px] overflow-hidden rounded-3xl border"
        style={{ flexShrink: 1 }}
      >
        <ScrollView
          contentContainerClassName="gap-2 p-6"
          showsVerticalScrollIndicator
          bounces={false}
        >
          <View className="items-center pb-1">
            <SimpleIcon name="trophy" tone="warning" size={40} />
          </View>
          <OverlayHeading className="text-ink text-center text-2xl font-bold">
            {heading}
          </OverlayHeading>
          <CompletionFigures
            game={game}
            level={daily ? dailyTrackName(daily.track) : difficultyLabel(game.difficulty)}
            spokenSummary={completionSummary(game, settings, daily?.track ?? null)}
          />
          {daily?.streak && daily.streak.current > 0 ? (
            <View className="flex-row items-center justify-center gap-1.5">
              <SimpleIcon name="flame" tone="warning" size={16} />
              <Text className="text-ink text-center text-base font-semibold">
                {t("game.streak", { count: daily.streak.current })}
              </Text>
            </View>
          ) : null}
          {challengeOutcome ? (
            <View className="flex-row items-center justify-center gap-1.5">
              <SimpleIcon
                name={CHALLENGE_STANDING_ICONS[challengeOutcome.standing]}
                tone="primary"
                size={16}
              />
              <Text className="text-primary shrink text-base font-semibold">
                {challengeOutcome.text}
              </Text>
            </View>
          ) : null}

          {showReminderPrompt ? (
            <ReminderPrompt
              onEnable={() => void onEnableReminder()}
              onDismiss={() => setShowReminderPrompt(false)}
            />
          ) : null}

          <OverlayButton
            icon="share"
            label={t("game.shareResult")}
            primary
            onPress={onShare}
            className="mt-4"
          />
          <OverlayButton
            icon="eye"
            label={t("game.viewBoard")}
            onPress={() => setViewingBoard(true)}
            accessibilityHint={t("game.viewBoardHint")}
          />
          {canReplay ? (
            <OverlayButton
              icon="plus"
              label={t("game.newGame")}
              onPress={onNewGame}
              accessibilityHint={t("game.newGameHint", {
                difficulty: difficultyLabel(game.difficulty),
              })}
            />
          ) : null}
          {nextUp ? (
            <OverlayButton
              icon="play"
              label={t("game.resumeNext", {
                difficulty: difficultyLabel(nextUp.difficulty),
                percent: formatPercent(completionPercent(nextUp.values, nextUp.givens)),
              })}
              onPress={() => {
                setGame(nextUp);
                router.replace({ pathname: "/game/[gameId]", params: { gameId: nextUp.id } });
              }}
              accessibilityLabel={t("game.resumeNextLabel", {
                difficulty: difficultyLabel(nextUp.difficulty),
                percent: formatPercent(completionPercent(nextUp.values, nextUp.givens)),
              })}
            />
          ) : null}
          <Pressable
            onPress={() => router.replace("/")}
            accessibilityRole="button"
            accessibilityLabel={t("game.backToHome")}
            className="flex-row items-center justify-center gap-2 rounded-2xl py-3 active:opacity-60"
          >
            <SimpleIcon name="home" tone="muted" />
            <Text className="text-ink-soft text-base font-medium">{t("game.backToHome")}</Text>
          </Pressable>
          <NativeAdCard className="mt-4" />
          <RemoveAdsButton source="completion" variant="link" />
        </ScrollView>
      </View>
    </View>
  );
}

/** One-time soft opt-in shown after a daily/challenge win — no OS prompt until
 * the player taps Enable, and never shown again once dismissed. */
function ReminderPrompt({ onEnable, onDismiss }: { onEnable: () => void; onDismiss: () => void }) {
  const { t } = useTranslation();
  return (
    <View className="border-line bg-canvas mt-4 gap-3 rounded-2xl border p-4">
      <View className="gap-1">
        <Text className="text-ink text-center text-base font-semibold">
          {t("game.reminderPromptTitle")}
        </Text>
        <Text className="text-ink-soft text-center text-sm">{t("game.reminderPromptBody")}</Text>
      </View>
      <Pressable
        onPress={onEnable}
        accessibilityRole="button"
        accessibilityLabel={t("game.turnOnReminder")}
        className="bg-primary items-center rounded-xl py-3 active:opacity-80"
      >
        <Text className="text-on-primary text-base font-semibold">{t("game.turnOnReminder")}</Text>
      </Pressable>
      <Pressable
        onPress={onDismiss}
        accessibilityRole="button"
        accessibilityLabel={t("game.notNow")}
        className="items-center py-1 active:opacity-70"
      >
        <Text className="text-ink-soft text-sm font-medium">{t("game.notNow")}</Text>
      </Pressable>
    </View>
  );
}

/** Parse the beat-time/beat-mistakes link params into a challenge target, or
 * null when neither is present (a plain "play this puzzle" link). */
function parseBeatTarget(bt?: string, bm?: string): ChallengeTarget | null {
  const toCount = (value?: string) => {
    if (value == null) {
      return null;
    }
    const n = Number.parseInt(value, 10);
    return Number.isFinite(n) && n >= 0 ? n : null;
  };
  const timeSeconds = toCount(bt);
  const mistakes = toCount(bm);
  return timeSeconds == null && mistakes == null ? null : { timeSeconds, mistakes };
}

/** Slim banner shown while playing a puzzle opened from a shared challenge link,
 * reminding the player what they're racing against. */
function ChallengeBanner({ target }: { target: ChallengeTarget }) {
  const { t } = useTranslation();
  // The time and mistake targets read as their own small figures, each with the
  // same icon the rest of the app uses for that idea.
  const parts: { icon: SimpleIconName; value: string }[] = [];
  if (target.timeSeconds != null) {
    parts.push({ icon: "timer", value: formatDuration(target.timeSeconds) });
  }
  if (target.mistakes != null) {
    parts.push({ icon: "mistake", value: String(target.mistakes) });
  }
  // Spoken as whole facts. The visible numbers lean on their icons, which a
  // screen reader cannot see: "Beat this run: 04:32, 2" told it nothing.
  const label = [
    t("challenge.beatThisRun"),
    target.timeSeconds != null
      ? t("challenge.targetTime", { time: formatSpokenDuration(target.timeSeconds) })
      : null,
    target.mistakes != null ? t("challenge.targetMistakes", { count: target.mistakes }) : null,
  ]
    .filter(Boolean)
    .join(t("listSeparator"));

  return (
    <View
      accessible
      accessibilityLabel={label}
      className="border-line bg-surface-muted flex-row flex-wrap items-center justify-center gap-x-3 gap-y-1 rounded-2xl border px-4 py-2"
    >
      <View className="flex-row items-center gap-1.5">
        <SimpleIcon name="target" tone="ink" size={15} />
        <Text className="text-ink text-sm font-semibold">{t("challenge.beatThisRun")}</Text>
      </View>
      {parts.map((part) => (
        <View key={part.icon} className="flex-row items-center gap-1.5">
          <SimpleIcon name={part.icon} tone="muted" size={15} />
          <Text
            className="text-ink-soft text-sm font-semibold"
            style={{ fontVariant: ["tabular-nums"] }}
          >
            {part.value}
          </Text>
        </View>
      ))}
    </View>
  );
}

/**
 * The result, as figures: time, mistakes and hints under the level's name. Read
 * by a screen reader as one sentence rather than as loose numbers.
 */
function CompletionFigures({
  game,
  level,
  spokenSummary,
}: {
  game: GameState;
  level: string;
  spokenSummary: string;
}) {
  const { t } = useTranslation();
  const settings = useSettingsStore((s) => s.settings);
  const figures = [
    settings.timerEnabled
      ? { label: t("game.statTime"), value: formatDuration(game.elapsedSeconds) }
      : null,
    settings.mistakeTrackingEnabled
      ? { label: t("game.statMistakes"), value: String(game.mistakes) }
      : null,
    { label: t("game.statHints"), value: String(game.hintsUsed) },
  ].filter((figure) => figure != null);

  return (
    <View accessible accessibilityLabel={spokenSummary}>
      <Text className="text-ink-soft text-center">{level}</Text>
      <View className="bg-canvas mt-3 flex-row rounded-2xl px-2 py-4">
        {figures.map((figure) => (
          <StatItem key={figure.label} label={figure.label}>
            <Text
              adjustsFontSizeToFit
              numberOfLines={1}
              minimumFontScale={0.7}
              className="text-ink text-2xl font-bold"
              style={{ fontVariant: ["tabular-nums"] }}
            >
              {figure.value}
            </Text>
          </StatItem>
        ))}
      </View>
    </View>
  );
}

/** The same result as one spoken sentence, with the time read as a duration. */
function completionSummary(
  game: GameState,
  settings: { timerEnabled: boolean; mistakeTrackingEnabled: boolean },
  dailyTrack: DailyTrack | null,
): string {
  const parts = [
    dailyTrack != null ? dailyTrackName(dailyTrack) : difficultyLabel(game.difficulty),
  ];
  if (settings.timerEnabled) {
    parts.push(formatSpokenDuration(game.elapsedSeconds));
  }
  if (settings.mistakeTrackingEnabled) {
    parts.push(i18n.t("game.mistakesSpoken", { count: game.mistakes }));
  }
  parts.push(i18n.t("game.hintsSpoken", { count: game.hintsUsed }));
  return parts.join(i18n.t("listSeparator"));
}

function OverlayButton({
  icon,
  label,
  primary,
  onPress,
  accessibilityLabel,
  accessibilityHint,
  className,
}: {
  icon: SimpleIconName;
  label: string;
  primary?: boolean;
  onPress: () => void;
  /** Defaults to the visible label, which Voice Control needs to tap it. */
  accessibilityLabel?: string;
  accessibilityHint?: string;
  className?: string;
}) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityHint={accessibilityHint}
      className={clsx(
        "w-full flex-row items-center justify-center gap-2 rounded-2xl py-4 active:opacity-80",
        primary ? "bg-primary" : "border-line bg-surface-muted border",
        className,
      )}
    >
      <SimpleIcon name={icon} tone={primary ? "onPrimary" : "muted"} />
      <Text className={clsx("text-lg font-semibold", primary ? "text-on-primary" : "text-ink")}>
        {label}
      </Text>
    </Pressable>
  );
}

function OverlayHeading({ children, className }: { children: string; className: string }) {
  const focusRef = useAccessibilityFocus();

  return (
    <NativeView ref={focusRef} accessible accessibilityRole="header" accessibilityLabel={children}>
      <Text accessible={false} className={className}>
        {children}
      </Text>
    </NativeView>
  );
}
