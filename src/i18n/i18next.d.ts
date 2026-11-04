import type { en } from "./locales/en";

// Type every `t()` call against the English catalog: unknown keys and missing
// `{{placeholders}}` fail to compile. English is `as const`, so the literal
// strings are visible to i18next's interpolation types.
declare module "i18next" {
  interface CustomTypeOptions {
    defaultNS: "translation";
    resources: { translation: typeof en };
  }
}
