import type { TFunction } from "i18next";
import { en } from "./locales/en";
import { it } from "./locales/it";

// Fork only: the language saved in this browser (same key as the main app)
// wins, then the browser language; per-key fallback to English. i18next stays
// out of this bundle. localStorage can throw (private mode), hence the guard.
function pickLanguage(): "it" | "en" {
  let saved: string | null = null;
  try {
    saved = localStorage.getItem("language");
  } catch {
    /* ignore */
  }
  return (saved ?? navigator.language ?? "").toLowerCase().startsWith("it")
    ? "it"
    : "en";
}
const lang = pickLanguage();
const dict: Record<string, string> = lang === "it" ? { ...en, ...it } : en;
const plural = new Intl.PluralRules(lang);

/**
 * Stand-in for ``useT`` in the share bundle, which must not ship
 * i18next. Supports the same ``{{x}}`` interpolation and ``_one``/``_other`` plurals.
 */
const t = ((key: string, opts?: Record<string, unknown>) => {
  const count = opts?.count;
  const text =
    (typeof count === "number" && dict[`${key}_${plural.select(count)}`]) ||
    dict[key] ||
    key;
  return text.replace(/\{\{(\w+)\}\}/g, (_, k) => String(opts?.[k] ?? ""));
}) as unknown as TFunction;

export const tx = t;

export function useT(): TFunction {
  return t;
}
