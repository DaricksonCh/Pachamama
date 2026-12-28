import { describe, expect, it } from 'vitest';
import { eventDays } from './event-text';

describe('eventDays', () => {
  it('a single day has no end', () => {
    expect(eventDays({ startsOn: '2027-07-10', endsOn: '2027-07-10' }, 'de')).toEqual({
      startDay: 'Samstag, 10. Juli 2027',
      endDay: null,
    });
  });

  it('several days keep both dates', () => {
    expect(eventDays({ startsOn: '2027-01-16', endsOn: '2027-01-18' }, 'es').endDay).toMatch(
      /lunes, 18 de enero de 2027/,
    );
  });
});
