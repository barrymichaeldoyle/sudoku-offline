import { Fredoka_700Bold } from "@expo-google-fonts/fredoka/700Bold";
import { useFonts } from "expo-font";
import { useTranslation } from "react-i18next";

import { Text } from "@/tw";

export function useBookType() {
  const [loaded] = useFonts({ Fredoka: Fredoka_700Bold });
  return loaded ? { fontFamily: "Fredoka" } : { fontWeight: "900" as const };
}

export function BookTitle({ size }: { size: number }) {
  const { t } = useTranslation();
  const type = useBookType();
  return (
    <Text
      accessibilityRole="header"
      accessibilityLabel={t("home.title")}
      className="text-ink text-center"
      adjustsFontSizeToFit
      numberOfLines={1}
      allowFontScaling={false}
      style={{ ...type, fontSize: size, letterSpacing: -size * 0.018 }}
    >
      {t("home.title").toLowerCase()}
    </Text>
  );
}
