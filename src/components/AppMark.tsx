import Svg, { Defs, G, Line, LinearGradient, Polygon, Rect, Stop } from "react-native-svg";

import { View } from "@/tw";

const SIZE = { sm: 60, md: 72, lg: 104 } as const;

// Brand colours, fixed rather than themed: the mark is the app icon, and the
// icon is the same on a light or dark home screen. The navy tile holds its own
// against both the cream and the indigo canvas.
const CREAM = "#F7F3EA";
const INDIGO = "#2F3A5F";
const CELL_LINE = "#DCD3C0";
const GOLD = "#DDBB72";
const NAVY_TOP = "#3A4773";
const NAVY_BOTTOM = "#222B47";

/** The 7 in the gold cell, in unit-cell coordinates (see scripts/generate-icons.mjs). */
const SEVEN = "0.27,0.2 0.75,0.2 0.75,0.31 0.51,0.81 0.38,0.81 0.61,0.32 0.27,0.32";

/**
 * Brand mark: the app icon (navy tile, cream 9x9 board, gold cell with a 7),
 * drawn in vector so it stays crisp at every size. Mirrors
 * scripts/generate-icons.mjs; change both together.
 */
export function AppMark({ size = "md" }: { size?: "sm" | "md" | "lg" }) {
  const px = SIZE[size];
  // Work in a 100-unit box: the board is 70 units, centred.
  const b0 = 15;
  const B = 70;
  const c3 = B / 3;
  const c9 = B / 9;
  const minor = [1, 2, 4, 5, 7, 8];
  return (
    <View
      accessible={false}
      importantForAccessibility="no-hide-descendants"
      accessibilityElementsHidden
      style={{
        width: px,
        height: px,
        borderRadius: px * 0.2237,
        overflow: "hidden",
        borderCurve: "continuous",
      }}
    >
      <Svg width={px} height={px} viewBox="0 0 100 100">
        <Defs>
          <LinearGradient id="tile" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={NAVY_TOP} />
            <Stop offset="1" stopColor={NAVY_BOTTOM} />
          </LinearGradient>
        </Defs>
        <Rect width={100} height={100} fill="url(#tile)" />
        <Rect x={b0} y={b0 + 1.2} width={B} height={B} rx={7} fill="#0B1020" opacity={0.3} />
        <Rect x={b0} y={b0} width={B} height={B} rx={7} fill={CREAM} />
        <G>
          {minor.map((i) => (
            <G key={i}>
              <Line
                x1={b0 + i * c9}
                y1={b0}
                x2={b0 + i * c9}
                y2={b0 + B}
                stroke={CELL_LINE}
                strokeWidth={0.6}
              />
              <Line
                x1={b0}
                y1={b0 + i * c9}
                x2={b0 + B}
                y2={b0 + i * c9}
                stroke={CELL_LINE}
                strokeWidth={0.6}
              />
            </G>
          ))}
        </G>
        {/* Gold cell, top right: square inner corners, the board's outer one. */}
        <Rect x={b0 + 2 * c3} y={b0} width={c3} height={c3} rx={7} fill={GOLD} />
        <Rect x={b0 + 2 * c3} y={b0 + c3 / 2} width={c3} height={c3 / 2} fill={GOLD} />
        <Rect x={b0 + 2 * c3} y={b0} width={c3 / 2} height={c3} fill={GOLD} />
        {[1, 2].map((i) => (
          <G key={i}>
            <Line
              x1={b0 + i * c3}
              y1={b0}
              x2={b0 + i * c3}
              y2={b0 + B}
              stroke={INDIGO}
              strokeWidth={2.2}
            />
            <Line
              x1={b0}
              y1={b0 + i * c3}
              x2={b0 + B}
              y2={b0 + i * c3}
              stroke={INDIGO}
              strokeWidth={2.2}
            />
          </G>
        ))}
        <G transform={`translate(${b0 + 2 * c3} ${b0}) scale(${c3})`}>
          <Polygon points={SEVEN} fill={INDIGO} />
        </G>
      </Svg>
    </View>
  );
}
