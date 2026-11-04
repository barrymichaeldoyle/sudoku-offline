/**
 * Hermes ships no `Intl.PluralRules` (checked on device: it is `undefined`), and
 * i18next resolves every plural through it. Without this, "1 mistakes" and
 * "0 hint" would ship on phones while every test passed, because Node has the
 * real thing.
 *
 * `polyfill` installs only when the native implementation is missing or broken,
 * so Node keeps its own and the locale data below does nothing there. Load data
 * for exactly the languages we have catalogs for; each one adds bundle size.
 *
 * The `.js` extensions are required: the package's `exports` map lists them
 * that way, and both Metro and Jest resolve through it.
 */
import "@formatjs/intl-pluralrules/polyfill.js";
import "@formatjs/intl-pluralrules/locale-data/en.js";
import "@formatjs/intl-pluralrules/locale-data/de.js";
import "@formatjs/intl-pluralrules/locale-data/fr.js";
import "@formatjs/intl-pluralrules/locale-data/es.js";
import "@formatjs/intl-pluralrules/locale-data/ja.js";
