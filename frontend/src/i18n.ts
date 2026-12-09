import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import ar from './locales/ar.json';
import en from './locales/en.json';

const stored = localStorage.getItem('uiLanguage');
const initialLanguage = stored === 'en' || stored === 'ar' ? stored : 'ar';

export function applyDirection(language: string): void {
  document.documentElement.dir = language === 'ar' ? 'rtl' : 'ltr';
  document.documentElement.lang = language;
  localStorage.setItem('uiLanguage', language);
}

i18n.use(initReactI18next).init({
  resources: {
    ar: { translation: ar },
    en: { translation: en },
  },
  lng: initialLanguage,
  fallbackLng: 'ar',
  interpolation: { escapeValue: false },
});

i18n.on('languageChanged', applyDirection);
applyDirection(initialLanguage);

export default i18n;
