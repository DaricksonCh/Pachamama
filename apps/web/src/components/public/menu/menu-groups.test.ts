import type { PublicMenu } from '@pachamama/shared';
import { describe, expect, it } from 'vitest';
import { buildSections, dishMatches, menuGroup } from './menu-groups';

type Category = PublicMenu['categories'][number];
type Dish = Category['dishes'][number];

const dish = (o: Partial<Dish> = {}): Dish => ({
  id: 1,
  nameDe: 'Ceviche',
  nameEs: 'Ceviche',
  nameEn: null,
  descriptionDe: 'Fisch mit Limette',
  descriptionEs: 'Pescado con limón',
  descriptionEn: null,
  price: 10,
  diet: null,
  allergens: [],
  image: null,
  ...o,
});
const cat = (id: number, nameDe: string, dishes: Dish[] = [dish()]): Category => ({
  id,
  nameDe,
  nameEs: nameDe,
  nameEn: null,
  descriptionDe: null,
  descriptionEs: null,
  descriptionEn: null,
  dishes,
});

describe('menu groups', () => {
  it('puts categories named after drinks in the glass group, the rest in the kitchen', () => {
    expect(menuGroup(cat(1, 'Hauptgerichte'))).toBe('food');
    expect(menuGroup(cat(2, 'Getränke'))).toBe('drinks');
    expect(menuGroup(cat(3, 'Cócteles y bebidas'))).toBe('drinks');
  });

  it('lists food first, then drinks, numbering in that order', () => {
    const sections = buildSections([cat(1, 'Getränke'), cat(2, 'Vorspeisen')], '', 'all');
    expect(sections.map((s) => [s.number, s.category.id, s.group])).toEqual([
      [1, 2, 'food'],
      [2, 1, 'drinks'],
    ]);
    expect(sections[0]!.anchor).toBe('category-2');
  });

  it('matches name or description in either language, ignoring case and accents', () => {
    expect(dishMatches(dish(), 'LIMON', 'all')).toBe(true);
    expect(dishMatches(dish(), 'pescado', 'all')).toBe(true);
    expect(dishMatches(dish(), 'steak', 'all')).toBe(false);
  });

  it('also searches the English texts', () => {
    const translated = dish({ nameEn: 'Classic ceviche', descriptionEn: 'Fish with lime juice' });
    expect(dishMatches(translated, 'classic', 'all')).toBe(true);
    expect(dishMatches(translated, 'lime juice', 'all')).toBe(true);
    expect(dishMatches(dish(), 'lime juice', 'all')).toBe(false);
  });

  it('filters by diet', () => {
    expect(dishMatches(dish({ diet: 'vegan' }), '', 'vegan')).toBe(true);
    expect(dishMatches(dish({ diet: 'vegetarian' }), '', 'vegan')).toBe(false);
    expect(dishMatches(dish(), '', 'vegetarian')).toBe(false);
  });
});
