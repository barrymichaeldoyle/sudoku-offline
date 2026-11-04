import { useLocalSearchParams, useRouter } from "expo-router";
import { useTranslation } from "react-i18next";

import { SolutionBoard } from "@/components/Board/SolutionBoard";
import { Screen } from "@/components/Screen";
import { ScreenHeader } from "@/components/ScreenHeader";
import { useGameStore } from "@/state/useGameStore";
import { ScrollView, Text, View } from "@/tw";

/**
 * Read-only view of the open puzzle's solution, opened from Settings. It never
 * writes to the game, so the board, stats, and streak are unaffected.
 */
export default function SolutionScreen() {
  const router = useRouter();
  const { t } = useTranslation();
  const { gameId } = useLocalSearchParams<{ gameId?: string }>();
  const game = useGameStore((s) => (gameId && s.game?.id === gameId ? s.game : null));

  return (
    <Screen className="bg-canvas flex-1">
      <ScreenHeader title={t("solution.title")} onBack={() => router.back()} />
      <ScrollView contentInsetAdjustmentBehavior="automatic" contentContainerClassName="p-6">
        <View className="w-full max-w-[640px] gap-4 self-center">
          {game ? (
            <>
              <SolutionBoard givens={game.givens} solution={game.solution} />
              <Text className="text-ink-soft text-sm">{t("solution.explainer")}</Text>
            </>
          ) : (
            <Text className="text-ink-soft text-center">{t("solution.notOpen")}</Text>
          )}
        </View>
      </ScrollView>
    </Screen>
  );
}
