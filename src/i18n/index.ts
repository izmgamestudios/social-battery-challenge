// src/i18n/index.ts
import i18n from 'i18next';
import LanguageDetector from 'i18next-browser-languagedetector';
import { initReactI18next } from 'react-i18next';
import { en } from './locales/en';
import { tr } from './locales/tr';
import { PACKS, packTexts } from '../domain/taskPacks';

export const SUPPORTED_LANGUAGES = ['en', 'tr'] as const;
export type AppLanguage = (typeof SUPPORTED_LANGUAGES)[number];

export const toAppLanguage = (lng: string | undefined): AppLanguage =>
  lng?.toLowerCase().startsWith('tr') ? 'tr' : 'en';

void i18n
  .use(LanguageDetector)
  .use(initReactI18next)
  .init({
    // Community task texts come from tasks/*.json and join the built-in `tasks.<id>` keys.
    resources: {
      en: { translation: { ...en, tasks: { ...en.tasks, ...packTexts(PACKS.tasks, 'en') } } },
      tr: { translation: { ...tr, tasks: { ...tr.tasks, ...packTexts(PACKS.tasks, 'tr') } } },
    },
    fallbackLng: 'en',
    supportedLngs: [...SUPPORTED_LANGUAGES],
    load: 'languageOnly',
    interpolation: { escapeValue: false },
    detection: {
      order: ['querystring', 'localStorage', 'navigator'],
      lookupQuerystring: 'lng',
      lookupLocalStorage: 'sbc_lng',
      caches: ['localStorage'],
    },
  });

const syncHtmlLang = (lng: string): void => {
  document.documentElement.lang = toAppLanguage(lng);
};
syncHtmlLang(i18n.language ?? 'en');
i18n.on('languageChanged', syncHtmlLang);

export default i18n;
