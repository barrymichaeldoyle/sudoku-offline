// Build-time app icon generator.
//
// Renders the Sudoku brand mark to the PNG asset set Expo expects, plus a master
// assets/logo.svg source. Run with: pnpm generate:icons
//
import { copyFile, mkdir, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { Resvg } from "@resvg/resvg-js";
import sharp from "sharp";

import { catMark } from "./cat-mark.mjs";

const __dirname = dirname(fileURLToPath(import.meta.url));
const IMAGES_DIR = resolve(__dirname, "../assets/images");
const ASSETS_DIR = resolve(__dirname, "../assets");
const STORE_DIR = resolve(__dirname, "../assets/store");
const WEBSITE_DIR = resolve(__dirname, "../website");

const CREAM = "#FFF8E9";
const FOREST = "#103624";
const MUTED = "#44594F";
const PAPER = "#FFE68E";
const f = (value) => value.toFixed(2);

function buildSvg({ size, tile = true, ratio = 1, mono = false, tileOnly = false }) {
  const inset = (size * (1 - ratio)) / 2;
  const background = tile ? `<rect width="${size}" height="${size}" fill="${PAPER}"/>` : "";
  const mark = tileOnly
    ? ""
    : `<g transform="translate(${inset} ${inset}) scale(${(size * ratio) / 100})">${catMark(mono)}</g>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">${background}${mark}</svg>`;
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
  const inner = buildSvg({ size: iconSize })
    .replace(/^<svg[^>]*>/, "")
    .replace(/<\/svg>$/, "");
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">
  <rect width="${w}" height="${h}" fill="${CREAM}"/>
  <defs>
    <clipPath id="ogIcon"><rect x="${iconX}" y="${iconY}" width="${iconSize}" height="${iconSize}" rx="${f(iconRadius)}"/></clipPath>
    <filter id="ogShadow" x="-30%" y="-30%" width="160%" height="160%"><feDropShadow dx="0" dy="10" stdDeviation="16" flood-color="${FOREST}" flood-opacity="0.28"/></filter>
  </defs>
  <g filter="url(#ogShadow)"><g clip-path="url(#ogIcon)"><g transform="translate(${iconX} ${iconY})">${inner}</g></g></g>
  <text x="600" y="460" text-anchor="middle" font-family="Helvetica Neue, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif" font-size="64" font-weight="700" fill="${FOREST}">Offline Sudoku</text>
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
  const masterSvg = buildSvg({ size: 1024 });
  await writeFile(resolve(ASSETS_DIR, "logo.svg"), `${masterSvg}\n`, "utf8");

  const outputs = [
    { file: `${IMAGES_DIR}/icon.png`, width: 1024, svg: masterSvg },
    // App Store Connect IAP image (1024x1024, optional) for "Remove Ads".
    { file: `${STORE_DIR}/remove-ads-iap.png`, width: 1024, svg: masterSvg },
    { file: `${IMAGES_DIR}/favicon.png`, width: 196, svg: buildSvg({ size: 196 }) },
    {
      file: `${IMAGES_DIR}/android-icon-background.png`,
      width: 1024,
      svg: buildSvg({ size: 1024, tileOnly: true }),
    },
    {
      file: `${IMAGES_DIR}/android-icon-foreground.png`,
      width: 1024,
      svg: buildSvg({ size: 1024, tile: false, ratio: 0.61 }),
    },
    // Android monochrome (themed icons): single-colour silhouette on transparent.
    {
      file: `${IMAGES_DIR}/android-icon-monochrome.png`,
      width: 1024,
      svg: buildSvg({ size: 1024, tile: false, ratio: 0.61, mono: true }),
    },
    {
      file: `${IMAGES_DIR}/splash-icon.png`,
      width: 512,
      svg: buildSvg({ size: 512, tile: false, ratio: 0.95 }),
    },
  ];

  await Promise.all(
    outputs.map(async ({ file, width, svg }) => {
      const png = renderPng(svg, width);
      if (svg === masterSvg) {
        await sharp(png).removeAlpha().png().toFile(file);
      } else {
        await writeFile(file, png);
      }
    }),
  );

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
