import { randomUUID } from 'node:crypto';
import {
  type AdminProduct,
  type AdminShopCategory,
  ALLERGEN_CODES,
  type AllergenCode,
  type PageQuery,
  type ProductInput,
  type ProductListQuery,
  type ProductUpdate,
  type PublicProduct,
  type PublicShop,
  type ShopCategoryInput,
  type ShopCategoryUpdate,
} from '@pachamama/shared';
import { AppError } from '../../lib/app-error';
import { mapPage } from '../../lib/fetch-page';
import { processImage } from '../../lib/images/image-processor';
import type { ImageStorage } from '../../lib/images/image-storage';
import { logger } from '../../lib/logger';
import type { ProductPatch, ProductRow, ShopRepository } from './shop.repository';

const allergenSet = new Set<string>(ALLERGEN_CODES);
const notFound = (what: string) => new AppError(404, 'NOT_FOUND', `${what} not found`);

/** Lo único que el personal (staff) puede cambiar de un producto. */
const STAFF_FIELDS = new Set(['status', 'isAvailable']);

function imageUrls(key: string) {
  const url = (w: number) => `/uploads/shop/${key}-${w}.webp`;
  return { w400: url(400), w800: url(800), w1600: url(1600) };
}

function toPublicProduct(row: ProductRow): PublicProduct {
  return {
    id: row.id,
    nameDe: row.nameDe,
    nameEs: row.nameEs,
    nameEn: row.nameEn,
    descriptionDe: row.descriptionDe,
    descriptionEs: row.descriptionEs,
    descriptionEn: row.descriptionEn,
    price: Number(row.price),
    content:
      row.contentAmount !== null && row.contentUnit !== null
        ? { amount: Number(row.contentAmount), unit: row.contentUnit }
        : null,
    allergens: row.allergens.split(',').filter((c): c is AllergenCode => allergenSet.has(c)),
    containsAlcohol: Boolean(row.containsAlcohol),
    isAvailable: Boolean(row.isAvailable),
    image: row.imageKey ? imageUrls(row.imageKey) : null,
  };
}

function toAdminProduct(row: ProductRow): AdminProduct {
  return {
    ...toPublicProduct(row),
    categoryId: row.categoryId,
    status: row.status,
    isProvisional: Boolean(row.isProvisional),
  };
}

function toAdminCategory(
  row: NonNullable<Awaited<ReturnType<ShopRepository['getCategory']>>>,
): AdminShopCategory {
  return {
    id: row.id,
    nameDe: row.nameDe,
    nameEs: row.nameEs,
    nameEn: row.nameEn,
    status: row.status,
    productCount: Number(row.productCount ?? 0),
  };
}

function defined<T extends object>(values: T): T {
  return Object.fromEntries(Object.entries(values).filter(([, v]) => v !== undefined)) as T;
}

/** Convierte un cambio validado a columnas de la BD (solo las claves presentes). */
function toColumns({ price, allergens, content, ...rest }: ProductUpdate): ProductPatch {
  return defined({
    ...rest,
    price: price?.toFixed(2),
    allergens: allergens?.join(','),
    contentAmount: content === undefined ? undefined : (content?.amount.toFixed(3) ?? null),
    contentUnit: content === undefined ? undefined : (content?.unit ?? null),
  });
}

export function createShopService(repo: ShopRepository, storage: ImageStorage) {
  async function requireCategory(id: number) {
    const row = await repo.getCategory(id);
    if (!row) throw notFound('Category');
    return row;
  }

  async function requireProduct(id: number) {
    const row = await repo.getProduct(id);
    if (!row) throw notFound('Product');
    return row;
  }

  async function assertCategoryExists(id: number) {
    if (await repo.getCategory(id)) return;
    throw new AppError(400, 'INVALID_CATEGORY', 'Category does not exist', {
      categoryId: ['validation.invalidCategory'],
    });
  }

  /** La BD ya está al día: un fallo aquí solo deja un archivo huérfano. */
  async function removeQuietly(key: string) {
    try {
      await storage.remove(key);
    } catch (err) {
      logger.warn({ err, key }, 'Could not remove product image files');
    }
  }

  async function reorder(table: 'shopCategories' | 'shopProducts', ids: number[]) {
    if (!(await repo.setOrder(table, ids))) {
      throw new AppError(400, 'INVALID_ORDER', 'Unknown id in order list');
    }
  }

  return {
    /** Categorías visibles con algún producto visible; los agotados también salen. */
    async publicShop(): Promise<PublicShop> {
      const [categories, { data: products }] = await Promise.all([
        repo.listCategories(),
        repo.listProducts(),
      ]);
      return {
        categories: categories
          .filter((c) => c.status === 'visible')
          .map(({ id, nameDe, nameEs, nameEn }) => ({
            id,
            nameDe,
            nameEs,
            nameEn,
            products: products
              .filter((p) => p.categoryId === id && p.status === 'visible')
              .map(toPublicProduct),
          }))
          .filter((c) => c.products.length > 0),
      };
    },

    async listCategories() {
      return (await repo.listCategories()).map(toAdminCategory);
    },

    async getCategory(id: number) {
      return toAdminCategory(await requireCategory(id));
    },

    async createCategory(input: ShopCategoryInput) {
      const id = await repo.insertCategory({ ...input, nameEn: input.nameEn ?? null });
      return toAdminCategory(await requireCategory(id));
    },

    async updateCategory(id: number, patch: ShopCategoryUpdate) {
      await requireCategory(id);
      await repo.updateCategory(id, defined(patch));
      return toAdminCategory(await requireCategory(id));
    },

    async removeCategory(id: number) {
      await requireCategory(id);
      if (!(await repo.deleteEmptyCategory(id))) {
        throw new AppError(409, 'CATEGORY_HAS_PRODUCTS', 'Move or delete its products first');
      }
    },

    reorderCategories: (ids: number[]) => reorder('shopCategories', ids),

    async listProducts(filters: ProductListQuery = {}, page?: PageQuery) {
      return mapPage(await repo.listProducts(filters, page), toAdminProduct);
    },

    async getProduct(id: number) {
      return toAdminProduct(await requireProduct(id));
    },

    async createProduct(input: ProductInput) {
      await assertCategoryExists(input.categoryId);
      const { price, allergens, content, ...rest } = input;
      const id = await repo.insertProduct({
        ...rest,
        nameEn: rest.nameEn ?? null,
        descriptionDe: rest.descriptionDe ?? null,
        descriptionEs: rest.descriptionEs ?? null,
        descriptionEn: rest.descriptionEn ?? null,
        price: price.toFixed(2),
        allergens: allergens.join(','),
        contentAmount: content?.amount.toFixed(3) ?? null,
        contentUnit: content?.unit ?? null,
        imageKey: null,
      });
      return toAdminProduct(await requireProduct(id));
    },

    /** El personal solo marca visible/oculto y disponible/agotado; otra cosa → 403. */
    async updateProduct(id: number, patch: ProductUpdate, role: string | null | undefined) {
      const values = defined(patch);
      if (role !== 'admin' && !Object.keys(values).every((key) => STAFF_FIELDS.has(key))) {
        throw new AppError(403, 'FORBIDDEN', 'Insufficient permissions');
      }
      await requireProduct(id);
      if (values.categoryId !== undefined) await assertCategoryExists(values.categoryId);
      await repo.updateProduct(id, toColumns(values));
      return toAdminProduct(await requireProduct(id));
    },

    /** Guarda la foto, actualiza la BD y borra la anterior. */
    async setProductImage(id: number, buffer: Buffer) {
      const current = await requireProduct(id);
      const variants = await processImage(buffer);
      const key = randomUUID();
      try {
        await storage.save(key, variants);
        await repo.updateProduct(id, { imageKey: key });
      } catch (err) {
        await removeQuietly(key);
        throw err;
      }
      if (current.imageKey) await removeQuietly(current.imageKey);
      return toAdminProduct(await requireProduct(id));
    },

    async removeProductImage(id: number) {
      const current = await requireProduct(id);
      await repo.updateProduct(id, { imageKey: null });
      if (current.imageKey) await removeQuietly(current.imageKey);
      return toAdminProduct(await requireProduct(id));
    },

    async removeProduct(id: number) {
      const current = await requireProduct(id);
      await repo.deleteProduct(id);
      if (current.imageKey) await removeQuietly(current.imageKey);
    },

    reorderProducts: (ids: number[]) => reorder('shopProducts', ids),
  };
}

export type ShopService = ReturnType<typeof createShopService>;
