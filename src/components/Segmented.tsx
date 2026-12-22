import { clsx } from "clsx";

import { Pressable, Text, View } from "@/tw";

export type SegmentOption<T extends string> = {
  value: T;
  label: string;
  a11yLabel?: string;
  a11yHint?: string;
};

/**
 * A single-choice picker drawn as one track with the chosen segment filled in
 * the brand primary. `stacked` lays the segments out vertically, for large
 * Dynamic Type sizes where side-by-side labels would truncate.
 */
export function Segmented<T extends string>({
  options,
  value,
  onChange,
  stacked = false,
}: {
  options: readonly SegmentOption<T>[];
  value: T;
  onChange: (value: T) => void;
  stacked?: boolean;
}) {
  return (
    <View className={clsx("bg-surface-muted gap-1 rounded-xl p-1", !stacked && "flex-row")}>
      {options.map((option) => {
        const active = option.value === value;
        return (
          <Pressable
            key={option.value}
            onPress={() => onChange(option.value)}
            accessibilityRole="button"
            accessibilityState={{ selected: active }}
            accessibilityLabel={option.a11yLabel ?? option.label}
            accessibilityHint={option.a11yHint}
            className={clsx(
              "items-center justify-center rounded-lg px-3 py-2.5",
              !stacked && "flex-1",
              active ? "bg-primary" : "active:opacity-60",
            )}
          >
            <Text
              className={clsx(
                "text-center text-sm",
                active ? "text-on-primary font-semibold" : "text-ink font-medium",
              )}
            >
              {option.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}
