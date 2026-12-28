import type { PageQuery, ProductListQuery, ShopGaps } from '@pachamama/shared';
import { type Insertable, type Kysely, type Selectable, sql, type Updateable } from 'kysely';
import { withDeadlockRetry } from '../../db/retry-deadlock';
import { fetchPage, type Page } from '../../lib/fetch-page';
import { contains } from '../../lib/like';
import type { Database, ShopCategoriesTable, ShopProductsTable } from '../../db/types';

export type ShopCategoryRow = Selectable<ShopCategoriesTable>;
export type ProductRow = Selectable<ShopProductsTable>;
export type ProductPatch = Updateable<ShopProductsTable>;
type NewCategory = Omit<Insertable<ShopCategoriesTable>, 'sortOrder'>;
type NewProduct = Omit<Insertable<ShopProductsTable>, 'sortOrder'>;

/** Acceso a datos de la tienda. Solo SQL; las reglas viven en el service. */
export function createShopRepository(db: Kysely<Database>) {
  const categories = () =>
    db
      .selectFrom('shopCategories')
      .selectAll('shopCategories')
      .select((eb) =>
        eb
          .selectFrom('shopProducts')
          .whereRef('shopProducts.categoryId', '=', 'shopCategories.id')
          .select(sql<number>`COUNT(*)`.as('n'))
          .as('productCount'),
      );

  return {
    listCategories() {
      return categories().orderBy('sortOrder').orderBy('id').execute();
    },

    getCategory(id: number) {
      return categories().where('id', '=', id).executeTakeFirst();
    },

    /** Alta al final del orden. Devuelve el id. */
    insertCategory(values: NewCategory): Promise<number> {
      return withDeadlockRetry(() =>
        db.transaction().execute(async (trx) => {
          const { max } = await trx
            .selectFrom('shopCategories')
            .select(sql<number>`COALESCE(MAX(sort_order), 0)`.as('max'))
            .forUpdate()
            .executeTakeFirstOrThrow();
          const result = await trx
            .insertInto('shopCategories')
            .values({ ...values, sortOrder: Number(max) + 1 })
            .executeTakeFirstOrThrow();
          return Number(result.insertId);
        }),
      );
    },

    async updateCategory(id: number, patch: Updateable<ShopCategoriesTable>) {
      if (Object.keys(patch).length === 0) return;
      await db.updateTable('shopCategories').set(patch).where('id', '=', id).execute();
    },

    /** Borra la categoría solo si está vacía, en una sola sentencia. Devuelve si se borró. */
    async deleteEmptyCategory(id: number): Promise<boolean> {
      const result = await db
        .deleteFrom('shopCategories')
        .where('id', '=', id)
        .where(({ not, exists, selectFrom }) =>
          not(exists(selectFrom('shopProducts').select('id').where('categoryId', '=', id))),
        )
        .executeTakeFirst();
      return result.numDeletedRows > 0n;
    },

    listProducts(
      { categoryId, state, q }: ProductListQuery = {},
      page?: PageQuery,
    ): Promise<Page<ProductRow>> {
      let query = db.selectFrom('shopProducts').selectAll();
      if (categoryId !== undefined) query = query.where('categoryId', '=', categoryId);
      if (state === 'soldOut') query = query.where('isAvailable', '=', false);
      else if (state === 'provisional') query = query.where('isProvisional', '=', true);
      else if (state === 'withoutImage') query = query.where('imageKey', 'is', null);
      else if (state) query = query.where('status', '=', state);
      if (q) {
        query = query.where((eb) =>
          eb.or([
            eb('nameDe', 'like', contains(q)),
            eb('nameEs', 'like', contains(q)),
            eb('nameEn', 'like', contains(q)),
          ]),
        );
      }
      return fetchPage(query.orderBy('categoryId').orderBy('sortOrder').orderBy('id'), page);
    },

    /** Productos a los que les falta algo: mismas condiciones que `state` en `listProducts`. */
    async gaps(): Promise<ShopGaps> {
      const row = await db
        .selectFrom('shopProducts')
        .select([
          sql<string>`COALESCE(SUM(is_provisional), 0)`.as('provisional'),
          sql<string>`COALESCE(SUM(image_key IS NULL), 0)`.as('withoutImage'),
          sql<string>`COALESCE(SUM(NOT is_available), 0)`.as('soldOut'),
        ])
        .executeTakeFirstOrThrow();
      return {
        provisional: Number(row.provisional),
        withoutImage: Number(row.withoutImage),
        soldOut: Number(row.soldOut),
      };
    },

    getProduct(id: number): Promise<ProductRow | undefined> {
      return db.selectFrom('shopProducts').selectAll().where('id', '=', id).executeTakeFirst();
    },

    /** Alta al final del orden de su categoría. Devuelve el id. */
    insertProduct(values: NewProduct): Promise<number> {
      return withDeadlockRetry(() =>
        db.transaction().execute(async (trx) => {
          const { max } = await trx
            .selectFrom('shopProducts')
            .select(sql<number>`COALESCE(MAX(sort_order), 0)`.as('max'))
            .where('categoryId', '=', values.categoryId)
            .forUpdate()
            .executeTakeFirstOrThrow();
          const result = await trx
            .insertInto('shopProducts')
            .values({ ...values, sortOrder: Number(max) + 1 })
            .executeTakeFirstOrThrow();
          return Number(result.insertId);
        }),
      );
    },

    async updateProduct(id: number, patch: ProductPatch) {
      if (Object.keys(patch).length === 0) return;
      await db.updateTable('shopProducts').set(patch).where('id', '=', id).execute();
    },

    async deleteProduct(id: number) {
      await db.deleteFrom('shopProducts').where('id', '=', id).execute();
    },

    /** Reasigna sort_order 1..n. Devuelve false si la lista no es justo la de su categoría. */
    setOrder(table: 'shopCategories' | 'shopProducts', ids: number[]): Promise<boolean> {
      return db.transaction().execute(async (trx) => {
        // La lista tiene que ser completa: si otra persona añadió algo, el orden ya no vale.
        const [firstId] = ids;
        if (firstId === undefined) return false;
        const siblings =
          table === 'shopProducts'
            ? await trx
                .selectFrom('shopProducts')
                .select('id')
                .where('categoryId', '=', (eb) =>
                  eb
                    .selectFrom('shopProducts as first')
                    .select('first.categoryId')
                    .where('first.id', '=', firstId),
                )
                .execute()
            : await trx.selectFrom('shopCategories').select('id').execute();
        const expected = new Set(siblings.map((row) => row.id));
        if (expected.size !== ids.length || !ids.every((id) => expected.has(id))) return false;
        for (const [index, id] of ids.entries()) {
          await trx
            .updateTable(table)
            .set({ sortOrder: index + 1 })
            .where('id', '=', id)
            .execute();
        }
        return true;
      });
    },
  };
}

export type ShopRepository = ReturnType<typeof createShopRepository>;
