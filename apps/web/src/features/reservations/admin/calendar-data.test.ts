import { describe, expect, it } from 'vitest';
import type { ReservationListItem } from './api';
import { buildDays, groupFreeSlots, mergeSlots, monthGridRange, shiftMonth } from './calendar-data';

const item = (id: number, extra: Partial<ReservationListItem> = {}): ReservationListItem => ({
  id,
  publicId: `p${id}`,
  startsAt: '2026-11-25T17:30:00.000Z', // 18:30 en Berlín
  partySize: 4,
  name: 'Anna',
  phone: '1',
  email: 'a@example.test',
  comment: null,
  lang: 'de',
  status: 'confirmed',
  lastEmailFailed: false,
  ...extra,
});

describe('monthGridRange', () => {
  it('covers whole weeks, Monday to Sunday', () => {
    expect(monthGridRange('2026-11-25')).toEqual({ from: '2026-10-26', to: '2026-12-06' });
    // Febrero de 2027 empieza en lunes y acaba en domingo.
    expect(monthGridRange('2027-02-10')).toEqual({ from: '2027-02-01', to: '2027-02-28' });
  });
});

describe('shiftMonth', () => {
  it('crosses the year without skipping short months', () => {
    expect(shiftMonth('2026-12-31', 1)).toBe('2027-01-01');
    expect(shiftMonth('2027-01-31', 1)).toBe('2027-02-01');
    expect(shiftMonth('2027-01-31', -1)).toBe('2026-12-01');
  });
});

describe('buildDays', () => {
  it('puts a late reservation on its day in Berlin', () => {
    const all = [item(1, { startsAt: '2026-11-25T23:30:00.000Z' })];
    expect([...buildDays(all, all, false).keys()]).toEqual(['2026-11-26']);
  });

  it('leaves cancelled reservations out of the totals unless they are asked for', () => {
    const all = [item(1), item(2, { status: 'cancelled' }), item(3, { status: 'completed' })];
    const day = buildDays(all, all, false).get('2026-11-25');
    expect(day).toMatchObject({ count: 2, people: 8, peak: 8 });
    expect(day?.slots[0]?.items).toHaveLength(3);
    const cancelled = all.filter((r) => r.status === 'cancelled');
    expect(buildDays(all, cancelled, true).get('2026-11-25')).toMatchObject({ count: 1, peak: 8 });
  });
});

describe('day slots', () => {
  it('adds reservations outside the opening hours and joins free slots', () => {
    const busy = { time: '15:15', booked: 4, items: [item(1)] };
    const rows = groupFreeSlots(mergeSlots(['14:00', '14:30', '15:00', '15:30'], [busy]));
    expect(rows.map((r) => [r.time, r.until])).toEqual([
      ['14:00', '15:00'],
      ['15:15', undefined],
      ['15:30', undefined],
    ]);
  });
});
