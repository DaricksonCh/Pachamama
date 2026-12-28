import { describe, expect, it } from 'vitest';
import { basePrice, productInputSchema, productUpdateSchema } from './shop.schema';

const product = {
  categoryId: 1,
  nameDe: 'Wein',
  nameEs: 'Vino',
  nameEn: '',
  descriptionDe: '',
  price: '12,50',
  content: { amount: 750, unit: 'ml' },
  allergens: ['L'],
  containsAlcohol: true,
  isAvailable: true,
  status: 'visible',
  isProvisional: false,
};

describe('productInputSchema', () => {
  it('accepts a comma price and turns empty optional texts into null', () => {
    expect(productInputSchema.parse(product)).toMatchObject({
      price: 12.5,
      nameEn: null,
      descriptionDe: null,
    });
  });

  it.each([
    { amount: 0, unit: 'ml' },
    { amount: 1.2345, unit: 'kg' },
    { amount: 5, unit: 'oz' },
    { amount: 5 },
  ])('rejects the content %j', (content) => {
    expect(productInputSchema.safeParse({ ...product, content }).success).toBe(false);
  });

  it('a partial update keeps only what was sent', () => {
    expect(productUpdateSchema.parse({ isAvailable: false })).toEqual({ isAvailable: false });
  });
});

describe('basePrice', () => {
  it.each([
    [12.5, { amount: 750, unit: 'ml' }, { price: 16.67, unit: 'l' }],
    [6.5, { amount: 500, unit: 'g' }, { price: 13, unit: 'kg' }],
    [30, { amount: 2, unit: 'kg' }, { price: 15, unit: 'kg' }],
    [9, { amount: 1000, unit: 'ml' }, null],
    [7.5, { amount: 6, unit: 'piece' }, null],
    [5, null, null],
  ] as const)('%s with %j', (price, content, expected) => {
    expect(basePrice(price, content)).toEqual(expected);
  });
});
