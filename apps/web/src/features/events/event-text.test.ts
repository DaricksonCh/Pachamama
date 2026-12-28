import { describe, expect, it } from 'vitest';
import { eventWhen } from './event-text';

describe('eventWhen', () => {
  it('shows restaurant time, also in summer', () => {
    expect(
      eventWhen({ startsAt: '2027-07-10T17:00:00.000Z', endsAt: '2027-07-10T21:00:00.000Z' }, 'de'),
    ).toEqual({
      startDay: 'Samstag, 10. Juli 2027',
      startTime: '19:00',
      endDay: null,
      endTime: '23:00',
    });
  });

  it('a night that ends after midnight is still one evening', () => {
    const when = eventWhen(
      { startsAt: '2027-01-16T18:00:00.000Z', endsAt: '2027-01-17T00:30:00.000Z' },
      'en',
    );
    expect(when.endDay).toBeNull();
    expect(when.endTime).toBe('01:30');
  });

  it('several days keep both dates', () => {
    const when = eventWhen(
      { startsAt: '2027-01-16T18:00:00.000Z', endsAt: '2027-01-18T21:00:00.000Z' },
      'es',
    );
    expect(when.endDay).toMatch(/lunes, 18 de enero de 2027/);
  });
});
