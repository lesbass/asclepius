import { useEffect, useState, type PropsWithChildren } from "react";
import {
  INTERFACE_LANGUAGE_KEY,
  InterfaceLanguageContext,
  italian,
  type InterfaceLanguage,
} from "./interfaceLanguage";

export function InterfaceLanguageProvider({ children }: PropsWithChildren) {
  const [language, updateLanguage] = useState<InterfaceLanguage>(() => {
    try {
      return localStorage.getItem(INTERFACE_LANGUAGE_KEY) === "it"
        ? "it"
        : "en";
    } catch {
      return "en";
    }
  });

  useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);

  function setLanguage(next: InterfaceLanguage) {
    updateLanguage(next);
    try {
      localStorage.setItem(INTERFACE_LANGUAGE_KEY, next);
    } catch {
      // The switch still applies when the browser blocks storage.
    }
  }

  return (
    <InterfaceLanguageContext.Provider
      value={{
        language,
        setLanguage,
        t: (message) =>
          language === "it" &&
          Object.prototype.hasOwnProperty.call(italian, message)
            ? italian[message]
            : message,
      }}
    >
      {children}
    </InterfaceLanguageContext.Provider>
  );
}
