import { useTranslation } from "react-i18next";

import { SimpleIcon } from "@/components/SimpleIcon";
import { useGameStore } from "@/state/useGameStore";
import { useSettingsStore } from "@/state/useSettingsStore";
import { Pressable, Text } from "@/tw";

export function InputModeToggle() {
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
      className="bg-surface-muted w-[120px] flex-row items-center gap-2 rounded-full px-3 py-1.5 active:opacity-70"
    >
      <SimpleIcon name="input" tone="muted" size={16} />
      <Text
        adjustsFontSizeToFit
        numberOfLines={1}
        minimumFontScale={0.7}
        className="text-ink flex-1 text-center text-xs font-semibold"
      >
        {current}
      </Text>
    </Pressable>
  );
}
