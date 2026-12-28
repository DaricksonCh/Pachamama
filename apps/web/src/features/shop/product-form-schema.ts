import {
  type AdminProduct,
  CONTENT_UNITS,
  type ContentUnit,
  priceSchema,
  productInputSchema,
  type ProductUpdate,
} from '@pachamama/shared';
import { z } from 'zod';

const REQUIRED = 'validation.required';

/**
 * Cantidad del envase como texto: "750", "0,75" o vacío (sin dato). "1.000" se rechaza a
 * propósito: en alemán son mil y en inglés uno.
 */
const contentAmount = z
  .string()
  .trim()
  .transform((text, ctx) => {
    if (text === '') return null;
    const value = Number(text.replace(',', '.'));
    if (/^\d{1,5}(,\d{1,3}|\.\d{1,2})?$/.test(text) && value > 0) return value;
    ctx.issues.push({ code: 'custom', message: 'validation.content', input: text });
    return z.NEVER;
  });

/** Schema del formulario: el de la API adaptado a los controles, más la foto. */
export const productFormSchema = productInputSchema.omit({ content: true }).extend({
  categoryId: z.coerce.number().int().positive({ error: REQUIRED }),
  price: z
    .string()
    .trim()
    .min(1, { error: REQUIRED })
    .transform((text, ctx) => {
      const parsed = priceSchema.safeParse(text);
      if (parsed.success) return parsed.data;
      ctx.issues.push({ code: 'custom', message: 'validation.price', input: text });
      return z.NEVER;
    }),
  contentAmount,
  contentUnit: z.enum(CONTENT_UNITS),
  image: z.custom<File | null>(),
  removeImage: z.boolean(),
});

export type ProductFormOutput = z.output<typeof productFormSchema>;

/** Valores de los controles (texto donde hay un campo de texto). */
export type ProductFormValues = Omit<
  ProductFormOutput,
  | 'categoryId'
  | 'price'
  | 'contentAmount'
  | 'nameEn'
  | 'descriptionDe'
  | 'descriptionEs'
  | 'descriptionEn'
> &
  Record<
    | 'categoryId'
    | 'price'
    | 'contentAmount'
    | 'nameEn'
    | 'descriptionDe'
    | 'descriptionEs'
    | 'descriptionEn',
    string
  >;

export function productDefaults(product?: AdminProduct, categoryId?: number): ProductFormValues {
  const category = product?.categoryId ?? categoryId;
  const unit: ContentUnit = product?.content?.unit ?? 'g';
  return {
    categoryId: category === undefined ? '' : String(category),
    nameDe: product?.nameDe ?? '',
    nameEs: product?.nameEs ?? '',
    nameEn: product?.nameEn ?? '',
    descriptionDe: product?.descriptionDe ?? '',
    descriptionEs: product?.descriptionEs ?? '',
    descriptionEn: product?.descriptionEn ?? '',
    price: product ? product.price.toFixed(2).replace('.', ',') : '',
    contentAmount: product?.content ? String(product.content.amount).replace('.', ',') : '',
    contentUnit: unit,
    allergens: product?.allergens ?? [],
    containsAlcohol: product?.containsAlcohol ?? false,
    isAvailable: product?.isAvailable ?? true,
    status: product?.status ?? 'visible',
    isProvisional: product?.isProvisional ?? false,
    image: null,
    removeImage: false,
  };
}

/**
 * Solo lo que cambia respecto al producto cargado: así guardar otra cosa no deshace un «agotado»
 * o un «oculto» que alguien marcó mientras el formulario estaba abierto.
 */
export function changedFields(product: AdminProduct, data: ProductUpdate): ProductUpdate {
  return Object.fromEntries(
    Object.entries(data).filter(
      ([key, value]) =>
        JSON.stringify(value) !== JSON.stringify(product[key as keyof AdminProduct]),
    ),
  );
}

/** Separa la foto y vuelve a juntar cantidad y unidad como las espera la API. */
export function toProductInput({
  contentAmount: amount,
  contentUnit: unit,
  image,
  removeImage,
  ...rest
}: ProductFormOutput) {
  return {
    data: { ...rest, content: amount === null ? null : { amount, unit } },
    image,
    removeImage,
  };
}
