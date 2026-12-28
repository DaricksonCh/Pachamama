/** Sin mayúsculas ni acentos: "perez" encuentra "Pérez". */
export const normalizeText = (text: string) =>
  text
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase();

/** Si alguno de los textos contiene lo buscado (una búsqueda vacía lo encuentra todo). */
export function matchesText(search: string, ...texts: (string | null | undefined)[]) {
  const needle = normalizeText(search.trim());
  return !needle || texts.some((text) => text && normalizeText(text).includes(needle));
}
