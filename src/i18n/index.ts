import i18n from "i18next";
import { initReactI18next } from "react-i18next";
import LanguageDetector from "i18next-browser-languagedetector";

import ar from "./locales/ar.json";
import en from "./locales/en.json";

export const LANGUAGES = {
  ar: { label: "العربية", dir: "rtl" as const },
  en: { label: "English", dir: "ltr" as const },
};

export type AppLanguage = keyof typeof LANGUAGES;

/** Apply document direction + lang whenever the language changes. */
function applyDirection(lng: string) {
  const lang = (lng in LANGUAGES ? lng : "en") as AppLanguage;
  const { dir } = LANGUAGES[lang];
  const html = document.documentElement;
  html.setAttribute("lang", lang);
  html.setAttribute("dir", dir);
}

i18n
  .use(LanguageDetector)
  .use(initReactI18next)
  .init({
    resources: {
      ar: { translation: ar },
      en: { translation: en },
    },
    fallbackLng: "en",
    supportedLngs: ["ar", "en"],
    detection: {
      order: ["localStorage", "htmlTag"],
      caches: ["localStorage"],
      lookupLocalStorage: "sentibank-lang",
    },
    interpolation: { escapeValue: false },
  });

applyDirection(i18n.language);
i18n.on("languageChanged", applyDirection);

export default i18n;
