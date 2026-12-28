import {
  addDays,
  type Dashboard,
  type DashboardDay,
  type DashboardIssue,
  type DashboardReservation,
  toRestaurantLocal,
  toUtc,
  weekdayOfDate,
} from '@pachamama/shared';
import type { Page } from '../../lib/fetch-page';
import type { EventsRepository } from '../events/events.repository';
import type { MenuRepository } from '../menu/menu.repository';
import type { SettingsRepository } from '../reservations/settings.repository';
import type { ShopRepository } from '../shop/shop.repository';
import type { DashboardRepository } from './dashboard.repository';

const WEEK_DAYS = 7;
const PENDING_SHOWN = 4;
const ISSUES_SHOWN = 5;
const MINUTE_MS = 60_000;
/** Quien se retrasa un poco sigue en la lista de llegadas. */
const LATE_ARRIVAL_MS = 30 * MINUTE_MS;
/** Antes de esto los clientes aún pueden estar en la mesa: no se pide cerrar la reserva. */
const TABLE_TIME_MS = 120 * MINUTE_MS;

type ReservationRow = Awaited<ReturnType<DashboardRepository['arrivals']>>[number];
type IssueRow = Pick<ReservationRow, 'id' | 'startsAt' | 'name'>;

const toIsoDay = (d: Date) => d.toISOString().slice(0, 10);
const before = (d: Date, ms: number) => new Date(d.getTime() - ms);

const toReservation = (r: ReservationRow): DashboardReservation => ({
  ...r,
  startsAt: r.startsAt.toISOString(),
});
const toIssue = ({ data, total }: Page<IssueRow>): DashboardIssue => ({
  total,
  items: data.map((r) => ({ id: r.id, name: r.name, startsAt: r.startsAt.toISOString() })),
});

/** Franja con más personas entre las llegadas; con empate, la primera. */
function findPeak(arrivals: ReservationRow[]): Dashboard['today']['peak'] {
  const booked = new Map<string, number>();
  for (const r of arrivals) {
    const key = r.startsAt.toISOString();
    booked.set(key, (booked.get(key) ?? 0) + r.partySize);
  }
  let peak: Dashboard['today']['peak'] = null;
  for (const [startsAt, people] of booked) {
    if (!peak || people > peak.booked) peak = { startsAt, booked: people };
  }
  return peak;
}

export function createDashboardService(repos: {
  dashboard: DashboardRepository;
  settings: Pick<SettingsRepository, 'getHours' | 'listClosuresFrom' | 'getSettings'>;
  events: Pick<EventsRepository, 'listPublic'>;
  menu: Pick<MenuRepository, 'gaps'>;
  shop: Pick<ShopRepository, 'gaps'>;
}) {
  return {
    async overview(now = new Date()): Promise<Dashboard> {
      const today = toRestaurantLocal(now).date;
      const todayStart = toUtc(today, '00:00');
      const tomorrowStart = toUtc(addDays(today, 1), '00:00');
      const lateLimit = before(now, LATE_ARRIVAL_MS);

      const [
        pending,
        emailFailed,
        unclosed,
        unanswered,
        arrivals,
        seats,
        hours,
        closures,
        settings,
        events,
        menu,
        shop,
      ] = await Promise.all([
        repos.dashboard.pendingFrom(now, PENDING_SHOWN),
        repos.dashboard.failedEmails(todayStart, ISSUES_SHOWN),
        repos.dashboard.overdue('confirmed', before(now, TABLE_TIME_MS), ISSUES_SHOWN),
        repos.dashboard.overdue('pending', now, ISSUES_SHOWN),
        repos.dashboard.arrivals(lateLimit > todayStart ? lateLimit : todayStart, tomorrowStart),
        repos.dashboard.seatsBetween(todayStart, toUtc(addDays(today, WEEK_DAYS), '00:00')),
        repos.settings.getHours(),
        repos.settings.listClosuresFrom(today),
        repos.settings.getSettings(),
        repos.events.listPublic(new Date(`${today}T00:00:00Z`)),
        repos.menu.gaps(),
        repos.shop.gaps(),
      ]);

      const week = Array.from({ length: WEEK_DAYS }, (_, i): DashboardDay => {
        const date = addDays(today, i);
        const closure = closures.find((c) => c.from <= date && date <= c.to);
        return {
          date,
          confirmedPeople: 0,
          pendingPeople: 0,
          pendingCount: 0,
          closed: closure !== undefined || !hours.some((h) => h.weekday === weekdayOfDate(date)),
          closureReason: closure
            ? {
                de: closure.reasonDe ?? null,
                es: closure.reasonEs ?? null,
                en: closure.reasonEn ?? null,
              }
            : null,
          events: events
            .filter((e) => toIsoDay(e.startsOn) <= date && date <= toIsoDay(e.endsOn))
            .map(({ id, titleDe, titleEs, titleEn }) => ({ id, titleDe, titleEs, titleEn })),
        };
      });
      const byDate = new Map(week.map((day) => [day.date, day]));
      for (const r of seats) {
        const day = byDate.get(toRestaurantLocal(r.startsAt).date);
        if (!day) continue;
        if (r.status === 'pending') {
          day.pendingPeople += r.partySize;
          day.pendingCount += 1;
        } else {
          day.confirmedPeople += r.partySize;
        }
      }

      return {
        pending: { total: pending.total, next: pending.data.map(toReservation) },
        issues: {
          emailFailed: toIssue(emailFailed),
          unclosed: toIssue(unclosed),
          unanswered: toIssue(unanswered),
        },
        today: {
          arrivals: arrivals.map(toReservation),
          peak: findPeak(arrivals),
          capacity: settings.capacityPerSlot,
        },
        week,
        gaps: { menu, shop },
      };
    },
  };
}
