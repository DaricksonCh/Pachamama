import { describe, expect, it } from 'vitest';
import { formatPrice } from './price-format';

describe('formatPrice', () => {
  it.each([
    ['de', '12,90 €'],
    ['es', '12,90 €'],
    ['en', '€12.90'],
  ] as const)('%s → %s', (lang, expected) => {
    expect(formatPrice(lang, 12.9).replace(/\s/g, ' ')).toBe(expected);
  });
});
