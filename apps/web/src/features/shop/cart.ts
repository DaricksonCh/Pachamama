import { MAX_CART_QUANTITY } from '@pachamama/shared';
import { useSyncExternalStore } from 'react';
import { z } from 'zod';

/**
 * Shop cart (ADR 0022): only product ids and quantities, only in this browser. Names and prices
 * always come from the API. The key is written when the first product is added, removed when the
 * cart is empty and ignored after 30 days without changes (docs/security-privacy.md).
 */
export const CART_KEY = 'pachamama.cart';
const MAX_AGE_MS = 30 * 24 * 60 * 60 * 1000;

const cartSchema = z.object({
  v: z.literal(1),
  updatedAt: z.number(),
  items: z
    .array(
      z.object({
        id: z.number().int().positive(),
        quantity: z.number().int().min(1).max(MAX_CART_QUANTITY),
      }),
    )
    .max(200),
});
export type CartItem = z.infer<typeof cartSchema>['items'][number];

const EMPTY: readonly CartItem[] = [];
const listeners = new Set<() => void>();
let current: readonly CartItem[] | null = null;

/** Reads the stored cart; anything broken, foreign or too old counts as empty and is deleted. */
function load(): readonly CartItem[] {
  try {
    const raw = localStorage.getItem(CART_KEY);
    if (raw === null) return EMPTY;
    const parsed = cartSchema.safeParse(JSON.parse(raw));
    if (parsed.success && Date.now() - parsed.data.updatedAt < MAX_AGE_MS) return parsed.data.items;
    localStorage.removeItem(CART_KEY);
  } catch {
    // Storage blocked or not JSON: start empty.
  }
  return EMPTY;
}

const getSnapshot = () => (current ??= load());

function commit(items: readonly CartItem[]) {
  current = items;
  try {
    if (items.length === 0) localStorage.removeItem(CART_KEY);
    else localStorage.setItem(CART_KEY, JSON.stringify({ v: 1, updatedAt: Date.now(), items }));
  } catch {
    // Storage blocked or full: the cart lives in memory until the page is closed.
  }
  for (const listener of listeners) listener();
}

/** Another tab changed the cart (`key` is null when the whole storage was cleared). */
function onStorage(event: StorageEvent) {
  if (event.key !== CART_KEY && event.key !== null) return;
  current = null;
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => void listeners.delete(listener);
}

// Always on: the cart may change in another tab while this one shows a page without it.
window.addEventListener('storage', onStorage);

/** Sets how many units of a product are in the cart; 0 takes it out. */
export function setCartQuantity(id: number, quantity: number) {
  const next = Math.min(MAX_CART_QUANTITY, Math.max(0, Math.trunc(quantity)));
  const items = getSnapshot();
  if (next === 0) commit(items.filter((item) => item.id !== id));
  else if (items.some((item) => item.id === id)) {
    commit(items.map((item) => (item.id === id ? { id, quantity: next } : item)));
  } else commit([...items, { id, quantity: next }]);
}

export function removeFromCart(ids: readonly number[]) {
  commit(getSnapshot().filter((item) => !ids.includes(item.id)));
}

export function clearCart() {
  commit(EMPTY);
}

export function useCart() {
  return useSyncExternalStore(subscribe, getSnapshot);
}
