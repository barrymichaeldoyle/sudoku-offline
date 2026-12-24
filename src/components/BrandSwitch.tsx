import { Platform, Switch, type SwitchProps } from "react-native";

import { useCSSVariable } from "@/tw";

/**
 * The system switch, tinted with the brand primary (indigo in light, gold in
 * dark) instead of iOS green, the one colour the app uses nowhere else.
 */
export function BrandSwitch(props: SwitchProps) {
  const on = useCSSVariable("--color-primary");
  const off = useCSSVariable("--color-surface-muted");
  const thumbOn = useCSSVariable("--color-on-primary");
  const thumbOff = useCSSVariable("--color-ink-dim");
  return (
    <Switch
      trackColor={{ true: String(on), false: String(off) }}
      ios_backgroundColor={String(off)}
      // Android tints the thumb with the platform's teal accent unless told otherwise.
      thumbColor={Platform.OS === "android" ? String(props.value ? thumbOn : thumbOff) : undefined}
      {...props}
    />
  );
}
