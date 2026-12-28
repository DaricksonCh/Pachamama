import type { Insertable, Kysely, Selectable, Updateable } from 'kysely';
import type { Database, EventsTable } from '../../db/types';

export type EventRow = Selectable<EventsTable>;
export type NewEvent = Insertable<EventsTable>;
export type EventChanges = Updateable<EventsTable>;

/** SQL de los eventos. Sin reglas de negocio. */
export function createEventsRepository(db: Kysely<Database>) {
  return {
    /** Todos, del más reciente al más antiguo (panel). */
    async list(): Promise<EventRow[]> {
      return db
        .selectFrom('events')
        .selectAll()
        .orderBy('startsOn', 'desc')
        .orderBy('id', 'desc')
        .execute();
    },

    /** Visibles cuyo último día es `today` o posterior, el más próximo primero. */
    async listPublic(today: Date): Promise<EventRow[]> {
      return db
        .selectFrom('events')
        .selectAll()
        .where('status', '=', 'visible')
        .where('endsOn', '>=', today)
        .orderBy('startsOn')
        .orderBy('id')
        .execute();
    },

    async get(id: number): Promise<EventRow | undefined> {
      return db.selectFrom('events').selectAll().where('id', '=', id).executeTakeFirst();
    },

    async insert(values: NewEvent): Promise<number> {
      const result = await db.insertInto('events').values(values).executeTakeFirstOrThrow();
      return Number(result.insertId);
    },

    async update(id: number, values: EventChanges): Promise<void> {
      if (Object.keys(values).length === 0) return;
      await db.updateTable('events').set(values).where('id', '=', id).execute();
    },

    async remove(id: number): Promise<void> {
      await db.deleteFrom('events').where('id', '=', id).execute();
    },
  };
}

export type EventsRepository = ReturnType<typeof createEventsRepository>;
