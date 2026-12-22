import { clsx } from "clsx";
import { useTranslation } from "react-i18next";

import { SimpleIcon, type SimpleIconName } from "@/components/SimpleIcon";
import { useLayoutSize } from "@/hooks/useLayoutSize";
import { useGameStore } from "@/state/useGameStore";
import { useHintCooldownRemaining } from "@/state/useHintCooldown";
import { useSettingsStore } from "@/state/useSettingsStore";
import { Pressable, Text, View } from "@/tw";

type ControlButtonProps = {
  label: string;
  /** Spoken name when it should differ from the visible label (a countdown). */
  a11yLabel?: string;
  a11yHint?: string;
  icon: SimpleIconName;
  active?: boolean;
  /** Shows a tick badge in the top-right corner without affecting layout. */
  checked?: boolean;
  disabled?: boolean;
  /** Taller button, for a phone with spare height above the board. */
  roomy?: boolean;
  onPress: () => void;
};

function ControlButton({
  label,
  a11yLabel,
  a11yHint,
  icon,
  active,
  checked,
  disabled,
  roomy,
  onPress,
}: ControlButtonProps) {
  const { large } = useLayoutSize();
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={a11yLabel ?? label}
      accessibilityHint={a11yHint}
      accessibilityState={{ disabled: !!disabled, selected: !!active || !!checked }}
      className={clsx(
        "flex-1 items-center justify-center rounded-xl",
        large ? "gap-1 py-5" : roomy ? "gap-0.5 py-4" : "py-3",
        active ? "bg-primary" : "bg-surface-muted",
        disabled && "opacity-40",
      )}
    >
      <SimpleIcon name={icon} tone={active ? "onPrimary" : "muted"} size={large ? 30 : undefined} />
      <Text
        adjustsFontSizeToFit
        minimumFontScale={0.72}
        numberOfLines={1}
        className={clsx(
          "font-semibold",
          large ? "text-base" : "text-sm",
          active ? "text-on-primary" : "text-ink-soft",
        )}
      >
        {label}
      </Text>
      {/* Absolutely positioned so toggling it never shifts the icon/label. */}
      {checked ? (
        <View className="absolute top-1 right-1.5">
          <SimpleIcon name="check" tone={active ? "onPrimary" : "primary"} size={13} />
        </View>
      ) : null}
    </Pressable>
  );
}

export function GameControls({ roomy = false }: { roomy?: boolean } = {}) {
  const inputMode = useSettingsStore((s) => s.settings.inputMode);
  const eraseArmed = useGameStore((s) => s.eraseArmed);
  const notesMode = useGameStore((s) => s.notesMode);
  const canUndo = useGameStore((s) => s.undoStack.length > 0);
  const canRedo = useGameStore((s) => s.redoStack.length > 0);
  // A finished board is read-only, so its edit tools are locked while the
  // player reviews it (Reset stays available on the board itself).
  const completed = useGameStore((s) => s.game?.status === "completed");
  const toggleNotesMode = useGameStore((s) => s.toggleNotesMode);
  const erase = useGameStore((s) => s.erase);
  const requestHint = useGameStore((s) => s.requestHint);
  const undo = useGameStore((s) => s.undo);
  const redo = useGameStore((s) => s.redo);
  const hintCooldown = useHintCooldownRemaining();
  const { t } = useTranslation();

  return (
    <View className="flex-row gap-2">
      <ControlButton
        roomy={roomy}
        label={t("controls.undo")}
        icon="undo"
        disabled={completed || !canUndo}
        onPress={undo}
      />
      <ControlButton
        roomy={roomy}
        label={t("controls.redo")}
        icon="redo"
        disabled={completed || !canRedo}
        onPress={redo}
      />
      <ControlButton
        roomy={roomy}
        label={t("controls.erase")}
        a11yHint={inputMode === "number" ? t("controls.eraseHint") : undefined}
        icon="erase"
        active={inputMode === "number" && eraseArmed}
        disabled={completed}
        onPress={erase}
      />
      <ControlButton
        roomy={roomy}
        label={t("controls.notes")}
        icon="notes"
        active={notesMode}
        checked={notesMode}
        disabled={completed}
        onPress={toggleNotesMode}
      />
      <ControlButton
        roomy={roomy}
        label={
          hintCooldown > 0
            ? t("controls.hintCooldown", { seconds: hintCooldown })
            : t("controls.hint")
        }
        // The visible countdown changes every second and its "s" would be spelled
        // out, so screen readers hear a stable name with the wait in the hint.
        a11yLabel={t("controls.hint")}
        a11yHint={
          hintCooldown > 0 ? t("controls.hintCooldownHint", { count: hintCooldown }) : undefined
        }
        icon="hint"
        disabled={completed || hintCooldown > 0}
        onPress={requestHint}
      />
    </View>
  );
}
