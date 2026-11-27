// i18n setup: Kinyarwanda (rw) is the DEFAULT language, English (en) is the second one.
import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import en from './en.json';
import rw from './rw.json';

i18n.use(initReactI18next).init({
  resources: { en: { translation: en }, rw: { translation: rw } },
  lng: localStorage.getItem('lang') || 'rw',
  fallbackLng: 'rw',
  interpolation: { escapeValue: false }, // React already escapes (XSS safe)
});

export default i18n;
