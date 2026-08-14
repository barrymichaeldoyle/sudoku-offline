import type { ComponentProps, ComponentType } from "react";

import {
  ChartColumn,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Cog,
  Eraser,
  Eye,
  CircleHelp,
  House,
  Keyboard,
  Lightbulb,
  Pause,
  Play,
  Plus,
  Redo2,
  RotateCcw,
  Share2,
  StickyNote,
  Trophy,
  Undo2,
  X,
} from "lucide-react-native";

import { useCSSVariable } from "@/tw";

export type SimpleIconName =
  | "back"
  | "check"
  | "close"
  | "down"
  | "erase"
  | "eye"
  | "forward"
  | "hint"
  | "help"
  | "home"
  | "input"
  | "notes"
  | "pause"
  | "play"
  | "plus"
  | "redo"
  | "restart"
  | "settings"
  | "share"
  | "stats"
  | "trophy"
  | "undo";

type SimpleIconProps = {
  name: SimpleIconName;
  tone?: "ink" | "muted" | "primary" | "onPrimary" | "success";
  size?: number;
};

type LucideComponent = ComponentType<ComponentProps<typeof Cog>>;

const ICONS: Record<SimpleIconName, LucideComponent> = {
  back: ChevronLeft,
  check: Check,
  close: X,
  down: ChevronDown,
  erase: Eraser,
  eye: Eye,
  forward: ChevronRight,
  hint: Lightbulb,
  help: CircleHelp,
  home: House,
  input: Keyboard,
  notes: StickyNote,
  pause: Pause,
  play: Play,
  plus: Plus,
  redo: Redo2,
  restart: RotateCcw,
  settings: Cog,
  share: Share2,
  stats: ChartColumn,
  trophy: Trophy,
  undo: Undo2,
};

const COLOR_VARIABLES: Record<NonNullable<SimpleIconProps["tone"]>, string> = {
  ink: "--color-ink",
  muted: "--color-ink-soft",
  primary: "--color-primary",
  onPrimary: "--color-on-primary",
  success: "--color-success",
};

export function SimpleIcon({ name, tone = "muted", size = 17 }: SimpleIconProps) {
  const color = useCSSVariable(COLOR_VARIABLES[tone]);
  const Icon = ICONS[name];
  return <Icon color={color} size={size} strokeWidth={2.25} />;
}
