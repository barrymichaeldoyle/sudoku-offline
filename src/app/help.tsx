import Constants from "expo-constants";
import { useRouter } from "expo-router";
import { useTranslation } from "react-i18next";
import { Linking } from "react-native";

import { GroupedList } from "@/components/GroupedList";
import { Screen } from "@/components/Screen";
import { ScreenHeader } from "@/components/ScreenHeader";
import { SimpleIcon } from "@/components/SimpleIcon";
import { Pressable, ScrollView, Text, View } from "@/tw";

const SUPPORT_URL = "https://barrymichaeldoyle.github.io/sudoku-offline/support.html";
const PRIVACY_URL = "https://barrymichaeldoyle.github.io/sudoku-offline/privacy.html";

// Keys, not text: the guide is rendered through t() so it follows the language.
const PLAY_GUIDE = [
  { title: "help.fillTitle", body: "help.fillBody" },
  { title: "help.notesTitle", body: "help.notesBody" },
  { title: "help.inputTitle", body: "help.inputBody" },
  { title: "help.hintsTitle", body: "help.hintsBody" },
] as const;

export default function HelpScreen() {
  const router = useRouter();
  const { t } = useTranslation();
  const version = Constants.expoConfig?.version ?? t("help.versionUnknown");

  const open = async (url: string) => {
    if (await Linking.canOpenURL(url)) {
      await Linking.openURL(url);
    }
  };

  return (
    <Screen className="bg-canvas flex-1">
      <ScreenHeader title={t("help.title")} onBack={() => router.back()} />
      <ScrollView
        className="flex-1"
        contentInsetAdjustmentBehavior="automatic"
        contentContainerClassName="p-6"
      >
        <View className="w-full max-w-[640px] gap-7 self-center">
          <View className="gap-3">
            <SectionLabel>{t("help.howToPlay")}</SectionLabel>
            {/* Read-only guidance sits on the canvas, split by hairlines: a box
                would signal a tap target (DESIGN_GUIDELINES §21.1). */}
            <View className="px-1">
              {PLAY_GUIDE.map((item, i) => (
                <View
                  key={item.title}
                  className={i > 0 ? "border-line gap-1 border-t py-3.5" : "gap-1 pb-3.5"}
                >
                  <Text className="text-ink text-base font-semibold">{t(item.title)}</Text>
                  <Text className="text-ink-soft text-[15px] leading-[22px]">{t(item.body)}</Text>
                </View>
              ))}
            </View>
          </View>

          <View className="gap-3">
            <SectionLabel>{t("help.getHelp")}</SectionLabel>
            <GroupedList>
              <ExternalLink
                key="support"
                title={t("help.supportTitle")}
                description={t("help.supportDescription")}
                onPress={() => void open(SUPPORT_URL)}
              />
              <ExternalLink
                key="privacy"
                title={t("help.privacyTitle")}
                description={t("help.privacyDescription")}
                onPress={() => void open(PRIVACY_URL)}
              />
            </GroupedList>
          </View>

          <View className="gap-3">
            <SectionLabel>{t("help.about")}</SectionLabel>
            <View className="gap-1 px-1">
              <Text className="text-ink text-base font-semibold">{t("help.appName")}</Text>
              <Text className="text-ink-soft text-[15px] leading-[22px]">
                {t("help.aboutBody")}
              </Text>
              <Text selectable className="text-ink-dim pt-1 text-xs">
                {t("help.version", { version })}
              </Text>
            </View>
          </View>
        </View>
      </ScrollView>
    </Screen>
  );
}

function SectionLabel({ children }: { children: string }) {
  return (
    <Text
      accessibilityRole="header"
      className="text-ink-soft px-1 text-xs font-semibold tracking-widest uppercase"
    >
      {children}
    </Text>
  );
}

function ExternalLink({
  title,
  description,
  onPress,
}: {
  title: string;
  description: string;
  onPress: () => void;
}) {
  const { t } = useTranslation();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="link"
      accessibilityLabel={title}
      accessibilityHint={t("help.linkHint", { description })}
      className="flex-row items-center gap-3 px-4 py-3 active:opacity-70"
    >
      <View className="flex-1 gap-0.5">
        <Text className="text-ink text-base font-medium">{title}</Text>
        <Text className="text-ink-soft text-sm">{description}</Text>
      </View>
      <SimpleIcon name="external" tone="muted" size={18} />
    </Pressable>
  );
}
