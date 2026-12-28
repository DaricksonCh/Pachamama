import {
  addDays,
  CAPACITY_STATUSES,
  type ReservationStatus,
  toRestaurantLocal,
  weekdayOfDate,
} from '@pachamama/shared';
import type { ReservationListItem } from './api';

/** Reservas que siguen en pie: las rechazadas, canceladas y no presentadas no cuentan en los totales. */
const isActive = (status: ReservationStatus) =>
  status === 'completed' || (CAPACITY_STATUSES as readonly string[]).includes(status);

const sumPeople = (items: ReservationListItem[]) => items.reduce((sum, r) => sum + r.partySize, 0);

/** Lunes de la primera semana y domingo de la última que ocupa el mes de `day`. */
export function monthGridRange(day: string): { from: string; to: string } {
  const [year = 0, month = 1] = day.split('-').map(Number);
  const first = `${day.slice(0, 7)}-01`;
  const last = new Date(Date.UTC(year, month, 0)).toISOString().slice(0, 10);
  return {
    from: addDays(first, -((weekdayOfDate(first) + 6) % 7)),
    to: addDays(last, (7 - weekdayOfDate(last)) % 7),
  };
}

/** Primer día del mes que está `offset` meses después del de `day`. */
export function shiftMonth(day: string, offset: number): string {
  const [year = 0, month = 1] = day.split('-').map(Number);
  return new Date(Date.UTC(year, month - 1 + offset, 1)).toISOString().slice(0, 10);
}

export type SlotData = { time: string; booked: number; items: ReservationListItem[] };
/** Franjas libres seguidas, juntas en una sola fila. */
export type SlotRow = SlotData & { until?: string };
export type DayData = {
  count: number;
  people: number;
  pending: number;
  /** Personas en la franja más llena. */
  peak: number;
  slots: SlotData[];
};

/**
 * Reservas por día y franja. `visible` son las que pasan los filtros; la ocupación se calcula
 * siempre con `all`, para que filtrar no haga parecer libre una franja que no lo está.
 * `countAll`: al filtrar por un estado se cuentan también las que ya no están en pie.
 */
export function buildDays(
  all: ReservationListItem[],
  visible: ReservationListItem[],
  countAll: boolean,
): Map<string, DayData> {
  const shown = new Set(visible.map((r) => r.id));
  const days = new Map<string, DayData>();
  for (const item of all) {
    const { date, time } = toRestaurantLocal(new Date(item.startsAt));
    let day = days.get(date);
    if (!day) days.set(date, (day = { count: 0, people: 0, pending: 0, peak: 0, slots: [] }));
    let slot = day.slots.find((s) => s.time === time);
    if (!slot) day.slots.push((slot = { time, booked: 0, items: [] }));
    if (isActive(item.status)) slot.booked += item.partySize;
    if (shown.has(item.id)) slot.items.push(item);
  }
  for (const day of days.values()) {
    const counted = day.slots.flatMap((s) => s.items).filter((r) => countAll || isActive(r.status));
    day.count = counted.length;
    day.people = sumPeople(counted);
    day.pending = counted.filter((r) => r.status === 'pending').length;
    day.peak = Math.max(...day.slots.map((s) => s.booked));
  }
  return days;
}

/** Franjas del horario más las de reservas fuera de él (p. ej. si el horario cambió después). */
export function mergeSlots(times: string[], slots: SlotData[]): SlotData[] {
  const byTime = new Map(slots.map((s) => [s.time, s]));
  return [...new Set([...times, ...byTime.keys()])]
    .sort()
    .map((time) => byTime.get(time) ?? { time, booked: 0, items: [] });
}

/** Une las franjas libres consecutivas para que el día no sea una lista larga de huecos. */
export function groupFreeSlots(slots: SlotData[]): SlotRow[] {
  const isFree = (s: SlotData) => s.booked === 0 && s.items.length === 0;
  const rows: SlotRow[] = [];
  for (const slot of slots) {
    const last = rows.at(-1);
    if (last && isFree(last) && isFree(slot)) last.until = slot.time;
    else rows.push({ ...slot });
  }
  return rows;
}
