import { describe, expect, it } from 'vitest';
import i18n from '@/i18n';
import { alfajores, makeProduct, makeShop } from '@/test/shop-fixture';
import { buildOrder, whatsappOrderUrl } from './order';

describe('buildOrder', () => {
  it('adds up in cents and leaves out what is sold out or gone', () => {
    const shop = makeShop([makeProduct({ isAvailable: false }), alfajores]);
    const order = buildOrder(shop, [
      { id: 1, quantity: 2 },
      { id: 2, quantity: 3 },
      { id: 77, quantity: 1 },
    ]);
    expect(order).toMatchObject({ count: 3, total: 0.3 });
    expect(order.unavailable.map(({ id, product }) => [id, product?.nameDe])).toEqual([
      [1, 'Unser Wein'],
      [77, undefined],
    ]);
  });
});

describe('whatsappOrderUrl', () => {
  it('writes the order in the language of the page to the restaurant number', () => {
    const shop = makeShop([makeProduct({ nameEs: 'Vino & más #1' }), alfajores]);
    const order = buildOrder(shop, [
      { id: 1, quantity: 2 },
      { id: 2, quantity: 1 },
    ]);
    const url = new URL(whatsappOrderUrl(order, 'es', i18n.getFixedT('es')));
    expect(url.origin + url.pathname).toBe('https://wa.me/4915214982818');
    // Nothing in a product name can add parameters to the link.
    expect([...url.searchParams.keys()]).toEqual(['text']);
    expect(url.searchParams.get('text')!.replaceAll('\u00a0', ' ')).toBe(
      [
        '¡Hola, Pachamama! Quiero pedir para recoger:',
        '',
        '• 2 × Vino & más #1: 25,00 €',
        '• 1 × Alfajores: 0,10 €',
        '',
        'Total orientativo: 25,10 €',
      ].join('\n'),
    );
  });
});
