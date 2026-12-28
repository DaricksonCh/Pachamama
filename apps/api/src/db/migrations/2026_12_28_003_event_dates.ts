import { type Kysely, sql } from 'kysely';

/** Día del restaurante (YYYY-MM-DD) de un instante; `sv-SE` escribe las fechas en ISO. */
const berlinDay = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Berlin' });

/** Los eventos pasan de instante con hora a días del restaurante, ambos incluidos. */
export async function up(db: Kysely<unknown>): Promise<void> {
  await sql`ALTER TABLE events ADD COLUMN starts_on date NULL AFTER description_en,
    ADD COLUMN ends_on date NULL AFTER starts_on`.execute(db);
  const { rows } = await sql<{ id: number; s: Date; e: Date }>`
    SELECT id, starts_at AS s, ends_at AS e FROM events`.execute(db);
  for (const { id, s, e } of rows) {
    await sql`UPDATE events SET starts_on = ${berlinDay.format(s)}, ends_on = ${berlinDay.format(e)}
      WHERE id = ${id}`.execute(db);
  }
  await sql`ALTER TABLE events
    DROP CHECK events_dates_check, DROP INDEX events_status_ends_at_idx,
    DROP COLUMN starts_at, DROP COLUMN ends_at,
    MODIFY starts_on date NOT NULL, MODIFY ends_on date NOT NULL,
    ADD INDEX events_status_ends_on_idx (status, ends_on),
    ADD CONSTRAINT events_dates_check CHECK (ends_on >= starts_on)`.execute(db);
}

export async function down(db: Kysely<unknown>): Promise<void> {
  await sql`ALTER TABLE events ADD COLUMN starts_at datetime(3) NULL AFTER description_en,
    ADD COLUMN ends_at datetime(3) NULL AFTER starts_at`.execute(db);
  await sql`UPDATE events SET starts_at = starts_on,
    ends_at = TIMESTAMP(ends_on, '22:00:00')`.execute(db);
  await sql`ALTER TABLE events
    DROP CHECK events_dates_check, DROP INDEX events_status_ends_on_idx,
    DROP COLUMN starts_on, DROP COLUMN ends_on,
    MODIFY starts_at datetime(3) NOT NULL, MODIFY ends_at datetime(3) NOT NULL,
    ADD INDEX events_status_ends_at_idx (status, ends_at),
    ADD CONSTRAINT events_dates_check CHECK (ends_at > starts_at)`.execute(db);
}
