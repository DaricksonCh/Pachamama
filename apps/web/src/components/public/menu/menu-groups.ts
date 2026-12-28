import type { Language, PublicMenu } from '@pachamama/shared';

export type MenuCategory = PublicMenu['categories'][number];
export type MenuDish = MenuCategory['dishes'][number];
export type MenuGroup = 'food' | 'drinks';
export type DietFilter = 'all' | 'vegan' | 'vegetarian';

/** Id of a category section (link target of the side menu). */
const categoryAnchor = (id: number) => `category-${id}`;

/** Id of the allergen legend block (last link of the side menu). */
export const ALLERGENS_ANCHOR = 'menu-allergens';

/**
 * The database does not separate food from drinks, so a category counts as "in the glass" when
 * its name says so. Anything else is food. New drink categories made in /admin are picked up
 * as long as their name contains one of these words.
 */
const DRINK_WORDS =
  /getränk|bebida|\bbier|cerveza|\bwein|vino|cocktail|\bsaft|säfte|jugo|limonad|chicha|pisco|kaffee|café|\btee\b|\bté\b|softdrink|wasser|agua|spirituos|licor|schnaps/i;

export function menuGroup(category: MenuCategory): MenuGroup {
  return DRINK_WORDS.test(`${category.nameDe} ${category.nameEs}`) ? 'drinks' : 'food';
}

/** Food first, then drinks; the admin order is kept inside each group. */
export function orderCategories(categories: MenuCategory[]): MenuCategory[] {
  return [
    ...categories.filter((c) => menuGroup(c) === 'food'),
    ...categories.filter((c) => menuGroup(c) === 'drinks'),
  ];
}

const norm = (text: string) => text.toLocaleLowerCase().normalize('NFD').replace(/\p{M}/gu, '');

/** Does the dish match the diet filter and the search text (name or description, either language)? */
export function dishMatches(dish: MenuDish, query: string, diet: DietFilter): boolean {
  if (diet !== 'all' && dish.diet !== diet) return false;
  const needle = norm(query.trim());
  if (!needle) return true;
  const haystack = norm(
    [dish.nameDe, dish.nameEs, dish.descriptionDe ?? '', dish.descriptionEs ?? ''].join(' '),
  );
  return haystack.includes(needle);
}

export type MenuSectionData = {
  category: MenuCategory;
  /** Position in the whole menu (01, 02 …), unaffected by filters. */
  number: number;
  group: MenuGroup;
  anchor: string;
  dishes: MenuDish[];
};

export function buildSections(
  categories: MenuCategory[],
  query: string,
  diet: DietFilter,
): MenuSectionData[] {
  return orderCategories(categories).map((category, index) => ({
    category,
    number: index + 1,
    group: menuGroup(category),
    anchor: categoryAnchor(category.id),
    dishes: category.dishes.filter((dish) => dishMatches(dish, query, diet)),
  }));
}

export const pickText = (lang: Language, de: string, es: string) => (lang === 'de' ? de : es);

/** Ids of every block the side menu links to, in page order (feed them to useScrollSpy). */
export const navIds = (sections: MenuSectionData[], showAllergens: boolean) => [
  ...sections.map((s) => s.anchor),
  ...(showAllergens ? [ALLERGENS_ANCHOR] : []),
];
