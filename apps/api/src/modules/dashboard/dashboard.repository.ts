import { CAPACITY_STATUSES } from '@pachamama/shared';
import type { Kysely } from 'kysely';
import type { Database } from '../../db/types';
import { fetchPage } from '../../lib/fetch-page';

/** Reservas que lee el inicio del panel. Solo SQL y solo las columnas que se muestran. */
export function createDashboardRepository(db: Kysely<Database>) {
  const reservations = () =>
    db
      .selectFrom('reservations')
      .select(['id', 'startsAt', 'name', 'partySize', 'comment', 'status', 'lang']);
  /** Para los avisos basta con saber quién y cuándo. Las anonimizadas ya no tienen arreglo. */
  const issues = () =>
    db
      .selectFrom('reservations')
      .select(['id', 'startsAt', 'name'])
      .where('anonymizedAt', 'is', null);

  return {
    pendingFrom(from: Date, limit: number) {
      return fetchPage(
        reservations()
          .where('status', '=', 'pending')
          .where('startsAt', '>=', from)
          .orderBy('startsAt')
          .orderBy('id'),
        { page: 1, limit },
      );
    },

    arrivals(from: Date, to: Date) {
      return reservations()
        .where('status', 'in', [...CAPACITY_STATUSES])
        .where('startsAt', '>=', from)
        .where('startsAt', '<', to)
        .orderBy('startsAt')
        .orderBy('id')
        .execute();
    },

    /** Lo justo para sumar personas por día. */
    seatsBetween(from: Date, to: Date) {
      return db
        .selectFrom('reservations')
        .select(['startsAt', 'partySize', 'status'])
        .where('status', 'in', [...CAPACITY_STATUSES, 'completed'])
        .where('startsAt', '>=', from)
        .where('startsAt', '<', to)
        .execute();
    },

    /** Reservas en `status` cuya hora ya pasó, la más reciente primero. */
    overdue(status: 'pending' | 'confirmed', before: Date, limit: number) {
      return fetchPage(
        issues()
          .where('status', '=', status)
          .where('startsAt', '<', before)
          .orderBy('startsAt', 'desc')
          .orderBy('id', 'desc'),
        { page: 1, limit },
      );
    },

    /** Reservas desde `from` cuyo último intento de correo falló, la más próxima primero. */
    failedEmails(from: Date, limit: number) {
      return fetchPage(
        issues()
          .where('startsAt', '>=', from)
          .where(
            (eb) =>
              eb
                .selectFrom('reservationEvents as e')
                .select('e.emailStatus')
                .whereRef('e.reservationId', '=', 'reservations.id')
                .where('e.emailStatus', 'is not', null)
                .orderBy('e.id', 'desc')
                .limit(1),
            '=',
            'failed',
          )
          .orderBy('startsAt')
          .orderBy('id'),
        { page: 1, limit },
      );
    },
  };
}

export type DashboardRepository = ReturnType<typeof createDashboardRepository>;
