import i18n from '@/i18n/config';
import { useEffect } from 'react';
import { useSettings } from './appSettings';
import { htmlLang, normalizeLanguage } from '@/i18n/languages';

export { normalizeLanguage };

export function useI18n() {
    const { appSettings } = useSettings();
  const changeLanguage = (language?: string) => {
    const normalizedLanguage = normalizeLanguage(language);
    void i18n.changeLanguage(normalizedLanguage);
    return normalizedLanguage;
  };

  useEffect(() => {
    if (!appSettings?.language) return;
    changeLanguage(appSettings.language);
  }, [appSettings?.language]);

  // 让 <html lang> 跟随实际语言：影响读屏发音与 CJK 字体回退。
  useEffect(() => {
    const syncLang = (lng: string) => {
      document.documentElement.lang = htmlLang(lng);
    };
    syncLang(i18n.language);
    i18n.on('languageChanged', syncLang);
    return () => {
      i18n.off('languageChanged', syncLang);
    };
  }, []);
}
