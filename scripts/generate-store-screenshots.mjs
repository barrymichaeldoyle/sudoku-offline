// Build App Store marketing screenshots from raw device captures, per locale.
//
// Composites each real in-app capture (assets/store/screenshots/raw/<locale>/)
// onto a warm cream frame with a large caption, at the exact resolutions Apple
// requires: iPhone 6.5" (1284x2778) and iPad 13" (2064x2752). Output goes to
// assets/store/screenshots/<locale>/<device>/, one folder per App Store
// Connect localization. Captions live in store-screenshot-captions.mjs.
//
// Re-capture the raw sources from the simulators, then run: pnpm generate:screenshots
// Style follows docs/DESIGN_GUIDELINES.md §20.2.

import { access, cp, mkdir, readdir, readFile, rm, unlink, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { Resvg } from "@resvg/resvg-js";
import sharp from "sharp";

import { CAPTIONS, FONTS, SHARED_LOCALES, SHOT_NAMES } from "./store-screenshot-captions.mjs";

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(__dirname, "..");
const RAW_ROOT = resolve(ROOT, "assets/store/screenshots/raw");
const OUT = resolve(ROOT, "assets/store/screenshots");

const BG_TOP = "#FBF9F3"; // subtle warm gradient (top → bottom)
const BG_BOTTOM = "#EFE7D6";
const INK = "#1F2937";
const SOFT = "#667085";
const ACCENT = "#DDBB72"; // gold brand accent rule under the caption
const SHADOW = "#2F3A5F"; // tinted (indigo) soft shadow under the device

// Device body (drawn as a stylised metal frame around the screenshot).
const BODY_TOP = "#3B3F48"; // body gradient top (lighter, like a top edge highlight)
const BODY_BOTTOM = "#191B20"; // body gradient bottom
const RIM = "#53575F"; // thin outer edge highlight
const SCREEN_EDGE = "#000000"; // subtle dark line where the screen meets the bezel
const BUTTON = "#202329"; // side buttons

// Captions never run closer than this to the canvas edges.
const CAPTION_MAX_WIDTH = 0.88;

// Per-device canvas (the required App Store size), the raw capture size, and the
// caption/device frame geometry.
const DEVICES = {
  iphone: {
    canvas: { w: 1284, h: 2778 },
    src: { w: 1206, h: 2622 },
    caption: { size: 90, top: 200 },
    subtitle: { size: 45, gap: 72 },
    // screenW drives everything; the body adds `bezel` on every side.
    frame: { screenW: 940, bezel: 20, top: 470, bodyRadius: 146 },
  },
  ipad: {
    canvas: { w: 2064, h: 2752 },
    src: { w: 2064, h: 2752 },
    caption: { size: 112, top: 244 },
    subtitle: { size: 54, gap: 88 },
    frame: { screenW: 1480, bezel: 26, top: 474, bodyRadius: 80 },
  },
};

/** The shots for one locale, with their caption and subtitle text. */
function shotsFor(locale) {
  return SHOT_NAMES.map((name) => {
    const [caption, subtitle] = CAPTIONS[locale][name];
    return { name, caption, subtitle };
  });
}

/** Rendered width of a line of text, measured by resvg itself. */
function textWidth(text, font, size, weight) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="6000" height="${size * 2}"><text x="10" y="${size * 1.5}" font-family="${font}" font-size="${size}" font-weight="${weight}">${escapeXml(text)}</text></svg>`;
  const box = new Resvg(svg, { font: { loadSystemFonts: true } }).getBBox();
  return box ? box.width : 0;
}

/**
 * The largest size, up to `base`, at which the text fits the frame. German and
 * French captions run longer than English, and a caption that touches the edge
 * reads as a mistake.
 */
function fittedSize(text, font, base, weight, canvasWidth) {
  const maxWidth = canvasWidth * CAPTION_MAX_WIDTH;
  const width = textWidth(text, font, base, weight);
  return width > maxWidth ? Math.floor((base * maxWidth) / width) : base;
}

function escapeXml(s) {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

function buildSvg(device, shot, dataUri, font) {
  const d = DEVICES[device];
  const { w, h } = d.canvas;
  const cx = w / 2;
  const fr = d.frame;

  // Screen (the screenshot) and the body that wraps it with a uniform bezel.
  const screenW = fr.screenW;
  const screenH = Math.round(screenW * (d.src.h / d.src.w));
  const bodyW = screenW + fr.bezel * 2;
  const bodyH = screenH + fr.bezel * 2;
  const bodyX = Math.round((w - bodyW) / 2);
  const bodyY = fr.top;
  const sx = bodyX + fr.bezel;
  const sy = bodyY + fr.bezel;
  const bodyR = fr.bodyRadius;
  const screenR = bodyR - fr.bezel; // concentric inner corners

  const captionSize = fittedSize(shot.caption, font, d.caption.size, 700, w);
  const caption = `<text x="${cx}" y="${d.caption.top}" font-family="${font}" font-size="${captionSize}" font-weight="700" fill="${INK}" text-anchor="middle">${escapeXml(shot.caption)}</text>`;
  const subtitleSize = shot.subtitle
    ? fittedSize(shot.subtitle, font, d.subtitle.size, 500, w)
    : d.subtitle.size;
  const subtitle = shot.subtitle
    ? `<text x="${cx}" y="${d.caption.top + d.subtitle.gap}" font-family="${font}" font-size="${subtitleSize}" font-weight="500" fill="${SOFT}" text-anchor="middle">${escapeXml(shot.subtitle)}</text>`
    : "";
  // Short gold rule under the caption block — a small calm brand accent.
  const accentY = d.caption.top + d.subtitle.gap + Math.round(d.subtitle.size * 0.9);
  const accentW = Math.round(w * 0.07);
  const accent = `<rect x="${cx - accentW / 2}" y="${accentY}" width="${accentW}" height="6" rx="3" fill="${ACCENT}"/>`;

  // Side buttons — drawn before the body so the body overlaps their inner edge
  // and they read as protruding from under it.
  const btn = (x, y, bw, bh) =>
    `<rect x="${x}" y="${y}" width="${bw}" height="${bh}" rx="${Math.min(bw, bh) / 2}" fill="${BUTTON}"/>`;
  let buttons = "";
  if (device === "iphone") {
    const t = 9; // protrusion thickness
    const tuck = 4; // how far it tucks under the body
    // Left: mute switch + two volume buttons.
    buttons += btn(
      bodyX - t + tuck,
      bodyY + Math.round(bodyH * 0.17),
      t,
      Math.round(bodyH * 0.035),
    );
    buttons += btn(bodyX - t + tuck, bodyY + Math.round(bodyH * 0.25), t, Math.round(bodyH * 0.07));
    buttons += btn(bodyX - t + tuck, bodyY + Math.round(bodyH * 0.34), t, Math.round(bodyH * 0.07));
    // Right: power button.
    buttons += btn(
      bodyX + bodyW - tuck,
      bodyY + Math.round(bodyH * 0.27),
      t,
      Math.round(bodyH * 0.11),
    );
  } else {
    const t = 8;
    const tuck = 3;
    // Top edge: power + volume (iPad Pro/Air placement).
    buttons += btn(bodyX + Math.round(bodyW * 0.72), bodyY - t + tuck, Math.round(bodyW * 0.09), t);
    buttons += btn(bodyX + Math.round(bodyW * 0.83), bodyY - t + tuck, Math.round(bodyW * 0.06), t);
  }

  const shadowDy = Math.round(bodyW * 0.02);
  const shadowBlur = Math.round(bodyW * 0.035);

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">
    <defs>
      <linearGradient id="bg" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="${BG_TOP}"/>
        <stop offset="100%" stop-color="${BG_BOTTOM}"/>
      </linearGradient>
      <linearGradient id="body" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="${BODY_TOP}"/>
        <stop offset="100%" stop-color="${BODY_BOTTOM}"/>
      </linearGradient>
      <clipPath id="screen"><rect x="${sx}" y="${sy}" width="${screenW}" height="${screenH}" rx="${screenR}"/></clipPath>
      <filter id="shadow" x="-40%" y="-40%" width="180%" height="180%">
        <feDropShadow dx="0" dy="${shadowDy}" stdDeviation="${shadowBlur}" flood-color="${SHADOW}" flood-opacity="0.22"/>
      </filter>
    </defs>
    <rect width="${w}" height="${h}" fill="url(#bg)"/>
    ${caption}
    ${subtitle}
    ${accent}
    <g filter="url(#shadow)">
      ${buttons}
      <rect x="${bodyX}" y="${bodyY}" width="${bodyW}" height="${bodyH}" rx="${bodyR}" fill="url(#body)" stroke="${RIM}" stroke-width="2"/>
    </g>
    <image x="${sx}" y="${sy}" width="${screenW}" height="${screenH}" href="${dataUri}" clip-path="url(#screen)"/>
    <rect x="${sx}" y="${sy}" width="${screenW}" height="${screenH}" rx="${screenR}" fill="none" stroke="${SCREEN_EDGE}" stroke-opacity="0.35" stroke-width="2"/>
  </svg>`;
}

function checkCaptions() {
  for (const [locale, shots] of Object.entries(CAPTIONS)) {
    for (const name of SHOT_NAMES) {
      const pair = shots[name];
      if (!Array.isArray(pair) || pair.length !== 2) {
        throw new Error(`${locale}: missing caption for ${name}`);
      }
      if (pair.some((text) => /\u2014|\s\u2013\s/.test(text))) {
        throw new Error(`${locale} ${name}: captions must not use em dashes`);
      }
    }
  }
}

async function main() {
  checkCaptions();
  const locales = Object.keys(CAPTIONS);

  // Validate the complete capture set before replacing any generated output.
  // A partial simulator run should never leave the upload folders half-updated.
  await Promise.all(
    locales.flatMap((locale) =>
      Object.keys(DEVICES).flatMap((device) =>
        SHOT_NAMES.map((name) => access(resolve(RAW_ROOT, locale, `${device}-${name}.png`))),
      ),
    ),
  );

  let count = 0;
  for (const locale of locales) {
    const font = FONTS[locale] ?? FONTS.default;
    for (const device of Object.keys(DEVICES)) {
      const deviceOut = resolve(OUT, locale, device);
      await mkdir(deviceOut, { recursive: true });
      const expected = new Set(SHOT_NAMES.map((name) => `${name}.png`));
      for (const entry of await readdir(deviceOut, { withFileTypes: true })) {
        if (entry.isFile() && /^\d+-.*\.png$/.test(entry.name) && !expected.has(entry.name)) {
          await unlink(resolve(deviceOut, entry.name));
        }
      }
      for (const shot of shotsFor(locale)) {
        const rawPath = resolve(RAW_ROOT, locale, `${device}-${shot.name}.png`);
        const b64 = (await readFile(rawPath)).toString("base64");
        const svg = buildSvg(device, shot, `data:image/png;base64,${b64}`, font);
        const rendered = new Resvg(svg, {
          font: { loadSystemFonts: true },
          fitTo: { mode: "width", value: DEVICES[device].canvas.w },
        })
          .render()
          .asPng();
        // App Store Connect rejects screenshots with alpha channels, even when
        // every pixel is visually opaque. Resvg emits RGBA PNGs, so flatten and
        // encode each final asset as RGB.
        const png = await sharp(rendered)
          .flatten({ background: BG_TOP })
          .removeAlpha()
          .png()
          .toBuffer();
        await writeFile(resolve(deviceOut, `${shot.name}.png`), png);
        count++;
      }
    }
    console.log(`${locale}: ${Object.keys(DEVICES).length * SHOT_NAMES.length} screenshots`);
  }

  // Localizations that share another's screenshots get a copy, so every
  // App Store Connect locale has its own folder to upload from.
  for (const [locale, source] of Object.entries(SHARED_LOCALES)) {
    await rm(resolve(OUT, locale), { recursive: true, force: true });
    await cp(resolve(OUT, source), resolve(OUT, locale), { recursive: true });
    console.log(`${locale}: copied from ${source}`);
  }
  console.log(`Done -> ${count} screenshots in assets/store/screenshots/<locale>/{iphone,ipad}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
