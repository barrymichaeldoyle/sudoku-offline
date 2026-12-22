import { clsx } from "clsx";
import { useTranslation } from "react-i18next";
import { useWindowDimensions } from "react-native";

import { useLayoutSize } from "@/hooks/useLayoutSize";
import { Text, View } from "@/tw";

/**
 * The editorial stats language, shared by Home and Stats.
 *
 * The rule these enforce: a **container means the row is actionable**, bare
 * canvas means it is there to be read. Figures and meters below never draw a
 * box — the numeral carries the weight and a hairline rule does the grouping.
 * Boxes are reserved for lists you can tap (see `RecentGamesSection`).
 *
 * Figures use `font-rounded`, which resolves to SF Rounded on iOS and falls
 * back to the platform sans on Android (see `--font-rounded` in global.css).
 * Numbers are the product in a Sudoku app, so they get the one deliberate
 * typographic choice in the system.
 */

/** Caps section label over a hairline rule. Groups without drawing a box. */
export function SectionHeading({ children }: { children: string }) {
  const { large } = useLayoutSize();
  return (
    <View className="border-line/70 border-b pb-2">
      <Text
        accessibilityRole="header"
        maxFontSizeMultiplier={1.5}
        className={
          large
            ? "text-ink font-rounded text-2xl font-bold"
            : "text-ink-soft text-xs font-semibold tracking-widest uppercase"
        }
      >
        {children}
      </Text>
    </View>
  );
}

/**
 * One headline number with its label beneath. No box, no icon: at this size the
 * numeral is the strongest element on the screen and decoration only competes
 * with it.
 *
 * The figure is capped at 1.4x text scaling so a large-text setting cannot push
 * a four-character value out of its column, while the label scales freely.
 */
export function Figure({
  value,
  spokenValue,
  label,
  hint,
  tone = "ink",
}: {
  value: string;
  /** How a screen reader should say `value` when it differs ("2h 14m"). */
  spokenValue?: string;
  label: string;
  hint?: string;
  tone?: "ink" | "primary";
}) {
  const { large } = useLayoutSize();
  const { t } = useTranslation();
  const spoken = { label, value: spokenValue ?? value };
  return (
    // One element for screen readers, label first: otherwise the number, its
    // label and the hint are three separate stops, and the number comes first.
    <View
      accessible
      accessibilityLabel={
        hint ? t("stats.figureWithHint", { ...spoken, hint }) : t("stats.figure", spoken)
      }
      className="flex-1 gap-0.5"
    >
      <Text
        maxFontSizeMultiplier={1.4}
        numberOfLines={1}
        adjustsFontSizeToFit
        minimumFontScale={0.6}
        className={clsx(
          "font-rounded font-bold tabular-nums",
          tone === "primary" ? "text-primary" : "text-ink",
          large ? "text-5xl" : "text-4xl",
        )}
      >
        {value}
      </Text>
      <Text className={clsx("text-ink-soft", large ? "text-base" : "text-sm")}>{label}</Text>
      {hint ? <Text className="text-ink-dim text-xs">{hint}</Text> : null}
    </View>
  );
}

/**
 * Figures laid side by side on the canvas. Stacks vertically once text is
 * scaled up, so the columns never crush at accessibility sizes.
 */
export function FigureRow({ children }: { children: React.ReactNode }) {
  const largeText = useWindowDimensions().fontScale >= 1.4;
  return (
    <View className={clsx("gap-5", largeText ? "gap-6" : "flex-row items-start")}>{children}</View>
  );
}

/**
 * A breakdown row: label and count on one line, a proportional bar beneath, and
 * the exact times under that. The bar replaces the old donut — it carries the
 * same share-of-play reading, but attached to the row that already holds the
 * precise numbers instead of duplicating them in a separate chart.
 */
export function MeterRow({
  label,
  note,
  colorClass,
  count,
  countLabel,
  share,
  detail,
  spoken,
  first = false,
}: {
  label: string;
  note?: string;
  colorClass: string;
  count: number;
  countLabel: string;
  /** 0–1 share of the section total; drives the bar width only. Never
   * scaled to the peak category: a full-width bar beside "12 done" reads as
   * "12 of 12 complete" rather than "most of what you play". */
  share: number;
  detail?: string;
  /** The whole row as one spoken summary, read in place of its parts. */
  spoken?: string;
  first?: boolean;
}) {
  const { fontScale } = useWindowDimensions();
  const { large } = useLayoutSize();
  const largeText = fontScale >= 1.4;
  const empty = count === 0;
  // Give a non-zero count a visible sliver even when its share rounds to ~0.
  const pct = empty ? 0 : Math.max(3, Math.round(share * 100));

  return (
    <View
      accessible={spoken != null}
      accessibilityLabel={spoken}
      className={clsx("gap-2 py-3", !first && "border-line/60 border-t", empty && "opacity-45")}
    >
      <View
        className={clsx("gap-1", !largeText && "flex-row items-baseline justify-between gap-3")}
      >
        <View className="shrink flex-row items-center gap-2.5">
          <View className={clsx("h-2.5 w-2.5 shrink-0 rounded-full", colorClass)} />
          <Text className={clsx("text-ink font-medium", large ? "text-lg" : "text-base")}>
            {label}
          </Text>
          {note ? <Text className="text-ink-dim shrink text-xs">{note}</Text> : null}
        </View>
        <Text
          className={clsx(
            "text-ink font-rounded font-semibold tabular-nums",
            large ? "text-lg" : "text-base",
          )}
        >
          {count}
          <Text className="text-ink-soft font-sans text-sm font-normal"> {countLabel}</Text>
        </Text>
      </View>

      <View className="bg-surface-muted h-1.5 overflow-hidden rounded-full">
        <View
          className={clsx("h-full rounded-full", colorClass)}
          style={{ width: `${pct}%` }}
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
        />
      </View>

      {detail ? (
        <Text className={clsx("text-ink-soft tabular-nums", large ? "text-sm" : "text-xs")}>
          {detail}
        </Text>
      ) : null}
    </View>
  );
}
