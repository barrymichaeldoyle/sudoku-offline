const baseConfig = require("./store.config.json");
const locales = require("./store/locales");

const year = new Date().getFullYear();

// Framed screenshots from `pnpm capture:screenshots`, ordered for the store carousel.
const SHOT_NAMES = ["1-game", "4-home", "2-dark", "3-stats", "5-hints", "6-history"];
const SCREENSHOT_SLOTS = {
  APP_IPHONE_65: "iphone",
  APP_IPAD_PRO_3GEN_129: "ipad",
};

/** @param {Record<string, Record<string, unknown>>} info */
function withScreenshots(info) {
  /** @type {Record<string, Record<string, unknown>>} */
  const updated = {};
  for (const [locale, copy] of Object.entries(info)) {
    /** @type {Record<string, string[]>} */
    const screenshots = {};
    for (const [displayType, device] of Object.entries(SCREENSHOT_SLOTS)) {
      screenshots[displayType] = SHOT_NAMES.map(
        (name) => `./assets/store/screenshots/${locale}/${device}/${name}.png`,
      );
    }
    updated[locale] = { ...copy, screenshots };
  }
  return updated;
}

/** @param {Record<string, Record<string, unknown>>} info */
function applyUrlOverrides(info) {
  const supportUrl = process.env.STORE_SUPPORT_URL;
  const privacyPolicyUrl = process.env.STORE_PRIVACY_URL;
  if (!supportUrl && !privacyPolicyUrl) {
    return info;
  }

  /** @type {Record<string, Record<string, unknown>>} */
  const updated = {};

  for (const [locale, copy] of Object.entries(info)) {
    updated[locale] = { ...copy };
    if (supportUrl) {
      updated[locale].supportUrl = supportUrl;
    }
    if (privacyPolicyUrl) {
      updated[locale].privacyPolicyUrl = privacyPolicyUrl;
    }
  }

  return updated;
}

module.exports = {
  ...baseConfig,
  apple: {
    ...baseConfig.apple,
    copyright: `${year} Barry Michael Doyle`,
    info: withScreenshots(applyUrlOverrides(locales)),
  },
};
