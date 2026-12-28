import { describe, expect, it } from 'vitest';
import { eventInputSchema, eventUpdateSchema } from './event.schema';

const valid = {
  startsOn: '2027-01-16',
  endsOn: '2027-01-16',
  status: 'visible',
};

describe('event schemas', () => {
  it('needs only dates and status; empty texts become null', () => {
    expect(eventInputSchema.parse({ ...valid, titleDe: ' ' }).titleDe).toBeNull();
  });

  it('counts and stores multipart line breaks as one character', () => {
    const text = 'a\n'.repeat(499) + 'aa';
    const parsed = eventInputSchema.parse({ ...valid, descriptionDe: text.replace(/\n/g, '\r\n') });
    expect(parsed.descriptionDe).toBe(text);
  });

  it('accepts a single day and rejects an end before the start', () => {
    const result = eventInputSchema.safeParse({ ...valid, endsOn: '2027-01-15' });
    expect(result.error?.issues[0]).toMatchObject({
      path: ['endsOn'],
      message: 'validation.eventEnd',
    });
  });

  it('accepts partial updates and rejects dates with a time', () => {
    expect(eventUpdateSchema.parse({ status: 'hidden' })).toEqual({ status: 'hidden' });
    expect(eventUpdateSchema.safeParse({ startsOn: '2027-01-16T18:00' }).success).toBe(false);
  });
});
