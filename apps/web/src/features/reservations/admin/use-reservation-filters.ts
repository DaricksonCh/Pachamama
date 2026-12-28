import {
  addDays,
  isRealDate,
  RESERVATION_STATUSES,
  reservationListQuerySchema,
  type ReservationListQuery,
} from '@pachamama/shared';
import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router';
import { localIsoDate } from '@/features/reservations/dates';

export type ReservationPeriod = 'upcoming' | 'today' | 'week';
export type ReservationView = 'calendar' | 'list';

/** Ruta del listado con los filtros que traía la navegación desde la tabla, si los hay. */
export function reservationListPath(state: unknown) {
  const search =
    typeof state === 'object' && state !== null && 'listSearch' in state
      ? state.listSearch
      : undefined;
  return typeof search === 'string' && search.startsWith('?')
    ? `/admin/reservations${search}`
    : '/admin/reservations';
}

/** "Hoy" en Berlín; se recalcula al volver a la pestaña para que no se quede viejo tras medianoche. */
function useToday() {
  const [today, setToday] = useState(() => localIsoDate(new Date()));
  useEffect(() => {
    const refresh = () => setToday(localIsoDate(new Date()));
    window.addEventListener('focus', refresh);
    document.addEventListener('visibilitychange', refresh);
    return () => {
      window.removeEventListener('focus', refresh);
      document.removeEventListener('visibilitychange', refresh);
    };
  }, []);
  return today;
}

/**
 * Vista, día del calendario, periodo del listado y estado, guardados en la URL
 * (`?view&day&from&to&status`). Sin nada: el calendario en hoy; el listado, de hoy en adelante. La búsqueda NO va aquí: son datos personales y no deben acabar en URLs ni en logs.
 */
export function useReservationFilters() {
  const [params, setParams] = useSearchParams();
  const today = useToday();

  const dateOf = (key: string) => {
    const value = params.get(key);
    // Al teclear el año, el navegador emite antes 0002, 0020 y 0202: aún no es una fecha.
    return value && value >= '2000' && isRealDate(value) ? value : undefined;
  };
  const statusParam = params.get('status');
  const query: ReservationListQuery = {
    from: dateOf('from') ?? today,
    to: dateOf('to'),
    status: RESERVATION_STATUSES.find((s) => s === statusParam),
  };

  /** Cambia filtros; `undefined` o '' quita el filtro. */
  const update = (
    patch: Partial<Record<keyof ReservationListQuery | 'view' | 'day', string | undefined>>,
  ) =>
    setParams(
      (previous) => {
        const next = new URLSearchParams(previous);
        next.delete('page');
        for (const [key, value] of Object.entries(patch)) {
          if (value) next.set(key, value);
          else next.delete(key);
        }
        return next;
      },
      { replace: true },
    );

  const periods: Record<ReservationPeriod, { from?: string; to?: string }> = {
    upcoming: { from: undefined, to: undefined },
    today: { from: today, to: today },
    week: { from: today, to: addDays(today, 6) },
  };
  const isPeriod = (period: ReservationPeriod) =>
    query.from === (periods[period].from ?? today) && query.to === periods[period].to;

  const view: ReservationView = params.get('view') === 'list' ? 'list' : 'calendar';

  return {
    today,
    view,
    setView: (next: ReservationView) => update({ view: next === 'list' ? 'list' : undefined }),
    day: dateOf('day') ?? today,
    setDay: (day: string) => update({ day: day === today ? undefined : day }),
    query,
    /** Lo que muestran los campos de fecha: también un año a medio escribir, para no borrarlo. */
    dateInputs: { from: params.get('from') ?? today, to: params.get('to') ?? '' },
    isValid: reservationListQuerySchema.safeParse(query).success,
    update,
    isPeriod,
    setPeriod: (period: ReservationPeriod) => update(periods[period]),
  };
}
