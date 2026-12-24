// Open a deep link on an Android emulator and save a screenshot once the screen
// has settled. Used by capture-play-screenshots.sh.
//
//   node scripts/capture-android-shot.mjs <serial> <url> <package> <output.png>
//
// Fixed delays save half-loaded screens on a busy machine. This waits until the
// screen differs from what was there before, is not a blank or loading screen,
// and has stopped changing. It exits non-zero if that never happens.
//
import { execFileSync } from "node:child_process";
import { writeFileSync } from "node:fs";
import { setTimeout as sleep } from "node:timers/promises";

import sharp from "sharp";

const [serial, url, pkg, output] = process.argv.slice(2);
const TIMEOUT_MS = 180_000;
const STABLE_FRAMES = 3;

function adb(...args) {
  return execFileSync("adb", ["-s", serial, ...args], {
    maxBuffer: 64 * 1024 * 1024,
    timeout: 30_000,
    stdio: ["ignore", "pipe", "pipe"],
  });
}

/** Run `step` until it works: a starved emulator can stall a single adb call. */
async function persist(step) {
  for (let attempt = 1; ; attempt++) {
    try {
      return await step();
    } catch (error) {
      if (attempt === 4) {
        throw new Error(`${url}: ${error.code ?? error.message}`, { cause: error.code });
      }
      await sleep(2000);
    }
  }
}

/** A screenshot, plus a small greyscale copy in which a ticking clock is invisible. */
async function frame() {
  const png = adb("exec-out", "screencap", "-p");
  const small = await sharp(png).resize(90, 180, { fit: "fill" }).greyscale().raw().toBuffer();
  return { png, small };
}

/** Share of pixels that differ visibly between two small frames. */
function difference(a, b) {
  let changed = 0;
  for (let i = 0; i < a.length; i++) {
    changed += Math.abs(a[i] - b[i]) > 4 ? 1 : 0;
  }
  return changed / a.length;
}

/** Share of pixels that are not the background, the most common shade. */
function filled(small) {
  const counts = new Map();
  for (const value of small) {
    counts.set(value, (counts.get(value) ?? 0) + 1);
  }
  return 1 - Math.max(...counts.values()) / small.length;
}

const before = await persist(frame);
await persist(() => adb("shell", `am start -a android.intent.action.VIEW -d '${url}' ${pkg}`));

const deadline = Date.now() + TIMEOUT_MS;
let previous = null;
let stable = 0;
let saved = false;
while (Date.now() < deadline) {
  const current = await persist(frame);
  const ready = difference(before.small, current.small) > 0.05 && filled(current.small) > 0.15;
  const still = previous && difference(previous.small, current.small) < 0.004;
  stable = ready && still ? stable + 1 : 0;
  if (stable >= STABLE_FRAMES) {
    writeFileSync(output, current.png);
    saved = true;
    break;
  }
  previous = current;
  await sleep(400);
}
if (!saved) {
  console.error(`✖ ${url} did not settle within ${TIMEOUT_MS / 1000}s`);
  process.exit(1);
}
