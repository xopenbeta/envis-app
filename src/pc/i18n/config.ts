import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import LanguageDetector from 'i18next-browser-languagedetector';

import en from './locales/en.json';
import zh from './locales/zh.json';
import zhHant from './locales/zh-Hant.json';
import ja from './locales/ja.json';
import ko from './locales/ko.json';
import ru from './locales/ru.json';
import fr from './locales/fr.json';
import pt from './locales/pt.json';
import th from './locales/th.json';
import bo from './locales/bo.json';
import ug from './locales/ug.json';
import { normalizeLanguage, SUPPORTED_LANGUAGES } from './languages';

i18n
  .use(LanguageDetector)
  .use(initReactI18next)
  .init({
    resources: {
      en: {
        translation: en,
      },
      zh: {
        translation: zh,
      },
      'zh-Hant': {
        translation: zhHant,
      },
      ja: {
        translation: ja,
      },
      ko: {
        translation: ko,
      },
      ru: {
        translation: ru,
      },
      fr: {
        translation: fr,
      },
      pt: {
        translation: pt,
      },
      th: {
        translation: th,
      },
      bo: {
        translation: bo,
      },
      ug: {
        translation: ug,
      },
    },
    fallbackLng: 'en',
    supportedLngs: SUPPORTED_LANGUAGES,
    nonExplicitSupportedLngs: false,
    interpolation: {
      escapeValue: false, // not needed for react as it escapes by default
    },
    detection: {
      order: ['navigator', 'htmlTag', 'path', 'subdomain'],
      caches: ['localStorage'],
      // 设备语言（zh-CN / zh-TW / pt_BR…）归一到 11 种语言码
      convertDetectedLanguage: (lng: string) => normalizeLanguage(lng),
    },
  });

export default i18n;
