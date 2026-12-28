import { localizedText, type Language } from '@pachamama/shared';

/**
 * Text of the menu in the page language. When the English text is missing it shows the German one
 * inside a `lang="de"` span, so screen readers pronounce it correctly (WCAG 3.1.2).
 */
export function Localized({
  lang,
  de,
  es,
  en,
}: {
  lang: Language;
  de: string | null;
  es: string | null;
  en: string | null;
}) {
  const result = localizedText(lang, { de, es, en });
  return result.lang === lang ? result.text : <span lang={result.lang}>{result.text}</span>;
}
