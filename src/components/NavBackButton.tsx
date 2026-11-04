import { useTranslation } from "react-i18next";

import { SimpleIcon } from "@/components/SimpleIcon";
import { Pressable } from "@/tw";

/** Chevron-only back control — matches the game screen header. */
export function NavBackButton({ onPress }: { onPress: () => void }) {
  const { t } = useTranslation();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={t("common.goBack")}
      className="-ml-1 h-10 w-10 items-center justify-center active:opacity-60"
    >
      <SimpleIcon name="back" tone="primary" size={22} />
    </Pressable>
  );
}
