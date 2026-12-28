import { describe, expect, it } from 'vitest';
import { eventInputSchema, eventUpdateSchema } from './event.schema';

const valid = {
  startsAt: '2027-01-16T18:00:00.000Z',
  endsAt: '2027-01-16T22:00:00.000Z',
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

  it('rejects an end that is not after the start', () => {
    const result = eventInputSchema.safeParse({ ...valid, endsAt: valid.startsAt });
    expect(result.error?.issues[0]).toMatchObject({
      path: ['endsAt'],
      message: 'validation.eventEnd',
    });
  });

  it('accepts partial updates and rejects local times without zone', () => {
    expect(eventUpdateSchema.parse({ status: 'hidden' })).toEqual({ status: 'hidden' });
    expect(eventUpdateSchema.safeParse({ startsAt: '2027-01-16T18:00' }).success).toBe(false);
  });
});
