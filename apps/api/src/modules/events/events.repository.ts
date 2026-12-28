import type { AdminEventListQuery, PageQuery } from '@pachamama/shared';
import type { Insertable, Kysely, Selectable, Updateable } from 'kysely';
import type { Database, EventsTable } from '../../db/types';
import { fetchPage, type Page } from '../../lib/fetch-page';
import { contains } from '../../lib/like';

export type EventRow = Selectable<EventsTable>;
export type NewEvent = Insertable<EventsTable>;
export type EventChanges = Updateable<EventsTable>;

/** SQL de los eventos. Sin reglas de negocio. */
export function createEventsRepository(db: Kysely<Database>) {
  return {
    /** Del más reciente al más antiguo (panel). Terminado: su último día es anterior a `today`. */
    async list(
      { state, q }: AdminEventListQuery,
      today: Date,
      page?: PageQuery,
    ): Promise<Page<EventRow>> {
      let query = db.selectFrom('events').selectAll();
      if (state === 'ended') query = query.where('endsOn', '<', today);
      else if (state) query = query.where('endsOn', '>=', today).where('status', '=', state);
      if (q) {
        query = query.where((eb) =>
          eb.or([
            eb('titleDe', 'like', contains(q)),
            eb('titleEs', 'like', contains(q)),
            eb('titleEn', 'like', contains(q)),
          ]),
        );
      }
      return fetchPage(query.orderBy('startsOn', 'desc').orderBy('id', 'desc'), page);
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
