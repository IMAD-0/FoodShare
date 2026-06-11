// ============================================================================
// FoodShare i18n setup
// Languages: English (en), French (fr), Arabic (ar) with full RTL support
// ============================================================================

import i18n from "i18next";
import { initReactI18next } from "react-i18next";
import LanguageDetector from "i18next-browser-languagedetector";
import en from "./locales/en.json";
import fr from "./locales/fr.json";
import ar from "./locales/ar.json";

export const SUPPORTED_LANGUAGES = [
  { code: "en", label: "English",  flag: "🇬🇧", dir: "ltr" },
  { code: "fr", label: "Français", flag: "🇫🇷", dir: "ltr" },
  { code: "ar", label: "العربية",  flag: "🇲🇦", dir: "rtl" },
] as const;

export type LanguageCode = (typeof SUPPORTED_LANGUAGES)[number]["code"];

const STORAGE_KEY = "foodshare_lang";

void i18n
  .use(LanguageDetector)
  .use(initReactI18next)
  .init({
    resources: {
      en: { translation: en },
      fr: { translation: fr },
      ar: { translation: ar },
    },
    fallbackLng: "en",
    supportedLngs: ["en", "fr", "ar"],
    interpolation: { escapeValue: false },
    detection: {
      order: ["localStorage", "navigator", "htmlTag"],
      lookupLocalStorage: STORAGE_KEY,
      caches: ["localStorage"],
    },
  });

// Apply the document direction based on the current language.
// RTL for Arabic, LTR for everything else.
export function applyDocumentDirection(lang: string) {
  const meta = SUPPORTED_LANGUAGES.find((l) => l.code === lang);
  const dir = meta?.dir ?? "ltr";
  document.documentElement.lang = lang;
  document.documentElement.dir = dir;
}

// React to language changes
i18n.on("languageChanged", applyDocumentDirection);

// Apply once on boot
applyDocumentDirection(i18n.language || "en");

export default i18n;
