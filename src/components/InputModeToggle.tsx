import { clsx } from "clsx";
import { useTranslation } from "react-i18next";

import { SimpleIcon } from "@/components/SimpleIcon";
import { useLayoutSize } from "@/hooks/useLayoutSize";
import { useGameStore } from "@/state/useGameStore";
import { useSettingsStore } from "@/state/useSettingsStore";
import { Pressable, Text } from "@/tw";

export function InputModeToggle() {
  const { large } = useLayoutSize();
  const inputMode = useSettingsStore((s) => s.settings.inputMode);
  const setInputMode = useGameStore((s) => s.setInputMode);
  const { t } = useTranslation();
  const current = t(inputMode === "cell" ? "inputMode.cell" : "inputMode.number");
  const other = t(inputMode === "cell" ? "inputMode.number" : "inputMode.cell");

  return (
    <Pressable
      onPress={() => setInputMode(inputMode === "cell" ? "number" : "cell")}
      accessibilityRole="button"
      // The label includes the visible text so Voice Control can tap it. No
      // `selected` state: it announced "selected" to mean "number mode is on".
      accessibilityLabel={t("inputMode.label", { mode: current })}
      accessibilityHint={t("inputMode.switchHint", { mode: other })}
      // Fixed width so the pill doesn't resize between the two labels; the icon
      // sits at the left and the label is centered in the remaining space.
      className={clsx(
        "bg-surface-muted flex-row items-center justify-center gap-2 rounded-full px-3 active:opacity-70",
        large ? "min-h-11 w-[160px] py-2" : "w-[120px] py-1.5",
      )}
    >
      <SimpleIcon name="input" tone="muted" size={16} />
      <Text
        adjustsFontSizeToFit
        numberOfLines={1}
        minimumFontScale={0.7}
        className={clsx("text-ink flex-1 text-center font-semibold", large ? "text-sm" : "text-xs")}
      >
        {current}
      </Text>
    </Pressable>
  );
}
