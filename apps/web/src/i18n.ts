import { DEFAULT_LANGUAGE, SUPPORTED_LANGUAGES } from '@pachamama/shared';
import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import deCommon from './locales/de/common.json';
import deLanding from './locales/de/landing.json';
import deMenuPage from './locales/de/menu-page.json';
import deSite from './locales/de/site.json';
import esCommon from './locales/es/common.json';
import esLanding from './locales/es/landing.json';
import esMenuPage from './locales/es/menu-page.json';
import esSite from './locales/es/site.json';

// Each file owns distinct top-level keys (landing, menuPage, site), so a shallow merge is safe.
const de = { ...deCommon, ...deLanding, ...deMenuPage, ...deSite };
const es = { ...esCommon, ...esLanding, ...esMenuPage, ...esSite };

void i18n.use(initReactI18next).init({
  resources: {
    de: { common: de },
    es: { common: es },
  },
  lng: DEFAULT_LANGUAGE,
  fallbackLng: DEFAULT_LANGUAGE,
  supportedLngs: [...SUPPORTED_LANGUAGES],
  defaultNS: 'common',
  interpolation: { escapeValue: false }, // React ya escapa el contenido.
});

export default i18n;
