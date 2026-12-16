import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { InterfaceLanguageProvider } from "@/contexts/InterfaceLanguageProvider";
import { INTERFACE_LANGUAGE_KEY } from "@/contexts/interfaceLanguage";
import LanguageTab from "./LanguageTab";

const { useSettings } = vi.hoisted(() => ({ useSettings: vi.fn() }));
vi.mock("@/hooks/data", () => ({ useSettings }));
vi.mock("@/contexts/AuthContext", () => ({
  useAuth: () => ({ user: { role: "viewer" } }),
}));

afterEach(() => {
  localStorage.clear();
  document.documentElement.lang = "en";
});

it("applies the interface language immediately and restores it on remount", () => {
  const page = (
    <InterfaceLanguageProvider>
      <LanguageTab />
    </InterfaceLanguageProvider>
  );
  const firstView = render(page);
  fireEvent.change(screen.getByLabelText("Interface language"), {
    target: { value: "it" },
  });
  expect(screen.getByLabelText("Lingua dell'interfaccia")).toHaveValue("it");
  expect(document.documentElement.lang).toBe("it");
  expect(localStorage.getItem(INTERFACE_LANGUAGE_KEY)).toBe("it");
  expect(useSettings).not.toHaveBeenCalled();
  firstView.unmount();

  render(page);
  fireEvent.change(screen.getByLabelText("Lingua dell'interfaccia"), {
    target: { value: "en" },
  });
  expect(screen.getByLabelText("Interface language")).toHaveValue("en");
  expect(document.documentElement.lang).toBe("en");
});
