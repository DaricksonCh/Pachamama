import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CART_KEY, clearCart, removeFromCart, setCartQuantity, useCart } from './cart';

const DAY = 24 * 60 * 60 * 1000;
const stored = () => JSON.parse(localStorage.getItem(CART_KEY) ?? 'null') as unknown;

/** What another tab (or an earlier visit) left in the storage. */
function storeFromOutside(value: string | null) {
  if (value === null) localStorage.removeItem(CART_KEY);
  else localStorage.setItem(CART_KEY, value);
  act(() => void window.dispatchEvent(new StorageEvent('storage', { key: CART_KEY })));
}
const cart = (updatedAt: number, items: object[] = [{ id: 3, quantity: 2 }]) =>
  JSON.stringify({ v: 1, updatedAt, items });

beforeEach(() => storeFromOutside(null));
afterEach(() => clearCart());

describe('cart', () => {
  it('writes nothing until the first product and deletes the key when it is empty again', () => {
    const { result } = renderHook(() => useCart());
    expect(result.current).toEqual([]);
    expect(stored()).toBeNull();
    act(() => setCartQuantity(3, 1));
    // Only ids and quantities: no names, prices or personal data.
    expect(stored()).toEqual({
      v: 1,
      updatedAt: expect.any(Number),
      items: [{ id: 3, quantity: 1 }],
    });
    act(() => setCartQuantity(3, 0));
    expect(stored()).toBeNull();
  });

  it('caps the quantity at 20 and removes several products at once', () => {
    const { result } = renderHook(() => useCart());
    act(() => {
      setCartQuantity(1, 99);
      setCartQuantity(2, 1);
      setCartQuantity(3, 1);
    });
    expect(result.current[0]).toEqual({ id: 1, quantity: 20 });
    act(() => removeFromCart([1, 3]));
    expect(result.current).toEqual([{ id: 2, quantity: 1 }]);
  });

  it('follows the changes made in another tab', () => {
    const { result } = renderHook(() => useCart());
    storeFromOutside(cart(Date.now()));
    expect(result.current).toEqual([{ id: 3, quantity: 2 }]);
  });

  it.each([
    ['older than 30 days', cart(Date.now() - 31 * DAY)],
    ['tampered quantity', cart(Date.now(), [{ id: 3, quantity: 9999 }])],
    ['another shape', '{"items":"x"}'],
  ])('ignores and deletes a cart that is not valid: %s', (_name, value) => {
    const { result } = renderHook(() => useCart());
    storeFromOutside(value);
    expect(result.current).toEqual([]);
    expect(stored()).toBeNull();
  });

  it('keeps working in memory when the browser blocks the storage', () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('blocked');
    });
    const { result } = renderHook(() => useCart());
    act(() => setCartQuantity(5, 2));
    expect(result.current).toEqual([{ id: 5, quantity: 2 }]);
  });
});
