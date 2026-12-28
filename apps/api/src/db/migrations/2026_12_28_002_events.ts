import { type Kysely, sql } from 'kysely';

/**
 * Eventos del restaurante (cartel con fecha). Solo la imagen y las fechas son obligatorias.
 * El índice sirve a la consulta pública: visibles que aún no han terminado.
 */
export async function up(db: Kysely<unknown>): Promise<void> {
  await db.schema
    .createTable('events')
    .addColumn('id', sql`int unsigned`, (col) => col.primaryKey().autoIncrement())
    .addColumn('title_de', 'varchar(120)')
    .addColumn('title_es', 'varchar(120)')
    .addColumn('title_en', 'varchar(120)')
    .addColumn('description_de', 'varchar(1000)')
    .addColumn('description_es', 'varchar(1000)')
    .addColumn('description_en', 'varchar(1000)')
    .addColumn('starts_at', sql`datetime(3)`, (col) => col.notNull())
    .addColumn('ends_at', sql`datetime(3)`, (col) => col.notNull())
    .addColumn('image_key', 'char(36)', (col) => col.notNull())
    .addColumn('image_width', sql`smallint unsigned`, (col) => col.notNull())
    .addColumn('image_height', sql`smallint unsigned`, (col) => col.notNull())
    .addColumn('status', sql`enum('visible','hidden')`, (col) => col.notNull().defaultTo('visible'))
    .addColumn('created_at', sql`datetime(3)`, (col) =>
      col.notNull().defaultTo(sql`CURRENT_TIMESTAMP(3)`),
    )
    .addColumn(
      'updated_at',
      sql`datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3)`,
    )
    .addCheckConstraint('events_dates_check', sql`ends_at > starts_at`)
    .execute();
  await db.schema
    .createIndex('events_status_ends_at_idx')
    .on('events')
    .columns(['status', 'ends_at'])
    .execute();
}

export async function down(db: Kysely<unknown>): Promise<void> {
  await db.schema.dropTable('events').execute();
}
