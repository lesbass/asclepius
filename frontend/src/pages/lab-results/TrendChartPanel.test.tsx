import { fireEvent, render, screen } from "@testing-library/react";
import { expect, it } from "vitest";
import {
  InterfaceLanguageContext,
  italian,
} from "@/contexts/interfaceLanguage";
import { TrendChartPanel } from "./TrendChartPanel";
import type { LabRow } from "./types";

it("localizes the trend picker and preserves the test name", () => {
  const row: LabRow = {
    id: 1,
    document_id: null,
    document_filename: null,
    document_doc_type: null,
    document_event_date: null,
    document_missing: 0,
    patient_id: 1,
    test_name_original: "Sintetico ALFA",
    test_name_canonical: "Sintetico ALFA",
    canonical_code: "ALFA",
    value: 12.5,
    value_text: null,
    unit: "mg/L",
    reference_range_low: null,
    reference_range_high: null,
    is_abnormal: null,
    sample_type: null,
    panel_name: null,
    test_date: "2026-01-01",
  };
  render(
    <InterfaceLanguageContext.Provider
      value={{
        language: "it",
        setLanguage: () => {},
        t: (message) => italian[message] ?? message,
      }}
    >
      <TrendChartPanel rows={[row]} />
    </InterfaceLanguageContext.Provider>,
  );

  fireEvent.click(
    screen.getByRole("button", { name: /grafico dell'andamento/i }),
  );
  fireEvent.change(screen.getByPlaceholderText("Cerca esami di laboratorio…"), {
    target: { value: "ALFA" },
  });
  expect(screen.getByText("Sintetico ALFA")).toBeVisible();
});
