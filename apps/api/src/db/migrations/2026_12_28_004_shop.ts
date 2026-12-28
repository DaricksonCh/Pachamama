import { type Kysely, sql } from 'kysely';

/**
 * Catálogo de la tienda (ADR 0022): categorías y productos. No hay tablas de carritos ni de
 * pedidos: el carrito vive en el navegador y el pedido termina en WhatsApp.
 */
export async function up(db: Kysely<unknown>): Promise<void> {
  const onUpdate = sql`datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3)`;
  const now = sql`CURRENT_TIMESTAMP(3)`;
  const status = sql`enum('visible','hidden')`;

  await db.schema
    .createTable('shop_categories')
    .addColumn('id', sql`int unsigned`, (col) => col.primaryKey().autoIncrement())
    .addColumn('name_de', 'varchar(80)', (col) => col.notNull())
    .addColumn('name_es', 'varchar(80)', (col) => col.notNull())
    .addColumn('name_en', 'varchar(80)')
    .addColumn('sort_order', 'integer', (col) => col.notNull().defaultTo(0))
    .addColumn('status', status, (col) => col.notNull().defaultTo('visible'))
    .addColumn('created_at', sql`datetime(3)`, (col) => col.notNull().defaultTo(now))
    .addColumn('updated_at', onUpdate)
    .execute();

  await db.schema
    .createTable('shop_products')
    .addColumn('id', sql`int unsigned`, (col) => col.primaryKey().autoIncrement())
    .addColumn('category_id', sql`int unsigned`, (col) => col.notNull())
    .addColumn('name_de', 'varchar(120)', (col) => col.notNull())
    .addColumn('name_es', 'varchar(120)', (col) => col.notNull())
    .addColumn('name_en', 'varchar(120)')
    .addColumn('description_de', 'varchar(1000)')
    .addColumn('description_es', 'varchar(1000)')
    .addColumn('description_en', 'varchar(1000)')
    .addColumn('price', sql`decimal(10,2)`, (col) => col.notNull())
    .addColumn('content_amount', sql`decimal(8,3)`)
    .addColumn('content_unit', sql`enum('g','kg','ml','l','piece')`)
    .addColumn(
      'allergens',
      sql`set('A','B','C','D','E','F','G','H','I','J','K','L','M','N')`,
      (col) => col.notNull().defaultTo(''),
    )
    .addColumn('contains_alcohol', 'boolean', (col) => col.notNull().defaultTo(false))
    .addColumn('image_key', 'char(36)')
    .addColumn('is_available', 'boolean', (col) => col.notNull().defaultTo(true))
    .addColumn('sort_order', 'integer', (col) => col.notNull().defaultTo(0))
    .addColumn('status', status, (col) => col.notNull().defaultTo('visible'))
    .addColumn('is_provisional', 'boolean', (col) => col.notNull().defaultTo(false))
    .addColumn('created_at', sql`datetime(3)`, (col) => col.notNull().defaultTo(now))
    .addColumn('updated_at', onUpdate)
    // Cantidad y unidad van juntas: las dos o ninguna.
    .addCheckConstraint(
      'shop_products_content_check',
      sql`(content_amount IS NULL) = (content_unit IS NULL)`,
    )
    .addForeignKeyConstraint(
      'shop_products_category_id_fk',
      ['category_id'],
      'shop_categories',
      ['id'],
      (fk) => fk.onDelete('restrict'),
    )
    .execute();
  await db.schema
    .createIndex('shop_products_category_status_sort_idx')
    .on('shop_products')
    .columns(['category_id', 'status', 'sort_order'])
    .execute();
}

export async function down(db: Kysely<unknown>): Promise<void> {
  await db.schema.dropTable('shop_products').execute();
  await db.schema.dropTable('shop_categories').execute();
}
