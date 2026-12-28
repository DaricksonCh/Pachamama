import { localizedText } from '@pachamama/shared';
import { useLang } from '@/components/public/use-lang';

type Named = { nameDe: string; nameEs: string; nameEn: string | null };

/** Name of a dish or category in the panel language (German when the English one is missing). */
export function useMenuName() {
  const lang = useLang();
  return (item: Named) =>
    localizedText(lang, { de: item.nameDe, es: item.nameEs, en: item.nameEn }).text;
}
