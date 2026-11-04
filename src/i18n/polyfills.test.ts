/**
 * Node has a native Intl.PluralRules, so the polyfill never installs in the rest
 * of the suite. That is exactly how a missing plural rule would stay invisible
 * until it shipped. Here the native one is removed to reproduce Hermes, and the
 * polyfill has to stand on its own.
 */
describe("PluralRules polyfill, as Hermes runs it", () => {
  const native = Intl.PluralRules;

  beforeEach(() => {
    // Hermes has no Intl.PluralRules at all (verified on device).
    // @ts-expect-error removing a standard global on purpose
    delete Intl.PluralRules;
    jest.isolateModules(() => {
      require("./polyfills");
    });
  });

  afterEach(() => {
    Object.defineProperty(Intl, "PluralRules", {
      value: native,
      configurable: true,
      writable: true,
    });
  });

  it("installs a working PluralRules where there was none", () => {
    expect(Intl.PluralRules).not.toBe(native);
    expect(typeof Intl.PluralRules).toBe("function");
  });

  it("has the rules for every language with a catalog", () => {
    const select = (locale: string, n: number) => new Intl.PluralRules(locale).select(n);

    expect(select("en", 0)).toBe("other");
    expect(select("en", 1)).toBe("one");
    expect(select("de", 1)).toBe("one");
    expect(select("de", 2)).toBe("other");
    expect(select("es", 1)).toBe("one");
    expect(select("es", 2)).toBe("other");
    // French zero is singular: "0 erreur", not "0 erreurs".
    expect(select("fr", 0)).toBe("one");
    expect(select("fr", 1)).toBe("one");
    expect(select("fr", 2)).toBe("other");
    // Japanese has no plural forms.
    expect(select("ja", 1)).toBe("other");
    expect(select("ja", 5)).toBe("other");
  });
});
