import { INTL_LOCALES } from '@pachamama/shared';
import { normalizeLanguage } from '@/components/public/use-lang';

/** Regional locale for dates and numbers ("en" → "en-GB", so English is British, not American). */
export const intlLocale = (lang: string): string => INTL_LOCALES[normalizeLanguage(lang)];
