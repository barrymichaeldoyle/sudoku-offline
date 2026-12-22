import type { ComponentProps, ComponentType } from "react";

import {
  ArrowRight,
  ArrowUpRight,
  ChartColumn,
  Check,
  CircleX,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Cog,
  Eraser,
  Eye,
  Flame,
  Handshake,
  CircleHelp,
  House,
  Keyboard,
  Lightbulb,
  Medal,
  Pause,
  Play,
  Plus,
  Redo2,
  RotateCcw,
  Share2,
  StickyNote,
  Target,
  Timer,
  Trophy,
  Undo2,
  X,
} from "lucide-react-native";

import { useCSSVariable } from "@/tw";

export type SimpleIconName =
  | "arrow"
  | "back"
  | "check"
  | "close"
  | "down"
  | "erase"
  | "external"
  | "eye"
  | "flame"
  | "forward"
  | "handshake"
  | "hint"
  | "help"
  | "home"
  | "input"
  | "medal"
  | "mistake"
  | "notes"
  | "pause"
  | "play"
  | "plus"
  | "redo"
  | "restart"
  | "settings"
  | "share"
  | "stats"
  | "target"
  | "timer"
  | "trophy"
  | "undo";

type SimpleIconProps = {
  name: SimpleIconName;
  tone?: "ink" | "muted" | "primary" | "onPrimary" | "success" | "warning";
  size?: number;
};

type LucideComponent = ComponentType<ComponentProps<typeof Cog>>;

const ICONS: Record<SimpleIconName, LucideComponent> = {
  arrow: ArrowRight,
  back: ChevronLeft,
  check: Check,
  close: X,
  down: ChevronDown,
  erase: Eraser,
  external: ArrowUpRight,
  eye: Eye,
  flame: Flame,
  forward: ChevronRight,
  handshake: Handshake,
  hint: Lightbulb,
  help: CircleHelp,
  home: House,
  input: Keyboard,
  medal: Medal,
  mistake: CircleX,
  notes: StickyNote,
  pause: Pause,
  play: Play,
  plus: Plus,
  redo: Redo2,
  restart: RotateCcw,
  settings: Cog,
  share: Share2,
  stats: ChartColumn,
  target: Target,
  timer: Timer,
  trophy: Trophy,
  undo: Undo2,
};

const COLOR_VARIABLES: Record<NonNullable<SimpleIconProps["tone"]>, string> = {
  ink: "--color-ink",
  muted: "--color-ink-soft",
  primary: "--color-primary",
  onPrimary: "--color-on-primary",
  success: "--color-success",
  warning: "--color-warning",
};

export function SimpleIcon({ name, tone = "muted", size = 17 }: SimpleIconProps) {
  const color = useCSSVariable(COLOR_VARIABLES[tone]);
  const Icon = ICONS[name];
  return <Icon color={color} size={size} strokeWidth={2.25} />;
}
