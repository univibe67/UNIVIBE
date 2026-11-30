import * as SecureStore from "expo-secure-store";
import i18n from "i18next";
import { initReactI18next } from "react-i18next";
import en from "../locales/en.json";
import tr from "../locales/tr.json";

export type AppLanguage = "tr" | "en";

const LANGUAGE_STORAGE_KEY = "univibe_language";

async function getSavedLanguage(): Promise<AppLanguage> {
  try {
    const saved = await SecureStore.getItemAsync(LANGUAGE_STORAGE_KEY);
    if (saved === "en" || saved === "tr") return saved;
  } catch {
    // Fallback to default language
  }
  return "tr";
}

async function saveLanguage(lang: AppLanguage): Promise<void> {
  try {
    await SecureStore.setItemAsync(LANGUAGE_STORAGE_KEY, lang);
  } catch {
    // Ignore storage write failures
  }
}

if (!i18n.isInitialized) {
  i18n.use(initReactI18next).init({
    resources: {
      tr: { translation: tr },
      en: { translation: en },
    },
    lng: "tr",
    fallbackLng: "tr",
    interpolation: { escapeValue: false },
  });
}

let initPromise: Promise<void> | null = null;

export function initI18n(): Promise<void> {
  if (!initPromise) {
    initPromise = (async () => {
      const savedLang = await getSavedLanguage();
      if (i18n.language !== savedLang) {
        await i18n.changeLanguage(savedLang);
      }
    })();
  }
  return initPromise;
}

export async function changeAppLanguage(lang: AppLanguage): Promise<void> {
  await saveLanguage(lang);
  await i18n.changeLanguage(lang);
}

export default i18n;
