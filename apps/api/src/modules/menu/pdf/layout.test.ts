import type { PublicMenu } from '@pachamama/shared';
import { describe, expect, it } from 'vitest';
import { chunk, PDF_COLUMNS, PDF_TONES, textColorFor, toneFor } from './layout';
import { colors } from './pdf-theme';

type Category = PublicMenu['categories'][number];
type Dish = Category['dishes'][number];

const dish = (
  descriptionDe: string | null,
  descriptionEs: string | null = descriptionDe,
): Dish => ({
  id: 1,
  nameDe: 'Arroz',
  nameEs: 'Arroz',
  nameEn: null,
  descriptionDe,
  descriptionEs,
  descriptionEn: null,
  price: 3,
  diet: null,
  allergens: [],
  image: null,
});

const category = (dishes: Dish[]): Category => ({
  id: 1,
  nameDe: 'Beilagen',
  nameEs: 'Guarniciones',
  nameEn: null,
  descriptionDe: null,
  descriptionEs: null,
  descriptionEn: null,
  dishes,
});

describe('toneFor', () => {
  it('reparte los colores de la manta por turnos', () => {
    expect(toneFor(0)).toBe(PDF_TONES[0]);
    expect(toneFor(3)).toBe(PDF_TONES[3]);
    expect(toneFor(4)).toBe(PDF_TONES[0]);
    expect(toneFor(9)).toBe(PDF_TONES[1]);
  });
});

describe('textColorFor', () => {
  it('sustituye el maíz (sin contraste sobre papel) por ají oscuro', () => {
    expect(textColorFor(PDF_TONES[1])).toBe(colors.ajiDeep);
    expect(textColorFor(PDF_TONES[2])).toBe(colors.chicha);
  });
});

describe('PDF_COLUMNS', () => {
  it('todas las categorías, cortas o largas, van en 2 columnas y en su orden', () => {
    expect(PDF_COLUMNS).toBe(2);
    const sides = category([dish('Reis.'), dish(null), dish('Pommes.')]);
    expect(chunk(sides.dishes, PDF_COLUMNS).map((row) => row.length)).toEqual([2, 1]);
    expect(chunk(sides.dishes, PDF_COLUMNS).flat()).toEqual(sides.dishes);
  });
});

describe('chunk', () => {
  it('reparte en filas y deja la última incompleta', () => {
    expect(chunk([1, 2, 3, 4, 5], 2)).toEqual([[1, 2], [3, 4], [5]]);
    expect(chunk([1, 2, 3], 3)).toEqual([[1, 2, 3]]);
    expect(chunk([], 2)).toEqual([]);
  });
});
