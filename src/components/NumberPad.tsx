import { clsx } from "clsx";
import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { Keyframe, ReduceMotion } from "react-native-reanimated";

import { isDigitCompleted } from "@/domain/sudoku/board";
import { BOARD_SIZE } from "@/domain/sudoku/types";
import { useLayoutSize } from "@/hooks/useLayoutSize";
import { useGameStore } from "@/state/useGameStore";
import { useSettingsStore } from "@/state/useSettingsStore";
import { Pressable, Text, View } from "@/tw";
import { Animated } from "@/tw/animated";

const NUMBERS = Array.from({ length: BOARD_SIZE }, (_, i) => i + 1);

// Quick side-to-side "no" shake for a locked button whose digit was typed on a
// hardware keyboard — the rejection needs to be visible, not silent.
const LOCKED_SHAKE = new Keyframe({
  0: { transform: [{ translateX: 0 }] },
  20: { transform: [{ translateX: -5 }] },
  40: { transform: [{ translateX: 5 }] },
  60: { transform: [{ translateX: -4 }] },
  80: { transform: [{ translateX: 2 }] },
  100: { transform: [{ translateX: 0 }] },
})
  .duration(280)
  .reduceMotion(ReduceMotion.System);

/**
 * `grid` lays the nine numbers out 3 by 3 for a narrow side column (the board
 * beside the controls, on a wide but short window). The default is one row.
 * `roomy` makes taller keys with bigger digits, for a phone with spare height.
 */
export function NumberPad({
  grid = false,
  roomy = false,
}: { grid?: boolean; roomy?: boolean } = {}) {
  const { t } = useTranslation();
  const game = useGameStore((s) => s.game);
  const inputMode = useSettingsStore((s) => s.settings.inputMode);
  const selectedNumber = useGameStore((s) => s.selectedNumber);
  const pressNumber = useGameStore((s) => s.pressNumber);
  const lockedFlash = useGameStore((s) => s.lockedDigitFlash);
  // Lock the pad once the puzzle is finished so a peek at the board can't edit it.
  const completed = game?.status === "completed";
  const showRemainingCounts = useSettingsStore((s) => s.settings.showRemainingCounts);
  const disableCompletedNumbers = useSettingsStore((s) => s.settings.disableCompletedNumbers);
  const { large } = useLayoutSize();

  const remaining = useMemo(() => {
    const counts = Array.from({ length: BOARD_SIZE + 1 }, () => BOARD_SIZE);
    if (game) {
      for (const value of game.values) {
        if (value != null) {
          counts[value] -= 1;
        }
      }
    }
    return counts;
  }, [game]);

  // Completion is structural (nine copies, no shared row/col/box), not just a
  // count of nine: an over-placed digit with duplicates must stay unlocked or
  // it can never be entered in the box that still needs it.
  const completedDigits = useMemo(
    () => NUMBERS.map((num) => (game ? isDigitCompleted(game.values, num) : false)),
    [game],
  );

  const renderNumber = (num: number) => {
    const isSelected = inputMode === "number" && selectedNumber === num;
    const left = Math.max(0, remaining[num]);
    // Only dim/lock a completed digit when the player opted in; otherwise
    // it stays a normal, tappable button.
    const isComplete = completedDigits[num - 1];
    const locked = completed || (disableCompletedNumbers && isComplete);
    const isFlashing = lockedFlash?.digit === num;
    return (
      <View key={num} className="flex-1">
        {/* Remounting on the flash nonce replays the entering shake, so
                every rejected keystroke shakes again — even the same digit
                twice in a row. */}
        <Animated.View
          key={isFlashing ? `flash-${lockedFlash.nonce}` : "static"}
          entering={isFlashing ? LOCKED_SHAKE : undefined}
        >
          <Pressable
            onPress={() => pressNumber(num)}
            disabled={locked}
            accessibilityRole="button"
            accessibilityLabel={
              showRemainingCounts
                ? t("numberPad.remaining", { number: num, count: left })
                : t("numberPad.number", { number: num })
            }
            accessibilityHint={inputMode === "number" ? t("numberPad.placeHint") : undefined}
            accessibilityState={{ selected: isSelected, disabled: locked }}
            className={clsx(
              "items-center justify-center rounded-xl",
              large
                ? showRemainingCounts
                  ? "min-h-20 py-4"
                  : "min-h-20 py-5"
                : showRemainingCounts
                  ? roomy
                    ? "py-3"
                    : "py-2"
                  : roomy
                    ? "py-5"
                    : "py-3.5",
              grid && large && "min-h-24",
              isSelected ? "bg-primary" : "bg-surface-muted",
              locked && "opacity-40",
            )}
          >
            <Text
              allowFontScaling={false}
              className={clsx(
                "font-semibold leading-tight",
                large ? "text-4xl" : roomy ? "text-3xl" : "text-2xl",
                isSelected ? "text-on-primary" : locked ? "text-ink-soft" : "text-ink",
              )}
            >
              {num}
            </Text>
            {showRemainingCounts ? (
              <Text
                allowFontScaling={false}
                className={clsx(
                  "font-semibold leading-none",
                  large ? "text-sm" : roomy ? "text-xs" : "text-[10px]",
                  isSelected ? "text-on-primary" : locked ? "text-ink-dim" : "text-ink-soft",
                )}
              >
                {left}
              </Text>
            ) : null}
          </Pressable>
        </Animated.View>
      </View>
    );
  };

  // The two layouts get distinct keys so switching between them (an iPhone Duo
  // folding mid-game, an iPad rotating) remounts the pad. Reusing the views
  // matched row container 3 with button 3, and button 6 likewise, leaving those
  // two buttons stuck at a row's width after the switch.
  if (grid) {
    return (
      <View key="grid" className={large ? "gap-3" : "gap-1.5"}>
        {[0, 3, 6].map((start) => (
          <View key={`row-${start}`} className={large ? "flex-row gap-3" : "flex-row gap-1.5"}>
            {NUMBERS.slice(start, start + 3).map(renderNumber)}
          </View>
        ))}
      </View>
    );
  }
  return (
    <View key="row" className="flex-row justify-between gap-1.5">
      {NUMBERS.map(renderNumber)}
    </View>
  );
}
