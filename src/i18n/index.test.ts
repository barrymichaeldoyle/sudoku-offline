import type { Locale } from "expo-localization";

import { resolveLocale } from "./index";

/** Just the fields resolveLocale reads; the rest of `Locale` is irrelevant here. */
function device(languageTag: string): Locale {
  const [languageCode, regionCode = null] = languageTag.split("-");
  return { languageTag, languageCode, regionCode } as Locale;
}

describe("resolveLocale", () => {
  it("reads English with the device's own regional formats", () => {
    // An en-GB player gets English text but day-first dates and 24-hour time.
    expect(resolveLocale([device("en-GB")], true)).toEqual({
      language: "en",
      formatTag: "en-GB",
      uses24HourClock: true,
    });
  });

  it("skips preferred languages without a catalog to find one with", () => {
    expect(resolveLocale([device("it-IT"), device("en-AU")], null)).toEqual({
      language: "en",
      formatTag: "en-AU",
      uses24HourClock: null,
    });
  });

  it("picks a later preference over English when it has a catalog", () => {
    // Italian first, Austrian German second: German text, Austrian formats.
    expect(resolveLocale([device("it-IT"), device("de-AT")], true)).toEqual({
      language: "de",
      formatTag: "de-AT",
      uses24HourClock: true,
    });
  });

  it("matches every shipped language by its language code", () => {
    for (const tag of ["de-CH", "fr-CA", "es-MX", "ja-JP"]) {
      expect(resolveLocale([device(tag)], null)).toMatchObject({
        language: tag.slice(0, 2),
        formatTag: tag,
      });
    }
  });

  it("falls back to English text with the device's region when nothing matches", () => {
    // English words, Italian conventions: better than forcing US formats on them.
    expect(resolveLocale([device("it-IT")], null)).toEqual({
      language: "en",
      formatTag: "en-IT",
      uses24HourClock: null,
    });
  });

  it("falls back to plain English when the device reports no region", () => {
    expect(resolveLocale([device("it")], null).formatTag).toBe("en");
  });

  it("matches the language code case-insensitively", () => {
    expect(resolveLocale([device("EN-US")], null).language).toBe("en");
  });
});
