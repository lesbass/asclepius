import { expect, test } from "vitest";
import { labTestNames } from "./interfaceLanguage";

test("lab test names follow the interface language, with fallback", () => {
  const row = {
    test_name_original: "Emoglobina",
    test_name_canonical: "Hemoglobin",
  };
  expect(labTestNames("it", row).primary).toBe("Emoglobina");
  expect(labTestNames("en", row).primary).toBe("Hemoglobin");
  expect(labTestNames("it", { test_name_canonical: "Iron" }).primary).toBe(
    "Iron",
  );
});
