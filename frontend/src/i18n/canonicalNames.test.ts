import { afterEach, expect, it } from "vitest";
import i18n from "@/i18n";
import { localizeCanonical } from "@/i18n/canonicalNames";

afterEach(() => i18n.changeLanguage("en"));

it("translates canonical names only in Italian and keeps unknown ones", async () => {
  expect(localizeCanonical("Laboratory Medicine")).toBe("Laboratory Medicine");
  await i18n.changeLanguage("it");
  expect(localizeCanonical("Laboratory Medicine")).toBe(
    "Medicina di laboratorio",
  );
  expect(localizeCanonical("Hemoglobin")).toBe("Emoglobina");
  expect(localizeCanonical("Dott. Rossi")).toBe("Dott. Rossi");
  expect(localizeCanonical(null)).toBeNull();
});
