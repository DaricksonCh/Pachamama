/** Escapa % _ \ para usar texto del usuario dentro de un LIKE como texto literal. */
export function escapeLike(text: string) {
  return text.replace(/[\\%_]/g, (c) => `\\${c}`);
}

/** Patrón LIKE «contiene este texto». */
export const contains = (text: string) => `%${escapeLike(text)}%`;
