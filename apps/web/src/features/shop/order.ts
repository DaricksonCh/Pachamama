import {
  type Language,
  localizedText,
  type PublicProduct,
  type PublicShop,
  RESTAURANT_INFO,
} from '@pachamama/shared';
import type { TFunction } from 'i18next';
import { formatPrice } from '@/features/menu/price-format';
import type { CartItem } from './cart';

export interface OrderLine {
  product: PublicProduct;
  quantity: number;
  /** Line price in cents: sums of euros drift (0.1 + 0.2). */
  cents: number;
}

export interface Order {
  lines: OrderLine[];
  count: number;
  /** Euros. */
  total: number;
  /** In the cart but sold out or no longer in the shop: never part of the message. */
  unavailable: { id: number; product: PublicProduct | null }[];
}

export const productName = (lang: Language, product: PublicProduct) =>
  localizedText(lang, { de: product.nameDe, es: product.nameEs, en: product.nameEn });

/** Joins the stored ids with the live catalogue. */
export function buildOrder(shop: PublicShop, items: readonly CartItem[]): Order {
  const products = new Map(shop.categories.flatMap((c) => c.products).map((p) => [p.id, p]));
  const lines: OrderLine[] = [];
  const unavailable: Order['unavailable'] = [];
  for (const { id, quantity } of items) {
    const product = products.get(id);
    if (product?.isAvailable) {
      lines.push({ product, quantity, cents: Math.round(product.price * 100) * quantity });
    } else unavailable.push({ id, product: product ?? null });
  }
  return {
    lines,
    unavailable,
    count: lines.reduce((sum, line) => sum + line.quantity, 0),
    total: lines.reduce((sum, line) => sum + line.cents, 0) / 100,
  };
}

/** Link that opens WhatsApp with the order written, in the visitor's language. */
export function whatsappOrderUrl(order: Order, lang: Language, t: TFunction): string {
  const text = [
    t('shop.message.greeting'),
    '',
    ...order.lines.map(
      ({ product, quantity, cents }) =>
        `• ${quantity} × ${productName(lang, product).text}: ${formatPrice(lang, cents / 100)}`,
    ),
    '',
    t('shop.message.total', { total: formatPrice(lang, order.total) }),
  ].join('\n');
  const phone = RESTAURANT_INFO.phone.e164.replace('+', '');
  return `https://wa.me/${phone}?text=${encodeURIComponent(text)}`;
}
