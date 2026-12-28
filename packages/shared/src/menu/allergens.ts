import type { Language } from '../i18n/languages';

/** Los 14 alérgenos de declaración obligatoria (Reglamento UE 1169/2011), letras A–N. */
export const ALLERGEN_CODES = [
  'A',
  'B',
  'C',
  'D',
  'E',
  'F',
  'G',
  'H',
  'I',
  'J',
  'K',
  'L',
  'M',
  'N',
] as const;
export type AllergenCode = (typeof ALLERGEN_CODES)[number];

export const ALLERGENS: Record<AllergenCode, Record<Language, string>> = {
  A: { de: 'Glutenhaltiges Getreide', es: 'Cereales con gluten', en: 'Cereals containing gluten' },
  B: { de: 'Krebstiere', es: 'Crustáceos', en: 'Crustaceans' },
  C: { de: 'Eier', es: 'Huevos', en: 'Eggs' },
  D: { de: 'Fisch', es: 'Pescado', en: 'Fish' },
  E: { de: 'Erdnüsse', es: 'Cacahuetes', en: 'Peanuts' },
  F: { de: 'Soja', es: 'Soja', en: 'Soya' },
  G: { de: 'Milch und Laktose', es: 'Leche y lactosa', en: 'Milk and lactose' },
  H: { de: 'Schalenfrüchte (Nüsse)', es: 'Frutos de cáscara', en: 'Tree nuts' },
  I: { de: 'Sellerie', es: 'Apio', en: 'Celery' },
  J: { de: 'Senf', es: 'Mostaza', en: 'Mustard' },
  K: { de: 'Sesam', es: 'Sésamo', en: 'Sesame' },
  L: {
    de: 'Schwefeldioxid und Sulfite',
    es: 'Dióxido de azufre y sulfitos',
    en: 'Sulphur dioxide and sulphites',
  },
  M: { de: 'Lupinen', es: 'Altramuces', en: 'Lupin' },
  N: { de: 'Weichtiere', es: 'Moluscos', en: 'Molluscs' },
};
