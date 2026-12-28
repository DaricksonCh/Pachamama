import { z } from 'zod';

export const EVENT_STATUSES = ['visible', 'hidden'] as const;
export type EventStatus = (typeof EVENT_STATUSES)[number];

export const EVENT_TITLE_MAX = 120;
export const EVENT_DESCRIPTION_MAX = 1000;

const TOO_LONG = { error: 'validation.tooLong' };

/**
 * Optional text: '' (or only spaces) becomes null; undefined is kept (partial updates). Multipart
 * sends line breaks as \r\n: they count and are stored as \n, like in the form.
 */
const optionalText = (max: number) =>
  z
    .string()
    .overwrite((v) => v.replace(/\r\n/g, '\n'))
    .trim()
    .max(max, TOO_LONG)
    .nullish()
    .transform((v) => (v === '' ? null : v));

/** UTC instant ("2027-01-16T18:00:00.000Z"). */
const instant = z.iso.datetime({ error: 'validation.date' });

const eventFields = z.object({
  titleDe: optionalText(EVENT_TITLE_MAX),
  titleEs: optionalText(EVENT_TITLE_MAX),
  titleEn: optionalText(EVENT_TITLE_MAX),
  descriptionDe: optionalText(EVENT_DESCRIPTION_MAX),
  descriptionEs: optionalText(EVENT_DESCRIPTION_MAX),
  descriptionEn: optionalText(EVENT_DESCRIPTION_MAX),
  startsAt: instant,
  endsAt: instant,
  status: z.enum(EVENT_STATUSES),
});

const endsAfterStart = (e: { startsAt?: string; endsAt?: string }) =>
  !e.startsAt || !e.endsAt || Date.parse(e.endsAt) > Date.parse(e.startsAt);
const END_ERROR = { error: 'validation.eventEnd', path: ['endsAt'] };

/** New event. The image travels in the same multipart request: an event never exists without it. */
export const eventInputSchema = eventFields.refine(endsAfterStart, END_ERROR);
export type EventInput = z.infer<typeof eventInputSchema>;

export const eventUpdateSchema = eventFields.partial().refine(endsAfterStart, END_ERROR);
export type EventUpdate = z.infer<typeof eventUpdateSchema>;

/* ---------- API responses ---------- */

const nullableText = z.string().nullable();

const publicEventSchema = z.object({
  id: z.number().int(),
  titleDe: nullableText,
  titleEs: nullableText,
  titleEn: nullableText,
  descriptionDe: nullableText,
  descriptionEs: nullableText,
  descriptionEn: nullableText,
  startsAt: z.string(),
  endsAt: z.string(),
  image: z.object({
    url: z.object({ w400: z.string(), w800: z.string(), w1600: z.string() }),
    /** Real size of the largest file, to reserve its space without cropping it. */
    width: z.number().int().positive(),
    height: z.number().int().positive(),
  }),
});
export type PublicEvent = z.infer<typeof publicEventSchema>;
export const publicEventsSchema = z.array(publicEventSchema);

export const adminEventSchema = publicEventSchema.extend({
  status: z.enum(EVENT_STATUSES),
  createdAt: z.string(),
  updatedAt: z.string(),
});
export type AdminEvent = z.infer<typeof adminEventSchema>;
