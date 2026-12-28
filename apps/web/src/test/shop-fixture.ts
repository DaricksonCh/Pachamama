import type { PublicProduct, PublicShop } from '@pachamama/shared';

export function makeProduct(extra: Partial<PublicProduct> = {}): PublicProduct {
  return {
    id: 1,
    nameDe: 'Unser Wein',
    nameEs: 'Nuestro vino',
    nameEn: null,
    descriptionDe: null,
    descriptionEs: null,
    descriptionEn: null,
    price: 12.5,
    content: { amount: 750, unit: 'ml' },
    allergens: ['L'],
    containsAlcohol: true,
    isAvailable: true,
    image: null,
    ...extra,
  };
}

export const alfajores = makeProduct({
  id: 2,
  nameDe: 'Alfajores',
  nameEs: 'Alfajores',
  price: 0.1,
  content: { amount: 6, unit: 'piece' },
  allergens: [],
  containsAlcohol: false,
});

export const makeShop = (products: PublicProduct[] = [makeProduct(), alfajores]): PublicShop => ({
  categories: [{ id: 9, nameDe: 'Getränke', nameEs: 'Bebidas', nameEn: null, products }],
});
