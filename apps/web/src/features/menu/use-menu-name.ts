import { localizedText } from '@pachamama/shared';
import { useLang } from '@/components/public/use-lang';

type Named = { nameDe: string; nameEs: string; nameEn: string | null };

function useLocalizedName() {
  const lang = useLang();
  return (item: Named) =>
    localizedText(lang, { de: item.nameDe, es: item.nameEs, en: item.nameEn });
}

/** Name of a dish or category in the panel language (German when the English one is missing). */
export function useMenuName() {
  const localized = useLocalizedName();
  return (item: Named) => localized(item).text;
}

/** `lang` of the element that shows `useMenuName`: German fallbacks are read as German (WCAG 3.1.2). */
export function useMenuNameLang() {
  const localized = useLocalizedName();
  return (item: Named) => localized(item).lang;
}
