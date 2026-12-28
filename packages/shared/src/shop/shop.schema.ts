import { z } from 'zod';
import { ALLERGEN_CODES } from '../menu/allergens';
import { categoryInputSchema, dishInputSchema } from '../menu/menu.schema';

/** Shop catalogue (ADR 0022): products only. Carts live in the browser, orders in WhatsApp. */
export const SHOP_STATUSES = ['visible', 'hidden'] as const;
export type ShopStatus = (typeof SHOP_STATUSES)[number];

export const CONTENT_UNITS = ['g', 'kg', 'ml', 'l', 'piece'] as const;
export type ContentUnit = (typeof CONTENT_UNITS)[number];

/** Most units of one product in a cart: keeps the WhatsApp message (a URL) short and sane. */
export const MAX_CART_QUANTITY = 20;

const contentSchema = z.object({
  /** Up to 3 decimals, as stored (DECIMAL(8,3)). */
  amount: z
    .number({ error: 'validation.content' })
    .positive({ error: 'validation.content' })
    .max(99_999, { error: 'validation.content' })
    .refine((n) => Math.abs(n * 1000 - Math.round(n * 1000)) < 1e-6, {
      error: 'validation.content',
    }),
  unit: z.enum(CONTENT_UNITS, { error: 'validation.required' }),
});
export type ProductContent = z.infer<typeof contentSchema>;

export const shopCategoryInputSchema = categoryInputSchema.pick({
  nameDe: true,
  nameEs: true,
  nameEn: true,
  status: true,
});
export type ShopCategoryInput = z.infer<typeof shopCategoryInputSchema>;
export const shopCategoryUpdateSchema = shopCategoryInputSchema.partial();
export type ShopCategoryUpdate = z.infer<typeof shopCategoryUpdateSchema>;

export const productInputSchema = dishInputSchema
  .pick({
    categoryId: true,
    nameDe: true,
    nameEs: true,
    nameEn: true,
    descriptionDe: true,
    descriptionEs: true,
    descriptionEn: true,
    price: true,
    allergens: true,
    status: true,
    isProvisional: true,
  })
  .extend({
    content: contentSchema.nullable(),
    /** Shows the minimum-age notice (§ 9 JuSchG). */
    containsAlcohol: z.boolean(),
    /** Off = "sold out": still shown, cannot be added to the cart. */
    isAvailable: z.boolean(),
  });
export type ProductInput = z.infer<typeof productInputSchema>;
export const productUpdateSchema = productInputSchema.partial();
export type ProductUpdate = z.infer<typeof productUpdateSchema>;

/* ---------- API responses ---------- */

const imageUrls = z.object({ w400: z.string(), w800: z.string(), w1600: z.string() });
const nullableText = z.string().nullable();
const names = { nameDe: z.string(), nameEs: z.string(), nameEn: nullableText };

const publicProductSchema = z.object({
  id: z.number().int(),
  ...names,
  descriptionDe: nullableText,
  descriptionEs: nullableText,
  descriptionEn: nullableText,
  price: z.number(),
  content: z.object({ amount: z.number(), unit: z.enum(CONTENT_UNITS) }).nullable(),
  allergens: z.array(z.enum(ALLERGEN_CODES)),
  containsAlcohol: z.boolean(),
  isAvailable: z.boolean(),
  image: imageUrls.nullable(),
});
export type PublicProduct = z.infer<typeof publicProductSchema>;

export const publicShopSchema = z.object({
  categories: z.array(
    z.object({ id: z.number().int(), ...names, products: z.array(publicProductSchema) }),
  ),
});
export type PublicShop = z.infer<typeof publicShopSchema>;

export const adminShopCategorySchema = z.object({
  id: z.number().int(),
  ...names,
  status: z.enum(SHOP_STATUSES),
  productCount: z.number().int(),
});
export type AdminShopCategory = z.infer<typeof adminShopCategorySchema>;

export const adminProductSchema = publicProductSchema.extend({
  categoryId: z.number().int(),
  status: z.enum(SHOP_STATUSES),
  isProvisional: z.boolean(),
});
export type AdminProduct = z.infer<typeof adminProductSchema>;

/**
 * Price per kilo or litre (Grundpreis, § 4 PAngV) of a product sold by weight or volume.
 * `null` for pieces, for products without content, and when it equals the price itself.
 */
export function basePrice(
  price: number,
  content: ProductContent | null,
): { price: number; unit: 'kg' | 'l' } | null {
  if (!content || content.unit === 'piece') return null;
  const small = content.unit === 'g' || content.unit === 'ml';
  const amount = small ? content.amount / 1000 : content.amount;
  if (amount === 1) return null;
  const unit = content.unit === 'g' || content.unit === 'kg' ? 'kg' : 'l';
  return { price: Math.round((price / amount) * 100) / 100, unit };
}

/** Values of `state` in the product list: a status or something that needs attention. */
export const PRODUCT_LIST_STATES = [
  ...SHOP_STATUSES,
  'soldOut',
  'provisional',
  'withoutImage',
] as const;

/** Query of GET /admin/shop/products. */
export const productListQuerySchema = z.object({
  categoryId: z.coerce.number().int().positive().optional(),
  state: z.enum(PRODUCT_LIST_STATES).optional(),
  q: z.string().trim().max(120).optional(),
});
export type ProductListQuery = z.infer<typeof productListQuerySchema>;
export type ProductListState = NonNullable<ProductListQuery['state']>;
