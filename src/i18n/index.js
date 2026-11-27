import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import en from './en.json';
import kn from './kn.json';
import hi from './hi.json';

export const LANGS = [
  { code: 'en', label: 'English', short: 'EN' },
  { code: 'kn', label: 'ಕನ್ನಡ', short: 'ಕ' },
  { code: 'hi', label: 'हिन्दी', short: 'हि' },
];

const FONT_FOR = {
  kn: 'https://fonts.googleapis.com/css2?family=Baloo+Tamma+2:wght@400;500;600;700&display=swap',
  hi: 'https://fonts.googleapis.com/css2?family=Baloo+2:wght@400;500;600;700&display=swap',
};

// Indic fonts load only when that language is chosen.
function ensureFont(lang) {
  const href = FONT_FOR[lang];
  if (!href || typeof document === 'undefined' || document.querySelector(`link[href="${href}"]`)) return;
  const link = document.createElement('link');
  link.rel = 'stylesheet';
  link.href = href;
  document.head.appendChild(link);
}

function initialLang() {
  try {
    const saved = localStorage.getItem('polamo.lang');
    if (saved && LANGS.some((l) => l.code === saved)) return saved;
  } catch {
    /* storage blocked */
  }
  const nav = typeof navigator !== 'undefined' ? navigator.language.slice(0, 2) : 'en';
  return LANGS.some((l) => l.code === nav) ? nav : 'en';
}

i18n.use(initReactI18next).init({
  resources: { en: { translation: en }, kn: { translation: kn }, hi: { translation: hi } },
  lng: initialLang(),
  fallbackLng: 'en',
  interpolation: { escapeValue: false },
  returnNull: false,
});

const apply = (lang) => {
  ensureFont(lang);
  if (typeof document !== 'undefined') document.documentElement.lang = lang;
};
apply(i18n.language);

i18n.on('languageChanged', (lang) => {
  apply(lang);
  try {
    localStorage.setItem('polamo.lang', lang);
  } catch {
    /* ignore */
  }
});

export default i18n;
