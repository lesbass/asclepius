import type { TFunction } from "i18next";
import { en } from "./locales/en";

const dict: Record<string, string> = en;
const plural = new Intl.PluralRules("en");

/**
 * English-only stand-in for ``useT`` in the share bundle, which must not ship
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
