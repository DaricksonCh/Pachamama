import { DEFAULT_LANGUAGE, SUPPORTED_LANGUAGES, type Language } from './languages';

/** Locale used to format dates and prices in each language (English is British). */
export const INTL_LOCALES: Record<Language, string> = { de: 'de-DE', es: 'es-ES', en: 'en-GB' };

export type LocalizedTexts = Record<Language, string | null | undefined>;

/**
 * Picks the text of a language. English is optional in the menu: when it is missing the German
 * text is used, and `lang` says so the markup can carry the right `lang` attribute (WCAG 3.1.2).
 */
export function localizedText(
  lang: Language,
  texts: LocalizedTexts,
): { text: string; lang: Language } {
  const own = texts[lang];
  if (lang === 'en' && !own && texts[DEFAULT_LANGUAGE]) {
    return { text: texts[DEFAULT_LANGUAGE], lang: DEFAULT_LANGUAGE };
  }
  return { text: own ?? '', lang };
}

/**
 * Text of an event, where every language is optional: the page language first, then the others
 * (German first). `null` when nobody wrote it in any language.
 */
export function firstLocalizedText(
  lang: Language,
  texts: LocalizedTexts,
): { text: string; lang: Language } | null {
  for (const candidate of [lang, DEFAULT_LANGUAGE, ...SUPPORTED_LANGUAGES]) {
    const text = texts[candidate];
    if (text) return { text, lang: candidate };
  }
  return null;
}
