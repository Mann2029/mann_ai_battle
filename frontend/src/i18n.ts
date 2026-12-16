import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import { appConfig } from './config/env';
import en from './locales/en.json';
import hi from './locales/hi.json';
import gu from './locales/gu.json';

const LANGUAGE_KEY = 'campusone.language.v1';
const supported = ['en', 'hi', 'gu'] as const;
function savedLanguage(): string {
  if (typeof window === 'undefined') return appConfig.defaultLanguage;
  const saved = window.localStorage.getItem(LANGUAGE_KEY);
  return supported.includes(saved as (typeof supported)[number]) ? saved! : appConfig.defaultLanguage;
}

void i18n.use(initReactI18next).init({
  resources: { en: { translation: en }, hi: { translation: hi }, gu: { translation: gu } },
  lng: savedLanguage(),
  fallbackLng: 'en',
  interpolation: { escapeValue: false },
  react: { useSuspense: false },
});

i18n.on('languageChanged', (language) => {
  if (typeof window !== 'undefined' && supported.includes(language as (typeof supported)[number])) {
    window.localStorage.setItem(LANGUAGE_KEY, language);
    document.documentElement.lang = language;
  }
});

export default i18n;
