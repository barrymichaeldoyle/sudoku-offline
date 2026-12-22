// Build-time app icon generator.
//
// Renders the Sudoku brand mark to the PNG asset set Expo expects, plus a master
// assets/logo.svg source. Run with: pnpm generate:icons
//
// The mark (revised 2026-12-21): a cream board on a navy tile, ruled as a real
// 9x9 Sudoku (faint cell lines, bold 3x3 box lines), with one gold cell holding
// a 7. The navy tile gives the icon presence on light and dark home screens and
// on the white App Store page, where the old cream tile blended in; the cell
// lines and the digit make it read as Sudoku rather than a plain 3x3 grid. The
// digit is drawn as a vector shape, so no output depends on an installed font.
// Palette follows docs/DESIGN_GUIDELINES.md (§20.1, §24).

import { copyFile, mkdir, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { Resvg } from "@resvg/resvg-js";

const __dirname = dirname(fileURLToPath(import.meta.url));
const IMAGES_DIR = resolve(__dirname, "../assets/images");
const ASSETS_DIR = resolve(__dirname, "../assets");
const STORE_DIR = resolve(__dirname, "../assets/store");
const WEBSITE_DIR = resolve(__dirname, "../website");

const CREAM = "#F7F3EA"; // board surface / app canvas
const INDIGO = "#2F3A5F"; // 3x3 box lines + digit (primary)
const CELL_LINE = "#DCD3C0"; // faint 9x9 cell lines
const GOLD = "#DDBB72"; // highlighted cell (cellSelected)
const NAVY_TOP = "#3A4773"; // tile gradient, a lift of the brand indigo...
const NAVY_BOTTOM = "#222B47"; // ...down to the dark theme's surfaces
const BLACK = "#000000"; // android monochrome silhouette
const MUTED = "#5C657A"; // secondary text on cream

const f = (n) => n.toFixed(2);

/** A 7 as a polygon in unit-cell coordinates (0..1), tuned to sit optically centred. */
const SEVEN = [
  [0.27, 0.2],
  [0.75, 0.2],
  [0.75, 0.31],
  [0.51, 0.81],
  [0.38, 0.81],
  [0.61, 0.32],
  [0.27, 0.32],
];

/**
 * The board mark: rounded board, faint 9x9 lines, bold 3x3 lines, gold cell
 * (top right) with a 7. `mono` draws a single-colour silhouette for Android's
 * themed icons. Returns SVG elements, not a document.
 */
function boardMark({ x0, y0, size, mono = false, id }) {
  const B = size;
  const r = B * 0.1;
  const c3 = B / 3;
  const c9 = B / 9;
  const ink = mono ? BLACK : INDIGO;
  const rect = `<rect x="${f(x0)}" y="${f(y0)}" width="${f(B)}" height="${f(B)}" rx="${f(r)}"`;
  const parts = [`<defs><clipPath id="${id}">${rect}/></clipPath></defs>`];
  if (!mono) {
    parts.push(`${rect} fill="${CREAM}"/>`);
  }
  parts.push(`<g clip-path="url(#${id})">`);
  if (!mono) {
    for (let i = 1; i < 9; i++) {
      if (i % 3 === 0) continue;
      const x = x0 + i * c9;
      const y = y0 + i * c9;
      const w = f(B * 0.008);
      parts.push(
        `<line x1="${f(x)}" y1="${f(y0)}" x2="${f(x)}" y2="${f(y0 + B)}" stroke="${CELL_LINE}" stroke-width="${w}"/>`,
        `<line x1="${f(x0)}" y1="${f(y)}" x2="${f(x0 + B)}" y2="${f(y)}" stroke="${CELL_LINE}" stroke-width="${w}"/>`,
      );
    }
  }
  // Gold cell, top right.
  const cx = x0 + 2 * c3;
  parts.push(
    `<rect x="${f(cx)}" y="${f(y0)}" width="${f(c3)}" height="${f(c3)}" fill="${mono ? BLACK : GOLD}"/>`,
  );
  for (let i = 1; i < 3; i++) {
    const x = x0 + i * c3;
    const y = y0 + i * c3;
    const w = f(B * (mono ? 0.045 : 0.032));
    parts.push(
      `<line x1="${f(x)}" y1="${f(y0)}" x2="${f(x)}" y2="${f(y0 + B)}" stroke="${ink}" stroke-width="${w}"/>`,
      `<line x1="${f(x0)}" y1="${f(y)}" x2="${f(x0 + B)}" y2="${f(y)}" stroke="${ink}" stroke-width="${w}"/>`,
    );
  }
  parts.push(`</g>`);
  if (mono) {
    parts.push(`${rect} fill="none" stroke="${BLACK}" stroke-width="${f(B * 0.045)}"/>`);
  } else {
    const pts = SEVEN.map(([u, v]) => `${f(cx + u * c3)},${f(y0 + v * c3)}`).join(" ");
    parts.push(`<polygon points="${pts}" fill="${INDIGO}"/>`);
  }
  return parts.join("");
}

/**
 * A full square canvas: optional navy tile, then the board centred at `ratio`
 * of the canvas, with a soft shadow under it on the tile.
 */
function buildSvg({ size, tile = true, ratio, mono = false, tileOnly = false }) {
  const parts = [];
  if (tile) {
    parts.push(
      `<defs><linearGradient id="tile" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${NAVY_TOP}"/><stop offset="1" stop-color="${NAVY_BOTTOM}"/></linearGradient>`,
      `<filter id="lift" x="-20%" y="-20%" width="140%" height="140%"><feDropShadow dx="0" dy="${f(size * 0.012)}" stdDeviation="${f(size * 0.02)}" flood-color="#0B1020" flood-opacity="0.45"/></filter></defs>`,
      `<rect width="${size}" height="${size}" fill="url(#tile)"/>`,
    );
  }
  if (!tileOnly) {
    const B = size * ratio;
    const x0 = (size - B) / 2;
    const mark = boardMark({ x0, y0: x0, size: B, mono, id: `b${size}` });
    parts.push(tile ? `<g filter="url(#lift)">${mark}</g>` : mark);
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">${parts.join("")}</svg>`;
}

/**
 * Social share card (1200×630). Content is centered so WhatsApp/iMessage
 * square crops still show the icon + title instead of empty padding.
 */
function buildOgSvg() {
  const w = 1200;
  const h = 630;
  const iconSize = 280;
  const iconX = (w - iconSize) / 2;
  const iconY = 86;
  const iconRadius = iconSize * 0.2237; // iOS-ish squircle approximation
  const inner = buildSvg({ size: iconSize, ratio: 0.7 })
    .replace(/^<svg[^>]*>/, "")
    .replace(/<\/svg>$/, "");
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">
  <rect width="${w}" height="${h}" fill="${CREAM}"/>
  <defs>
    <clipPath id="ogIcon"><rect x="${iconX}" y="${iconY}" width="${iconSize}" height="${iconSize}" rx="${f(iconRadius)}"/></clipPath>
    <filter id="ogShadow" x="-30%" y="-30%" width="160%" height="160%"><feDropShadow dx="0" dy="10" stdDeviation="16" flood-color="${INDIGO}" flood-opacity="0.28"/></filter>
  </defs>
  <g filter="url(#ogShadow)"><g clip-path="url(#ogIcon)"><g transform="translate(${iconX} ${iconY})">${inner}</g></g></g>
  <text x="600" y="460" text-anchor="middle" font-family="Helvetica Neue, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif" font-size="64" font-weight="700" fill="${INDIGO}">Offline Sudoku</text>
  <text x="600" y="520" text-anchor="middle" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif" font-size="32" font-weight="500" fill="${MUTED}">Classic puzzles. Works offline.</text>
</svg>`;
}

function renderPng(svg, width) {
  return new Resvg(svg, { fitTo: { mode: "width", value: width }, font: { loadSystemFonts: true } })
    .render()
    .asPng();
}

async function main() {
  await mkdir(IMAGES_DIR, { recursive: true });
  await mkdir(STORE_DIR, { recursive: true });
  await mkdir(WEBSITE_DIR, { recursive: true });

  // Master vector source: the full app icon.
  const masterSvg = buildSvg({ size: 1024, ratio: 0.7 });
  await writeFile(resolve(ASSETS_DIR, "logo.svg"), `${masterSvg}\n`, "utf8");

  const outputs = [
    // App icon: navy tile with the board mark (iOS applies its own corner mask).
    { file: `${IMAGES_DIR}/icon.png`, width: 1024, svg: masterSvg },
    // App Store Connect IAP image (1024x1024, optional) for "Remove Ads".
    { file: `${STORE_DIR}/remove-ads-iap.png`, width: 1024, svg: masterSvg },
    // Web favicon: same mark, board larger so it reads when tiny.
    { file: `${IMAGES_DIR}/favicon.png`, width: 196, svg: buildSvg({ size: 196, ratio: 0.78 }) },
    // Android adaptive layers: the navy tile behind, the board in front, kept
    // inside the 66/108 safe zone so launcher masks never clip it.
    {
      file: `${IMAGES_DIR}/android-icon-background.png`,
      width: 1024,
      svg: buildSvg({ size: 1024, tileOnly: true }),
    },
    {
      file: `${IMAGES_DIR}/android-icon-foreground.png`,
      width: 1024,
      svg: buildSvg({ size: 1024, tile: false, ratio: 0.5 }),
    },
    // Android monochrome (themed icons): single-colour silhouette on transparent.
    {
      file: `${IMAGES_DIR}/android-icon-monochrome.png`,
      width: 1024,
      svg: buildSvg({ size: 1024, tile: false, ratio: 0.5, mono: true }),
    },
    // Splash mark: the board alone on transparent (the splash background is indigo).
    {
      file: `${IMAGES_DIR}/splash-icon.png`,
      width: 512,
      svg: buildSvg({ size: 512, tile: false, ratio: 0.66 }),
    },
  ];

  await Promise.all(outputs.map(({ file, width, svg }) => writeFile(file, renderPng(svg, width))));

  const ogSvg = buildOgSvg();
  const ogPath = resolve(WEBSITE_DIR, "og.png");
  await writeFile(ogPath, renderPng(ogSvg, 1200));

  await copyFile(resolve(IMAGES_DIR, "favicon.png"), resolve(WEBSITE_DIR, "favicon.png"));

  for (const { file, width } of outputs) {
    console.log(`${file.replace(`${ASSETS_DIR}/`, "")}  (${width}px)`);
  }
  console.log(`website/og.png  (1200×630)`);
  console.log(`website/favicon.png  (196px)`);

  console.log("Done -> assets/logo.svg + assets/images/*.png + website/og.png");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
