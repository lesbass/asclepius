import type { TFunction } from "i18next";
import { useTranslation } from "react-i18next";
import i18n from ".";

/** Translation function for components that also ship in the share bundle. */
export function useT() {
  return useTranslation().t;
}

/** For code outside React (module constants, helpers): resolves at call time. */
export const tx = ((...args: unknown[]) =>
  (i18n.t as unknown as (...a: unknown[]) => string)(
    ...args,
  )) as unknown as TFunction;
