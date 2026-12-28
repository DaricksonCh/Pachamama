import { z } from 'zod';
import { SUPPORTED_LANGUAGES } from '../i18n/languages';
import { RESERVATION_STATUSES } from '../reservations/reservation-status';

/** Panel home (`GET /admin/dashboard`): only the personal data its lists show (no email, no phone). */

const count = z.number().int().nonnegative();
const nullableText = z.string().nullable();

const issueReservationSchema = z.object({
  id: z.number().int(),
  /** ISO UTC. */
  startsAt: z.string(),
  name: z.string(),
});

const dashboardReservationSchema = issueReservationSchema.extend({
  partySize: count,
  comment: nullableText,
  status: z.enum(RESERVATION_STATUSES),
  /** Language of the guest: the decision dialog marks the message with it. */
  lang: z.enum(SUPPORTED_LANGUAGES),
});
export type DashboardReservation = z.infer<typeof dashboardReservationSchema>;

/** `items` holds only the most recent ones; `total` counts them all. */
const issueSchema = z.object({ total: count, items: z.array(issueReservationSchema) });
export type DashboardIssue = z.infer<typeof issueSchema>;

const dashboardDaySchema = z.object({
  /** Restaurant day, YYYY-MM-DD. */
  date: z.string(),
  /** People of confirmed and completed reservations. */
  confirmedPeople: count,
  pendingPeople: count,
  pendingCount: count,
  /** Rest day or closure. */
  closed: z.boolean(),
  closureReason: z.object({ de: nullableText, es: nullableText, en: nullableText }).nullable(),
  events: z.array(
    z.object({
      id: z.number().int(),
      titleDe: nullableText,
      titleEs: nullableText,
      titleEn: nullableText,
    }),
  ),
});
export type DashboardDay = z.infer<typeof dashboardDaySchema>;

/** Non-archived dishes that still need something. Each number matches a filter of the dish list. */
const menuGapsSchema = z.object({
  withoutAllergens: count,
  provisional: count,
  withoutImage: count,
  withoutEnglish: count,
});
export type MenuGaps = z.infer<typeof menuGapsSchema>;

/** Same for the shop products (`state` filter of the product list). */
const shopGapsSchema = z.object({ provisional: count, withoutImage: count, soldOut: count });
export type ShopGaps = z.infer<typeof shopGapsSchema>;

export const dashboardSchema = z.object({
  /** Future requests to decide; `next` holds the closest ones. */
  pending: z.object({ total: count, next: z.array(dashboardReservationSchema) }),
  issues: z.object({
    /** The last email to the guest failed (reservations of today or later). */
    emailFailed: issueSchema,
    /** Confirmed, already over, not yet marked as completed or no-show. */
    unclosed: issueSchema,
    /** Requests whose time passed without an answer. */
    unanswered: issueSchema,
  }),
  today: z.object({
    /** Guests still to come today, by time. */
    arrivals: z.array(dashboardReservationSchema),
    /** Fullest slot among them. */
    peak: z.object({ startsAt: z.string(), booked: count }).nullable(),
    capacity: count,
  }),
  /** Today and the next six days. */
  week: z.array(dashboardDaySchema),
  gaps: z.object({ menu: menuGapsSchema, shop: shopGapsSchema }),
});
export type Dashboard = z.infer<typeof dashboardSchema>;
