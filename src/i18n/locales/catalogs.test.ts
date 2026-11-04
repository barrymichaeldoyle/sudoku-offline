import i18n, { resources } from "../index";
import { en } from "./en";

/**
 * The compiler already proves every translation has exactly the English keys.
 * It cannot see inside the strings, so these tests check what it cannot: that a
 * translation keeps the placeholders the code fills in, and follows the house
 * voice rules.
 */

type Tree = { readonly [key: string]: string | Tree };

function flatten(tree: Tree, prefix = ""): Map<string, string> {
  const out = new Map<string, string>();
  for (const [key, value] of Object.entries(tree)) {
    const path = prefix ? `${prefix}.${key}` : key;
    if (typeof value === "string") {
      out.set(path, value);
    } else {
      for (const [k, v] of flatten(value, path)) {
        out.set(k, v);
      }
    }
  }
  return out;
}

const placeholders = (text: string) =>
  new Set([...text.matchAll(/\{\{\s*(\w+)\s*\}\}/g)].map((m) => m[1]));

const english = flatten(en);
const translations = Object.entries(resources)
  .filter(([language]) => language !== "en")
  .map(([language, { translation }]) => [language, flatten(translation)] as const);

describe.each(translations)("%s catalog", (language, messages) => {
  it("has a message for every English key and nothing more", () => {
    expect([...messages.keys()].sort()).toEqual([...english.keys()].sort());
  });

  it("only uses placeholders the code actually fills in", () => {
    // A misspelled {{cuont}} would render literally on screen.
    const unknown: string[] = [];
    for (const [key, text] of messages) {
      const allowed = placeholders(english.get(key) ?? "");
      for (const name of placeholders(text)) {
        if (!allowed.has(name)) {
          unknown.push(`${key}: {{${name}}}`);
        }
      }
    }
    expect(unknown).toEqual([]);
  });

  it("keeps every placeholder outside plural singular forms", () => {
    // Dropping {{difficulty}} would silently lose information. Only a `_one`
    // form may leave out its {{count}} ("Your streak ends at midnight").
    const missing: string[] = [];
    for (const [key, text] of messages) {
      const found = placeholders(text);
      for (const name of placeholders(english.get(key) ?? "")) {
        const optional = name === "count" && key.endsWith("_one");
        if (!found.has(name) && !optional) {
          missing.push(`${key}: {{${name}}}`);
        }
      }
    }
    expect(missing).toEqual([]);
  });

  it("follows the voice rules: no em dashes", () => {
    const offending = [...messages].filter(([, text]) => /—|\s–\s/.test(text)).map(([k]) => k);
    expect(offending).toEqual([]);
  });

  it("does not leave longer English sentences untranslated", () => {
    // Short labels can legitimately match ("Timer", "Notes", "Version {{version}}").
    // A copied sentence of several words cannot.
    const untranslated = [...messages]
      .filter(([key, text]) => {
        const source = english.get(key) ?? "";
        const words = source.replace(/\{\{\w+\}\}/g, "").match(/[A-Za-z]{2,}/g) ?? [];
        return text === source && words.length >= 3;
      })
      .map(([key]) => key);
    expect(untranslated).toEqual([]);
  });
});

describe("English catalog", () => {
  it("follows the voice rules: no em dashes", () => {
    const offending = [...english].filter(([, text]) => /—|\s–\s/.test(text)).map(([k]) => k);
    expect(offending).toEqual([]);
  });
});

describe("plurals per language, through i18next", () => {
  afterEach(async () => {
    await i18n.changeLanguage("en");
  });

  it("treats zero as singular in French and plural in English", async () => {
    expect(i18n.t("recent.mistakes", { count: 0 })).toBe("0 mistakes");
    await i18n.changeLanguage("fr");
    expect(i18n.t("recent.mistakes", { count: 0 })).toBe("0 erreur");
    expect(i18n.t("recent.mistakes", { count: 1 })).toBe("1 erreur");
    expect(i18n.t("recent.mistakes", { count: 2 })).toBe("2 erreurs");
  });

  it("agrees Spanish and German nouns with the count", async () => {
    await i18n.changeLanguage("es");
    expect(i18n.t("recent.hints", { count: 1 })).toBe("1 pista");
    expect(i18n.t("recent.hints", { count: 3 })).toBe("3 pistas");
    await i18n.changeLanguage("de");
    expect(i18n.t("notifications.streakTitle", { count: 5 })).toBe(
      "Deine Serie von 5 Tagen endet um Mitternacht",
    );
  });

  it("gives Japanese one form for every count", async () => {
    await i18n.changeLanguage("ja");
    expect(i18n.t("recent.mistakes", { count: 1 })).toBe("ミス1回");
    expect(i18n.t("recent.mistakes", { count: 7 })).toBe("ミス7回");
  });
});

describe("French typography", () => {
  it("puts a non-breaking space before ? ! and :, never a plain one", () => {
    // A plain space lets the mark wrap onto a line of its own. The correct
    // spaces are invisible in fr.ts, which makes them easy to "tidy" away.
    const french = flatten(resources.fr.translation);
    const plain = [...french].filter(([, text]) => / [?!:]/.test(text)).map(([key]) => key);
    const missing = [...french]
      .filter(([, text]) => /[^\s\u00a0\u202f][?!:]/.test(text.replace(/\{\{\w+\}\}/g, "x")))
      .map(([key]) => key);
    expect(plain).toEqual([]);
    expect(missing).toEqual([]);
  });
});
