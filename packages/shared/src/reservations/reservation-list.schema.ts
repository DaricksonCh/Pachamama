import { z } from 'zod';
import { RESERVATION_STATUSES } from './reservation-status';
import { isoDateSchema } from './reservation.schema';
import { addDays } from './slots';

/** Longest period (in days, both ends included) the admin list can show at once. */
export const RESERVATION_LIST_MAX_DAYS = 366;

/** Last day the admin list can show when it starts on `from`. */
export const lastListDay = (from: string): string => addDays(from, RESERVATION_LIST_MAX_DAYS - 1);

/** Query of GET /admin/reservations: local days, both included; without `to`, the longest period. */
export const reservationListQuerySchema = z
  .object({
    from: isoDateSchema,
    to: isoDateSchema.optional(),
    status: z.enum(RESERVATION_STATUSES).optional(),
  })
  .refine((q) => q.to === undefined || (q.from <= q.to && q.to <= lastListDay(q.from)), {
    error: 'validation.range',
    path: ['to'],
  });
export type ReservationListQuery = z.infer<typeof reservationListQuerySchema>;
