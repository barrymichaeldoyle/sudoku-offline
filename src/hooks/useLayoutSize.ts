import { useWindowDimensions } from "react-native";

/**
 * How much room the window gives the layout. Decided from the window, never the
 * device or orientation: an iPhone Duo changes window size when it folds or
 * unfolds while the app keeps running, and iPad windows can be any size, so the
 * same device can need any of these. (Apple's guidance for iPhone Duo: adapt to
 * size, not orientation.)
 */
export type LayoutSize = {
  /**
   * Room for bigger type and controls in both directions: iPad, or an unfolded
   * iPhone Duo held upright. Width alone is not enough: a wide but short window
   * given iPad-sized controls leaves the board almost no height.
   */
  large: boolean;
  /**
   * Wide and short, such as an unfolded iPhone Duo held sideways, or an iPad in
   * landscape: the board goes beside the controls instead of above them.
   */
  sideBySide: boolean;
  /**
   * Short and upright, such as a folded iPhone Duo or a small iPhone: tighter
   * chrome around the board, which otherwise shrinks below a comfortable size.
   */
  compactHeight: boolean;
  /**
   * Height is the scarce dimension: either a short upright window or the board
   * beside the controls. The game merges its stats into the top bar and slims
   * the progress bar, handing that height to the board.
   */
  compactChrome: boolean;
};

const LARGE_MIN = 700;
/** Below this height an upright window stacks too much chrome over the board. */
const COMPACT_HEIGHT_MAX = 760;
/** A window this much wider than tall has room for two columns. */
const SIDE_BY_SIDE_RATIO = 1.2;
const SIDE_BY_SIDE_MIN_WIDTH = 600;

export function layoutSizeFor(width: number, height: number): LayoutSize {
  const sideBySide = width >= height * SIDE_BY_SIDE_RATIO && width >= SIDE_BY_SIDE_MIN_WIDTH;
  const compactHeight = !sideBySide && height < COMPACT_HEIGHT_MAX;
  return {
    large: width >= LARGE_MIN && height >= LARGE_MIN,
    sideBySide,
    compactHeight,
    compactChrome: compactHeight || sideBySide,
  };
}

export function bookLayoutFor(width: number, height: number, fontScale: number) {
  if (fontScale >= 1.4) return "single";
  if (width >= 740 && width >= height * 1.1) return "spread";
  if (width >= 720 && height >= 850) return "portrait";
  return "single";
}

export function useLayoutSize(): LayoutSize {
  const { width, height } = useWindowDimensions();
  return layoutSizeFor(width, height);
}
