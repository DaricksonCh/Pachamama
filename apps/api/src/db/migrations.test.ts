import { sql } from 'kysely';
import { afterAll, describe, expect, it } from 'vitest';
import { db } from './database';
import { migrateDownAll, migrateDownOne, migrateToLatest } from './migrator';
import { migrations } from './migrations';

const AUTH_AND_MENU_TABLES = [
  'accounts',
  'closures',
  'dishes',
  'events',
  'menu_categories',
  'opening_hours',
  'reservation_events',
  'reservation_message_templates',
  'reservation_settings',
  'reservations',
  'sessions',
  'shop_categories',
  'shop_products',
  'users',
  'verifications',
];

async function tableNames() {
  const { rows } = await sql<{ name: string }>`
    SELECT table_name AS name FROM information_schema.tables
    WHERE table_schema = DATABASE() AND table_name <> 'kysely_migration'
      AND table_name <> 'kysely_migration_lock'`.execute(db);
  return rows.map((r) => r.name).sort();
}

async function columns(table: string) {
  const { rows } = await sql<{ name: string; type: string; nullable: string }>`
    SELECT column_name AS name, column_type AS type, is_nullable AS nullable
    FROM information_schema.columns
    WHERE table_schema = DATABASE() AND table_name = ${table}`.execute(db);
  return Object.fromEntries(rows.map((r) => [r.name, r]));
}

afterAll(async () => {
  // Deja la BD de tests migrada para los siguientes archivos.
  await migrateToLatest(db);
});

describe('migraciones', () => {
  it('están todas aplicadas y crean las tablas de autenticación', async () => {
    expect(await tableNames()).toEqual(AUTH_AND_MENU_TABLES);
  });

  it('siguen la convención: snake_case, utf8mb4 y fechas DATETIME(3)', async () => {
    const users = await columns('users');
    expect(Object.keys(users)).toEqual(
      expect.arrayContaining(['email_verified', 'created_at', 'ban_expires']),
    );
    expect(users.created_at?.type).toBe('datetime(3)');
    expect(users.email?.nullable).toBe('NO');

    const { rows } = await sql<{ collation: string }>`
      SELECT table_collation AS collation FROM information_schema.tables
      WHERE table_schema = DATABASE() AND table_name = 'users'`.execute(db);
    expect(rows[0]?.collation).toMatch(/^utf8mb4/);
  });

  it('se pueden deshacer todas y volver a aplicar (down + up)', async () => {
    const down = await migrateDownAll(db);
    expect(down).toHaveLength(Object.keys(migrations).length);
    expect(await tableNames()).toEqual([]);

    const up = await migrateToLatest(db);
    expect(up.every((r) => r.status === 'Success')).toBe(true);
    expect(await tableNames()).toEqual(AUTH_AND_MENU_TABLES);
  });

  it('borrar un usuario borra en cascada sus sesiones y cuentas', async () => {
    const { rows } = await sql<{ rule: string; table: string }>`
      SELECT delete_rule AS rule, table_name AS \`table\`
      FROM information_schema.referential_constraints
      WHERE constraint_schema = DATABASE()`.execute(db);
    expect(rows.map((r) => `${r.table}:${r.rule}`).sort()).toEqual([
      'accounts:CASCADE',
      'dishes:RESTRICT',
      'reservation_events:CASCADE',
      'reservation_events:SET NULL',
      'reservations:SET NULL',
      'sessions:CASCADE',
      'shop_products:RESTRICT',
    ]);
  });

  it('dishes: precio DECIMAL(10,2), alérgenos SET y estado ENUM', async () => {
    const dishes = await columns('dishes');
    expect(dishes.price?.type).toBe('decimal(10,2)');
    expect(dishes.allergens?.type).toMatch(/^set\('A','B','C'/);
    expect(dishes.allergens?.type).toContain("'N'");
    expect(dishes.status?.type).toBe("enum('visible','hidden','archived')");
    expect(dishes.diet?.type).toBe("enum('vegan','vegetarian')");
    expect(dishes.diet?.nullable).toBe('YES');
  });

  it('dishes: la clave foránea a categorías es RESTRICT', async () => {
    await sql`DELETE FROM dishes`.execute(db);
    await sql`DELETE FROM menu_categories`.execute(db);
    await expect(
      sql`INSERT INTO dishes (category_id, name_de, name_es, price) VALUES (999999, 'a', 'b', 1.00)`.execute(
        db,
      ),
    ).rejects.toThrow();

    await sql`INSERT INTO menu_categories (name_de, name_es) VALUES ('K', 'C')`.execute(db);
    await sql`INSERT INTO dishes (category_id, name_de, name_es, price)
      SELECT id, 'a', 'b', 1.00 FROM menu_categories`.execute(db);
    await expect(sql`DELETE FROM menu_categories`.execute(db)).rejects.toThrow();

    await sql`DELETE FROM dishes`.execute(db);
    await sql`DELETE FROM menu_categories`.execute(db);
  });

  it('reservas: crea las semillas (horario, ajustes por defecto y plantillas)', async () => {
    const hours = await sql<{ weekday: number; opens: string; closes: string }>`
      SELECT weekday, opens, closes FROM opening_hours ORDER BY weekday`.execute(db);
    expect(hours.rows.map((r) => r.weekday)).toEqual([0, 2, 3, 4, 5, 6]);
    expect(hours.rows.every((r) => r.opens === '13:00:00' && r.closes === '22:00:00')).toBe(true);

    const settings = await db.selectFrom('reservationSettings').selectAll().execute();
    expect(settings).toHaveLength(1);
    expect(settings[0]).toMatchObject({
      id: 1,
      slotMinutes: 30,
      lastSlotBeforeCloseMinutes: 60,
      partyMin: 1,
      partyMax: 10,
      capacityPerSlot: 30,
      minLeadMinutes: 120,
      maxAdvanceDays: 60,
    });
    expect(Boolean(settings[0]?.sameDayOnline)).toBe(false);
    expect(Boolean(settings[0]?.hoursConfirmed)).toBe(false);

    const templates = await db
      .selectFrom('reservationMessageTemplates')
      .select(['kind', 'lang', 'subject', 'body'])
      .execute();
    expect(templates.map((t) => `${t.kind}:${t.lang}`).sort()).toEqual([
      'cancelled:de',
      'cancelled:en',
      'cancelled:es',
      'confirmed:de',
      'confirmed:en',
      'confirmed:es',
      'received:de',
      'received:en',
      'received:es',
      'rejected:de',
      'rejected:en',
      'rejected:es',
    ]);
    expect(templates.every((t) => t.subject.length > 0 && t.body.includes('{name}'))).toBe(true);
  });

  it('inglés: columnas opcionales con los mismos tipos que en español', async () => {
    for (const [table, names] of [
      ['menu_categories', ['name', 'description']],
      ['dishes', ['name', 'description', 'image_alt']],
      ['closures', ['reason']],
    ] as const) {
      const cols = await columns(table);
      for (const name of names) {
        expect(cols[`${name}_en`]?.type).toBe(cols[`${name}_es`]?.type);
        expect(cols[`${name}_en`]?.nullable).toBe('YES');
      }
    }
  });

  it('inglés: deshacer la migración conserva las reservas en inglés (pasan a alemán)', async () => {
    const publicId = '00000000-0000-4000-8000-0000000000e1';
    await db
      .insertInto('reservations')
      .values({
        publicId,
        startsAt: new Date('2099-01-10T18:00:00Z'),
        partySize: 2,
        name: 'Test',
        email: 'guest@example.test',
        phone: '000',
        comment: null,
        lang: 'en',
        decidedBy: null,
        decidedAt: null,
        anonymizedAt: null,
      })
      .execute();
    try {
      // Primero se deshacen la de la tienda y las dos de eventos (posteriores); después la del inglés.
      await migrateDownOne(db);
      await migrateDownOne(db);
      await migrateDownOne(db);
      await migrateDownOne(db);
      const { rows } = await sql<{ lang: string }>`
        SELECT lang FROM reservations WHERE public_id = ${publicId}`.execute(db);
      expect(rows).toEqual([{ lang: 'de' }]);
      const templates = await db
        .selectFrom('reservationMessageTemplates')
        .select('lang')
        .distinct()
        .execute();
      expect(templates.map((t) => t.lang).sort()).toEqual(['de', 'es']);
    } finally {
      await migrateToLatest(db);
      await db.deleteFrom('reservations').where('publicId', '=', publicId).execute();
    }
  });

  it('eventos: imagen y fechas obligatorias, textos opcionales', async () => {
    const e = await columns('events');
    for (const name of ['image_key', 'image_width', 'image_height', 'starts_on', 'ends_on']) {
      expect(e[name]?.nullable).toBe('NO');
    }
    for (const lang of ['de', 'es', 'en']) {
      expect(e[`title_${lang}`]?.nullable).toBe('YES');
      expect(e[`description_${lang}`]?.nullable).toBe('YES');
    }
    expect(e.starts_on?.type).toBe('date');
    expect(e.status?.type).toBe("enum('visible','hidden')");
  });

  it('eventos: al pasar a días se conserva el día del restaurante', async () => {
    // La de la tienda es posterior.
    await migrateDownOne(db);
    await migrateDownOne(db);
    try {
      await sql`INSERT INTO events (starts_at, ends_at, image_key, image_width, image_height)
        VALUES ('2027-07-10 22:30:00', '2027-07-11 21:00:00', UUID(), 1, 1)`.execute(db);
    } finally {
      await migrateToLatest(db);
    }
    const { rows } = await sql`SELECT CAST(starts_on AS CHAR) AS s, CAST(ends_on AS CHAR) AS e
      FROM events WHERE image_width = 1`.execute(db);
    await sql`DELETE FROM events WHERE image_width = 1`.execute(db);
    expect(rows).toEqual([{ s: '2027-07-11', e: '2027-07-11' }]);
  });

  it('tienda: importes exactos, contenido completo o vacío y categoría protegida', async () => {
    const p = await columns('shop_products');
    expect(p.price?.type).toBe('decimal(10,2)');
    expect(p.content_unit?.type).toBe("enum('g','kg','ml','l','piece')");
    const { insertId } = await db
      .insertInto('shopCategories')
      .values({ nameDe: 'Test', nameEs: 'Test', nameEn: null })
      .executeTakeFirstOrThrow();
    const id = Number(insertId);
    const add = (amount: number | null) =>
      sql`INSERT INTO shop_products
      (category_id, name_de, name_es, price, content_amount, content_unit)
      VALUES (${id}, 'T', 'T', 1, ${amount}, 'g')`.execute(db);
    try {
      await expect(add(null)).rejects.toThrow(/shop_products_content_check/);
      await add(5);
      await expect(db.deleteFrom('shopCategories').where('id', '=', id).execute()).rejects.toThrow(
        /foreign key/i,
      );
    } finally {
      await db.deleteFrom('shopProducts').where('categoryId', '=', id).execute();
      await db.deleteFrom('shopCategories').where('id', '=', id).execute();
    }
  });

  it('reservas: estados y tipos de columna', async () => {
    const r = await columns('reservations');
    expect(r.status?.type).toBe(
      "enum('pending','confirmed','rejected','cancelled','completed','no_show')",
    );
    expect(r.lang?.type).toBe("enum('de','es','en')");
    expect(r.starts_at?.type).toBe('datetime(3)');
    expect(r.public_id?.type).toBe('char(36)');
    expect(r.decided_by?.nullable).toBe('YES');
    const e = await columns('reservation_events');
    expect(e.email_status?.type).toBe("enum('sent','failed','skipped')");
    expect(e.email_status?.nullable).toBe('YES');
    expect(e.subject?.type).toBe('varchar(150)');
    expect(e.subject?.nullable).toBe('YES');
  });
});
