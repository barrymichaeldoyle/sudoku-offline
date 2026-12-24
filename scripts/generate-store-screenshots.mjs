// Build App Store and Google Play marketing screenshots from raw device
// captures, per locale.
//
// Composites each real in-app capture (assets/store/screenshots/raw/<locale>/)
// into a framed marketing image at the exact resolutions Apple requires: iPhone
// 6.5" (1284x2778) and iPad 13" (2064x2752). Output goes to
// assets/store/screenshots/<locale>/<device>/, one folder per App Store Connect
// localization. Captions live in store-screenshot-captions.mjs.
//
// Google Play images go to store/play/<locale>/images/ in the folder layout
// fastlane supply expects, with the 512px icon and the feature graphic. Play
// rejects screenshots taller than 2:1, so its canvases are 9:16.
//
//   pnpm generate:screenshots               # App Store
//   pnpm generate:screenshots play          # Google Play
//   pnpm generate:screenshots [play] en-US  # one locale
//
import { access, cp, mkdir, readdir, readFile, rm, unlink, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { Resvg } from "@resvg/resvg-js";
import sharp from "sharp";

import { catMark } from "./cat-mark.mjs";
import { CAPTIONS, FONTS, SHARED_LOCALES, SHOT_NAMES } from "./store-screenshot-captions.mjs";

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(__dirname, "..");
const RAW_ROOT = resolve(ROOT, "assets/store/screenshots/raw");
const OUT = resolve(ROOT, "assets/store/screenshots");
const PLAY_OUT = resolve(ROOT, "store/play");
const FONT_DIR = resolve(ROOT, "assets/store/fonts");
const FONT_FILES = [
  resolve(ROOT, "node_modules/@expo-google-fonts/fredoka/700Bold/Fredoka_700Bold.ttf"),
  resolve(FONT_DIR, "PlusJakartaSans-Medium.ttf"),
];
const RESVG_FONT = { fontFiles: FONT_FILES, loadSystemFonts: true };

const THEMES = {
  butter: { background: "#FFE68E", ink: "#103624", soft: "#284B3C" },
  forest: { background: "#103624", ink: "#FFF8E9", soft: "#FFE68E" },
  mint: { background: "#C4E5CE", ink: "#103624", soft: "#284B3C" },
};
const GOLD = "#FFD45E";
const SHOT_THEME = {
  "1-game": "butter",
  "4-home": "forest",
  "2-dark": "mint",
  "3-stats": "butter",
  "5-hints": "forest",
  "6-history": "mint",
};

// Device body (drawn as a stylised metal frame around the screenshot).
const BODY_TOP = "#3B3F48";
const BODY_BOTTOM = "#191B20";
const RIM = "#5A5E66";
const SCREEN_EDGE = "#000000";
const BUTTON = "#202329";

// Captions never run closer than this to the canvas edges.
const CAPTION_MAX_WIDTH = 0.88;
// A headline that would shrink below this share of its base size wraps onto two
// lines instead: a big two-line headline reads better in search results than a
// small one-liner.
const WRAP_BELOW = 0.9;

/**
 * Per-device canvas (the required App Store size), the raw capture size, and the
 * caption and device geometry. `caption.area` is the band above the device the
 * caption block is centred in.
 */
const DEVICES = {
  iphone: {
    canvas: { w: 1284, h: 2778 },
    src: { w: 1206, h: 2622 },
    caption: { size: 132, lineGap: 128, area: 560 },
    subtitle: { size: 50, gap: 40 },
    frame: { screenW: 940, bezel: 20, top: 560, bodyRadius: 146 },
    lift: { scale: 1.16, radius: 40, maxW: 0.94 },
    callout: { radius: 230, zoom: 2.1 },
  },
  ipad: {
    canvas: { w: 2064, h: 2752 },
    src: { w: 2064, h: 2752 },
    caption: { size: 154, lineGap: 150, area: 560 },
    subtitle: { size: 60, gap: 46 },
    frame: { screenW: 1500, bezel: 26, top: 560, bodyRadius: 84 },
    lift: { scale: 1.14, radius: 44, maxW: 0.92 },
    callout: { radius: 300, zoom: 1.8 },
  },
  phone: {
    canvas: { w: 1440, h: 2560 },
    src: { w: 1080, h: 2160 },
    caption: { size: 140, lineGap: 134, area: 510 },
    subtitle: { size: 54, gap: 40 },
    frame: { screenW: 940, bezel: 20, top: 510, bodyRadius: 96 },
    lift: { scale: 1.2, radius: 40, maxW: 0.92 },
    callout: { radius: 230, zoom: 2.1 },
  },
  tablet: {
    canvas: { w: 1620, h: 2880 },
    src: { w: 1600, h: 2560 },
    caption: { size: 150, lineGap: 144, area: 540 },
    subtitle: { size: 58, gap: 44 },
    frame: { screenW: 1330, bezel: 26, top: 540, bodyRadius: 70 },
    lift: { scale: 1.1, radius: 40, maxW: 0.94 },
    callout: { radius: 250, zoom: 1.8 },
  },
};

/** The devices of each store. */
const STORE_DEVICES = { apple: ["iphone", "ipad"], play: ["phone", "tablet"] };

/** Google Play listing languages, by the capture locale they are made from. */
const PLAY_LOCALES = {
  "en-US": ["en-US"],
  "de-DE": ["de-DE"],
  "fr-FR": ["fr-FR"],
  "es-ES": ["es-ES", "es-419"],
  ja: ["ja-JP"],
};
/** Play shows screenshots in file name order, so names carry the store order. */
const PLAY_ORDER = ["1-game", "4-home", "2-dark", "3-stats", "5-hints", "6-history"];

/**
 * The region of each raw capture lifted out of the device, in raw pixels. The
 * layout rarely changes with language, so one rectangle serves every locale
 * unless `byLocale` overrides it; re-measure these after a layout change (pnpm capture:screenshots shows the
 * result for every locale). `scale` overrides the device's lift scale (iPad
 * panels need more to read at store size); `anchor: "bottom"` grows the panel
 * upward only.
 */
const LIFTS = {
  iphone: {
    "1-game": { x: 34, y: 894, w: 1136, h: 1136, anchor: "bottom" }, // the board
    // Streaks + Daily Puzzle row. Labels above it wrap in German, French and
    // Spanish, so the section sits higher in the other two languages.
    "3-stats": {
      x: 20,
      y: 1880,
      w: 1166,
      h: 580,
      byLocale: { "en-US": { y: 1840, h: 570 }, ja: { y: 1840, h: 570 } },
    },
    "6-history": { x: 40, y: 370, w: 1126, h: 770 }, // Recent Games, first three
  },
  ipad: {
    "1-game": { x: 136, y: 532, w: 1790, h: 1790, scale: 1.07, anchor: "bottom" },
  },
  phone: {
    "1-game": { x: 34, y: 712, w: 1012, h: 1008, anchor: "bottom" }, // the board
    "3-stats": { x: 28, y: 1600, w: 1024, h: 455 }, // streaks and Daily Puzzle
    "6-history": { x: 30, y: 272, w: 1020, h: 700 }, // Recent Games, first three
  },
  tablet: {
    "1-game": { x: 76, y: 646, w: 1448, h: 1444, scale: 1.07, anchor: "bottom" },
  },
};

/** The shots for one locale, with their caption and subtitle text. */
function shotsFor(locale) {
  return SHOT_NAMES.map((name) => {
    const [caption, subtitle] = CAPTIONS[locale][name];
    return { name, caption, subtitle };
  });
}

function escapeXml(s) {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

/** Rendered width of a line of text, measured by resvg itself. */
function textWidth(text, font, size, weight) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="8000" height="${size * 2}"><text x="10" y="${size * 1.5}" font-family="${font}" font-size="${size}" font-weight="${weight}">${escapeXml(text)}</text></svg>`;
  const box = new Resvg(svg, { font: RESVG_FONT }).getBBox();
  return box ? box.width : 0;
}

/** The largest size, up to `base`, at which the text fits the frame. */
function fittedSize(text, font, base, weight, canvasWidth) {
  const maxWidth = canvasWidth * CAPTION_MAX_WIDTH;
  const width = textWidth(text, font, base, weight);
  return width > maxWidth ? Math.floor((base * maxWidth) / width) : base;
}

/**
 * Headline lines and size. One line when it fits near full size; otherwise the
 * most balanced two-line split at a space (scripts without spaces, such as
 * Japanese, stay on one line and shrink).
 */
function headlineLayout(text, font, base, canvasWidth) {
  const single = fittedSize(text, font, base, 800, canvasWidth);
  const words = text.split(" ");
  if (single >= base * WRAP_BELOW || words.length < 2) {
    return { lines: [text], size: single };
  }
  let best = null;
  for (let i = 1; i < words.length; i++) {
    const lines = [words.slice(0, i).join(" "), words.slice(i).join(" ")];
    const widest = Math.max(...lines.map((l) => textWidth(l, font, base, 800)));
    if (!best || widest < best.widest) {
      best = { lines, widest };
    }
  }
  const size = Math.min(...best.lines.map((l) => fittedSize(l, font, base, 800, canvasWidth)));
  return { lines: best.lines, size };
}

/**
 * Bounding box of the selected (gold) cell in a raw capture, or null. The hint
 * shot selects the revealed cell, so this is where the callout points.
 */
async function findSelectedCell(rawPath) {
  const { data, info } = await sharp(rawPath)
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -1;
  let maxY = -1;
  // Skip the status bar, whose battery glyph can come close to the gold.
  for (let y = Math.round(info.height * 0.08); y < info.height; y += 2) {
    for (let x = 0; x < info.width; x += 2) {
      const i = (y * info.width + x) * 3;
      const [r, g, b] = [data[i], data[i + 1], data[i + 2]];
      if (Math.abs(r - 255) < 12 && Math.abs(g - 212) < 14 && Math.abs(b - 94) < 20) {
        minX = Math.min(minX, x);
        maxX = Math.max(maxX, x);
        minY = Math.min(minY, y);
        maxY = Math.max(maxY, y);
      }
    }
  }
  return maxX < 0 ? null : { x: minX, y: minY, w: maxX - minX, h: maxY - minY };
}

/** Device frame + screenshot at (bodyX, bodyY) with the given screen width. */
function deviceSvg(device, d, dataUri, { bodyX, bodyY, screenW, id, shadow }) {
  const fr = d.frame;
  const k = screenW / fr.screenW; // scale bezel/radius with the device
  const bezel = fr.bezel * k;
  const scale = screenW / d.src.w;
  const screenH = d.src.h * scale;
  const bodyW = screenW + bezel * 2;
  const bodyH = screenH + bezel * 2;
  const sx = bodyX + bezel;
  const sy = bodyY + bezel;
  const bodyR = fr.bodyRadius * k;
  const screenR = bodyR - bezel;

  const btn = (x, y, bw, bh) =>
    `<rect x="${x}" y="${y}" width="${bw}" height="${bh}" rx="${Math.min(bw, bh) / 2}" fill="${BUTTON}"/>`;
  let buttons = "";
  if (device === "iphone") {
    const t = 9 * k;
    const tuck = 4 * k;
    buttons += btn(bodyX - t + tuck, bodyY + bodyH * 0.17, t, bodyH * 0.035);
    buttons += btn(bodyX - t + tuck, bodyY + bodyH * 0.25, t, bodyH * 0.07);
    buttons += btn(bodyX - t + tuck, bodyY + bodyH * 0.34, t, bodyH * 0.07);
    buttons += btn(bodyX + bodyW - tuck, bodyY + bodyH * 0.27, t, bodyH * 0.11);
  } else if (device === "phone") {
    const t = 9 * k;
    const tuck = 4 * k;
    buttons += btn(bodyX + bodyW - tuck, bodyY + bodyH * 0.2, t, bodyH * 0.06);
    buttons += btn(bodyX + bodyW - tuck, bodyY + bodyH * 0.3, t, bodyH * 0.12);
  } else {
    const t = 8 * k;
    const tuck = 3 * k;
    buttons += btn(bodyX + bodyW * 0.72, bodyY - t + tuck, bodyW * 0.09, t);
    buttons += btn(bodyX + bodyW * 0.83, bodyY - t + tuck, bodyW * 0.06, t);
  }
  return {
    svg: `
    <defs><clipPath id="screen-${id}"><rect x="${sx}" y="${sy}" width="${screenW}" height="${screenH}" rx="${screenR}"/></clipPath></defs>
    <g filter="url(#${shadow})">
      ${buttons}
      <rect x="${bodyX}" y="${bodyY}" width="${bodyW}" height="${bodyH}" rx="${bodyR}" fill="url(#body)" stroke="${RIM}" stroke-width="2"/>
    </g>
    <image x="${sx}" y="${sy}" width="${screenW}" height="${screenH}" href="${dataUri}" clip-path="url(#screen-${id})"/>
    <rect x="${sx}" y="${sy}" width="${screenW}" height="${screenH}" rx="${screenR}" fill="none" stroke="${SCREEN_EDGE}" stroke-opacity="0.35" stroke-width="2"/>`,
    sx,
    sy,
    scale,
    bodyW,
    bodyH,
  };
}

/**
 * A region of the raw capture, lifted off the screen: drawn larger, in place,
 * on its own rounded panel with a deep shadow. Kept inside the canvas.
 */
function liftSvg(d, dataUri, region, screen, w) {
  const L = d.lift;
  const s = screen.scale * (region.scale ?? L.scale);
  let pw = region.w * s;
  let k = s;
  if (pw > w * L.maxW) {
    k = (w * L.maxW) / region.w;
    pw = region.w * k;
  }
  const ph = region.h * k;
  // Centre of the region on the device screen; the panel grows around it.
  const cx = screen.sx + (region.x + region.w / 2) * screen.scale;
  const cy = screen.sy + (region.y + region.h / 2) * screen.scale;
  const px = Math.min(
    Math.max(cx - pw / 2, (w * (1 - L.maxW)) / 2),
    w - pw - (w * (1 - L.maxW)) / 2,
  );
  // A bottom-anchored lift grows upward only, so it never covers the
  // controls that sit right under it (the board over its action row).
  const py = region.anchor === "bottom" ? cy + (region.h * screen.scale) / 2 - ph : cy - ph / 2;
  const imgX = px - region.x * k;
  const imgY = py - region.y * k;
  return `
    <defs><clipPath id="lift"><rect x="${px}" y="${py}" width="${pw}" height="${ph}" rx="${L.radius}"/></clipPath></defs>
    <rect x="${px}" y="${py}" width="${pw}" height="${ph}" rx="${L.radius}" fill="#FFFFFF" filter="url(#liftShadow)"/>
    <image x="${imgX}" y="${imgY}" width="${d.src.w * k}" height="${d.src.h * k}" href="${dataUri}" clip-path="url(#lift)"/>
    <rect x="${px}" y="${py}" width="${pw}" height="${ph}" rx="${L.radius}" fill="none" stroke="#000000" stroke-opacity="0.08" stroke-width="2"/>`;
}

/** Ring on the revealed cell plus a magnified view of it. */
function calloutSvg(d, dataUri, hintCell, screen, w) {
  const cellX = screen.sx + (hintCell.x + hintCell.w / 2) * screen.scale;
  const cellY = screen.sy + (hintCell.y + hintCell.h / 2) * screen.scale;
  const cellW = hintCell.w * screen.scale;
  const R = d.callout.radius;
  const zoom = d.callout.zoom;
  const bx = Math.min(cellX + R * 1.35, w - R - 40);
  // Kept inside the device's top edge so it never runs into the caption.
  const by = Math.max(cellY - R * 1.3, d.frame.top + R * 1.05);
  const imgScale = screen.scale * zoom;
  const imgX = bx - (hintCell.x + hintCell.w / 2) * imgScale;
  const imgY = by - (hintCell.y + hintCell.h / 2) * imgScale;
  const ang = Math.atan2(by - cellY, bx - cellX);
  const ringR = cellW * 0.78;
  const ring = Math.max(8, Math.round(R * 0.045));
  return `
    <defs><clipPath id="lens"><circle cx="${bx}" cy="${by}" r="${R}"/></clipPath></defs>
    <line x1="${cellX + Math.cos(ang) * ringR}" y1="${cellY + Math.sin(ang) * ringR}" x2="${bx - Math.cos(ang) * R}" y2="${by - Math.sin(ang) * R}" stroke="${GOLD}" stroke-width="${ring * 0.7}" stroke-linecap="round"/>
    <circle cx="${cellX}" cy="${cellY}" r="${ringR}" fill="none" stroke="${GOLD}" stroke-width="${ring * 0.8}"/>
    <circle cx="${bx}" cy="${by}" r="${R}" fill="#FFFFFF" filter="url(#liftShadow)"/>
    <image x="${imgX}" y="${imgY}" width="${d.src.w * imgScale}" height="${d.src.h * imgScale}" href="${dataUri}" clip-path="url(#lens)"/>
    <circle cx="${bx}" cy="${by}" r="${R}" fill="none" stroke="${GOLD}" stroke-width="${ring}"/>`;
}

function buildSvg(device, shot, raws, font, extras) {
  const d = DEVICES[device];
  const theme = THEMES[SHOT_THEME[shot.name]];
  const { w, h } = d.canvas;
  const cx = w / 2;
  const fr = d.frame;

  // Caption block, vertically centred in the band above the device.
  const head = headlineLayout(shot.caption, font, d.caption.size, w);
  const subFont = font === FONTS.default ? "Plus Jakarta Sans" : font;
  const subtitleSize = shot.subtitle
    ? fittedSize(shot.subtitle, subFont, d.subtitle.size, 500, w)
    : 0;
  const lineGap = Math.round(d.caption.lineGap * (head.size / d.caption.size));
  const capHeight = head.size * 0.72;
  const blockH =
    capHeight +
    (head.lines.length - 1) * lineGap +
    (shot.subtitle ? d.subtitle.gap + subtitleSize * 0.72 : 0);
  const firstBaseline = Math.round((d.caption.area - blockH) / 2 + capHeight);
  const caption = head.lines
    .map(
      (line, i) =>
        `<text x="${cx}" y="${firstBaseline + i * lineGap}" font-family="${font}" font-size="${head.size}" font-weight="800" fill="${theme.ink}" text-anchor="middle" letter-spacing="${(-head.size * 0.02).toFixed(1)}">${escapeXml(line)}</text>`,
    )
    .join("");
  const lastBaseline = firstBaseline + (head.lines.length - 1) * lineGap;
  const subtitle = shot.subtitle
    ? `<text x="${cx}" y="${lastBaseline + d.subtitle.gap + subtitleSize * 0.72 + head.size * 0.18}" font-family="${subFont}" font-size="${subtitleSize}" font-weight="500" fill="${theme.soft}" text-anchor="middle">${escapeXml(shot.subtitle)}</text>`
    : "";

  let devices = "";
  let overlay = "";
  if (shot.name === "2-dark") {
    // One device, its screen cut on a diagonal: the light capture on the left,
    // the dark one on the right, a gold seam between. Both captures show the
    // same game, so the board lines up across the cut.
    const bodyW = fr.screenW + fr.bezel * 2;
    const screen = deviceSvg(device, d, raws.main, {
      bodyX: (w - bodyW) / 2,
      bodyY: fr.top,
      screenW: fr.screenW,
      id: "main",
      shadow: "shadow",
    });
    const sw = fr.screenW;
    const shh = d.src.h * screen.scale;
    const topX = screen.sx + sw * 0.64;
    const botX = screen.sx + sw * 0.36;
    const light = `${screen.sx - 4},${screen.sy - 4} ${topX},${screen.sy - 4} ${botX},${screen.sy + shh + 4} ${screen.sx - 4},${screen.sy + shh + 4}`;
    devices = screen.svg;
    overlay = `
    <defs><clipPath id="half"><polygon points="${light}"/></clipPath></defs>
    <g clip-path="url(#screen-main)">
      <image x="${screen.sx}" y="${screen.sy}" width="${sw}" height="${shh}" href="${raws.light}" clip-path="url(#half)"/>
      <line x1="${topX}" y1="${screen.sy}" x2="${botX}" y2="${screen.sy + shh}" stroke="${GOLD}" stroke-width="${Math.round(sw * 0.008)}"/>
    </g>`;
  } else {
    const bodyW = fr.screenW + fr.bezel * 2;
    const screen = deviceSvg(device, d, raws.main, {
      bodyX: (w - bodyW) / 2,
      bodyY: fr.top,
      screenW: fr.screenW,
      id: "main",
      shadow: "shadow",
    });
    devices = screen.svg;
    if (extras.lift) {
      overlay = liftSvg(d, raws.main, extras.lift, screen, w);
    } else if (extras.hintCell) {
      overlay = calloutSvg(d, raws.main, extras.hintCell, screen, w);
    }
  }

  const sh = Math.round(fr.screenW * 0.035);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">
    <defs>
      <linearGradient id="body" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="${BODY_TOP}"/>
        <stop offset="100%" stop-color="${BODY_BOTTOM}"/>
      </linearGradient>
      <filter id="shadow" x="-40%" y="-40%" width="180%" height="180%">
        <feDropShadow dx="0" dy="${sh * 0.6}" stdDeviation="${sh}" flood-color="#10291B" flood-opacity="0.24"/>
      </filter>
      <filter id="liftShadow" x="-30%" y="-30%" width="160%" height="160%">
        <feDropShadow dx="0" dy="${sh * 0.7}" stdDeviation="${sh * 1.1}" flood-color="#0B1020" flood-opacity="0.42"/>
      </filter>
    </defs>
    <rect width="${w}" height="${h}" fill="${theme.background}"/>
    ${caption}
    ${subtitle}
    ${devices}
    ${overlay}
    ${shot.name === "1-game" ? `<g transform="translate(${w - 58} 902) rotate(-83) scale(3.25) translate(-50 -50)">${catMark()}</g>` : ""}
  </svg>`;
}

function checkCaptions() {
  for (const [locale, shots] of Object.entries(CAPTIONS)) {
    for (const name of SHOT_NAMES) {
      const pair = shots[name];
      if (!Array.isArray(pair) || pair.length !== 2) {
        throw new Error(`${locale}: missing caption for ${name}`);
      }
      if (pair.some((text) => /—|\s–\s/.test(text))) {
        throw new Error(`${locale} ${name}: captions must not use em dashes`);
      }
    }
  }
}

async function dataUri(path) {
  return `data:image/png;base64,${(await readFile(path)).toString("base64")}`;
}

/** Render one framed shot to an opaque PNG. */
async function renderShot(locale, device, shot) {
  const font = FONTS[locale] ?? FONTS.default;
  const raw = (name) => resolve(RAW_ROOT, locale, `${device}-${name}.png`);
  const raws = { main: await dataUri(raw(shot.name)) };
  const lift = LIFTS[device][shot.name];
  const extras = {
    lift: lift ? { ...lift, ...lift.byLocale?.[locale] } : null,
    hintCell: null,
  };
  if (shot.name === "2-dark") {
    raws.light = await dataUri(raw("1-game"));
  }
  if (shot.name === "5-hints") {
    extras.hintCell = await findSelectedCell(raw(shot.name));
    if (!extras.hintCell) {
      throw new Error(`${locale} ${device}: no selected cell found in ${shot.name}`);
    }
  }
  const svg = buildSvg(device, shot, raws, font, extras);
  const rendered = new Resvg(svg, {
    font: RESVG_FONT,
    fitTo: { mode: "width", value: DEVICES[device].canvas.w },
  })
    .render()
    .asPng();
  // App Store Connect rejects screenshots with alpha channels, even when
  // every pixel is visually opaque. Resvg emits RGBA PNGs, so flatten and
  // encode each final asset as RGB.
  return sharp(rendered)
    .flatten({ background: THEMES.butter.background })
    .removeAlpha()
    .png()
    .toBuffer();
}

/** Google Play: screenshots, icon and feature graphic for every listing language. */
async function generatePlay(only) {
  const icon = await sharp(resolve(ROOT, "assets/images/icon.png")).resize(512).png().toBuffer();
  // The header artwork, cropped to Play's 1024x500.
  const feature = await sharp(resolve(ROOT, "assets/store/creative/header.png"))
    .resize(1024, 500, { fit: "cover" })
    .removeAlpha()
    .png()
    .toBuffer();
  for (const locale of only ? [only] : Object.keys(PLAY_LOCALES)) {
    const files = [
      ["icon.png", icon],
      ["featureGraphic.png", feature],
    ];
    for (const device of STORE_DEVICES.play) {
      for (const shot of shotsFor(locale)) {
        const file = `${PLAY_ORDER.indexOf(shot.name) + 1}-${shot.name.slice(2)}.png`;
        const png = await renderShot(locale, device, shot);
        const folder = device === "phone" ? "phoneScreenshots" : "tenInchScreenshots";
        files.push([`${folder}/${file}`, png]);
      }
    }
    for (const listing of PLAY_LOCALES[locale]) {
      const images = resolve(PLAY_OUT, listing, "images");
      await rm(images, { recursive: true, force: true });
      for (const [file, png] of files) {
        await mkdir(dirname(resolve(images, file)), { recursive: true });
        await writeFile(resolve(images, file), png);
      }
      console.log(`play/${listing}: ${files.length} images`);
    }
  }
}

async function main() {
  checkCaptions();
  const locales = Object.keys(CAPTIONS);
  const args = process.argv.slice(2);
  const store = args[0] === "play" ? args.shift() : "apple";
  // Naming a locale renders just that one, for quick iteration.
  const only = args[0];

  // Validate the complete capture set before replacing any generated output.
  // A partial simulator run should never leave the upload folders half-updated.
  await Promise.all(
    (only ? [only] : locales).flatMap((locale) =>
      STORE_DEVICES[store].flatMap((device) =>
        SHOT_NAMES.map((name) => access(resolve(RAW_ROOT, locale, `${device}-${name}.png`))),
      ),
    ),
  );

  if (store === "play") {
    await generatePlay(only);
    return;
  }

  let count = 0;
  for (const locale of only ? [only] : locales) {
    for (const device of STORE_DEVICES.apple) {
      const deviceOut = resolve(OUT, locale, device);
      await mkdir(deviceOut, { recursive: true });
      const expected = new Set(SHOT_NAMES.map((name) => `${name}.png`));
      for (const entry of await readdir(deviceOut, { withFileTypes: true })) {
        if (entry.isFile() && /^\d+-.*\.png$/.test(entry.name) && !expected.has(entry.name)) {
          await unlink(resolve(deviceOut, entry.name));
        }
      }
      for (const shot of shotsFor(locale)) {
        const png = await renderShot(locale, device, shot);
        await writeFile(resolve(deviceOut, `${shot.name}.png`), png);
        count++;
      }
    }
    console.log(`${locale}: ${STORE_DEVICES.apple.length * SHOT_NAMES.length} screenshots`);
  }

  // Localizations that share another's screenshots get a copy, so every
  // App Store Connect locale has its own folder to upload from.
  if (!only) {
    for (const [locale, source] of Object.entries(SHARED_LOCALES)) {
      await rm(resolve(OUT, locale), { recursive: true, force: true });
      await cp(resolve(OUT, source), resolve(OUT, locale), { recursive: true });
      console.log(`${locale}: copied from ${source}`);
    }
  }
  console.log(`Done -> ${count} screenshots in assets/store/screenshots/<locale>/{iphone,ipad}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
