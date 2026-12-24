import { readdir, readFile } from "node:fs/promises";
import { resolve } from "node:path";

const LOCALES_DIR = resolve(process.cwd(), "store/locales");
const LIMITS = {
  title: 30,
  subtitle: 30,
  promoText: 170,
  description: 4000,
  keywords: 100,
};

// Unicode-aware, so a German "Rätsel" is one token rather than "r" and "tsel".
function words(value) {
  return new Set(value.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? []);
}

// Chinese and Japanese text has no spaces between words, so a keyword can sit
// inside a longer title token. Those scripts are checked by substring instead.
const CJK = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]/u;

function assert(condition, message, errors) {
  if (!condition) {
    errors.push(message);
  }
}

async function validateLocale(file) {
  const locale = file.replace(/\.json$/, "");
  const copy = JSON.parse(await readFile(resolve(LOCALES_DIR, file), "utf8"));
  const errors = [];

  for (const field of ["title", "subtitle", "promoText", "description"]) {
    const value = copy[field];
    assert(typeof value === "string", `${field} must be a string`, errors);
    if (typeof value === "string") {
      assert(
        [...value].length <= LIMITS[field],
        `${field} is ${[...value].length} characters; limit is ${LIMITS[field]}`,
        errors,
      );
    }
  }

  const keywords = Array.isArray(copy.keywords) ? copy.keywords : [];
  assert(Array.isArray(copy.keywords), "keywords must be an array", errors);
  const keywordField = keywords.join(",");
  assert(
    Buffer.byteLength(keywordField, "utf8") <= LIMITS.keywords,
    `keywords use ${Buffer.byteLength(keywordField, "utf8")} bytes; limit is ${LIMITS.keywords}`,
    errors,
  );
  assert(new Set(keywords).size === keywords.length, "keywords contain duplicates", errors);
  for (const keyword of keywords) {
    // Three characters screens out filler Latin words, but a two-character CJK
    // keyword is a whole word: 数独 is "sudoku" itself.
    const minLength = typeof keyword === "string" && CJK.test(keyword) ? 2 : 3;
    assert(
      typeof keyword === "string" && [...keyword].length >= minLength,
      `keyword "${String(keyword)}" must contain at least ${minLength} characters`,
      errors,
    );
    assert(!/\s/.test(keyword), `keyword "${keyword}" contains whitespace`, errors);
  }

  const indexedVisibleWords = new Set([...words(copy.title), ...words(copy.subtitle)]);
  const visibleText = `${copy.title} ${copy.subtitle}`.toLowerCase();
  const repeated = keywords.filter((keyword) => {
    const lower = keyword.toLowerCase();
    return CJK.test(keyword) ? visibleText.includes(lower) : indexedVisibleWords.has(lower);
  });
  assert(
    repeated.length === 0,
    `keywords repeat title or subtitle words: ${repeated.join(", ")}`,
    errors,
  );

  for (const field of ["title", "subtitle", "promoText", "description", "releaseNotes"]) {
    const value = copy[field];
    if (typeof value === "string") {
      assert(!value.includes("\u2014"), `${field} contains an em dash`, errors);
      // A spaced en dash is an em dash in disguise. An unspaced one is a range
      // ("1\u20139") and is fine.
      assert(!/\s\u2013\s/.test(value), `${field} uses an en dash as an em dash`, errors);
    }
  }

  if (errors.length > 0) {
    throw new Error(`${locale}\n  ${errors.join("\n  ")}`);
  }

  console.log(
    `${locale}: valid (${Buffer.byteLength(keywordField, "utf8")}/${LIMITS.keywords} keyword bytes)`,
  );
}

// Google Play listing: one text file per field (docs/PLAY_STORE_LAUNCH.md).
const PLAY_DIR = resolve(process.cwd(), "store/play");
const PLAY_LIMITS = {
  "title.txt": 30,
  "short_description.txt": 80,
  "full_description.txt": 4000,
  "changelogs/default.txt": 500,
};

async function validatePlayLocale(locale) {
  const errors = [];
  for (const [file, limit] of Object.entries(PLAY_LIMITS)) {
    const value = (await readFile(resolve(PLAY_DIR, locale, file), "utf8")).trim();
    const length = [...value].length;
    assert(
      length > 0 && length <= limit,
      `${file} is ${length} characters; limit is ${limit}`,
      errors,
    );
    assert(!/\u2014|\s\u2013\s/.test(value), `${file} contains an em dash`, errors);
    assert(
      !/iPad|iPhone|iOS|App Store|VoiceOver/.test(value),
      `${file} names an Apple product`,
      errors,
    );
  }
  if (errors.length > 0) {
    throw new Error(`play/${locale}\n  ${errors.join("\n  ")}`);
  }
  console.log(`play/${locale}: valid`);
}

const files = (await readdir(LOCALES_DIR))
  .filter((file) => file.endsWith(".json") && !file.startsWith("_"))
  .sort();

// Settle every locale before reporting, so one broken listing does not hide
// problems in the others.
const playLocales = await readdir(PLAY_DIR);
const results = await Promise.allSettled([
  ...files.map(validateLocale),
  ...playLocales.map(validatePlayLocale),
]);
const failures = results.filter((result) => result.status === "rejected");
for (const failure of failures) {
  console.error(failure.reason instanceof Error ? failure.reason.message : failure.reason);
}
if (failures.length > 0) {
  process.exit(1);
}
