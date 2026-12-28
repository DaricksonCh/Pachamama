import type { Dashboard } from '@pachamama/shared';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { useLang } from '@/components/public/use-lang';
import { ReservationStatusBadge } from '@/features/reservations/admin/status-badge';
import { formatLocalTime } from '@/features/reservations/dates';

/** Quién falta por llegar hoy. */
export function TodayArrivals({ data, today }: { data: Dashboard['today']; today: string }) {
  const { t } = useTranslation();
  const lang = useLang();
  const { arrivals, peak, capacity } = data;
  const people = arrivals.reduce((sum, r) => sum + r.partySize, 0);

  return (
    <section
      aria-labelledby="dashboard-today"
      className="space-y-4 rounded-lg bg-primary p-4 text-primary-foreground sm:p-5"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h2 id="dashboard-today" className="font-display text-xl font-semibold">
          {t('admin.dashboard.arrivals.title')}
        </h2>
        <Link
          to={`/admin/reservations?day=${today}`}
          className="text-sm font-medium underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-maiz"
        >
          {t('admin.dashboard.arrivals.seeDay')}
        </Link>
      </div>

      {arrivals.length === 0 ? (
        <p>{t('admin.dashboard.arrivals.empty')}</p>
      ) : (
        <>
          <p className="font-display text-2xl font-semibold">
            {t('admin.reservations.count', { count: arrivals.length })},{' '}
            {t('admin.reservations.calendar.people', { count: people })}
          </p>
          {peak ? (
            <p className="text-sm">
              {t('admin.dashboard.arrivals.peak', {
                time: formatLocalTime(peak.startsAt, lang),
                booked: peak.booked,
                capacity,
              })}
            </p>
          ) : null}
          <ul className="divide-y divide-primary-foreground/25 border-t border-primary-foreground/25">
            {arrivals.map((r) => (
              <li
                key={r.id}
                className="grid grid-cols-[3.25rem_minmax(0,1fr)_auto] gap-x-2 py-2 text-sm"
              >
                <span className="font-semibold tabular-nums">
                  {formatLocalTime(r.startsAt, lang)}
                </span>
                <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
                  <span className="min-w-0 break-words">{r.name}</span>
                  {r.status === 'pending' ? <ReservationStatusBadge status="pending" /> : null}
                </span>
                <span className="tabular-nums">
                  {t('admin.reservations.calendar.people', { count: r.partySize })}
                </span>
                {r.comment ? (
                  <span lang={r.lang} className="col-span-2 col-start-2 break-words text-maiz">
                    {r.comment}
                  </span>
                ) : null}
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}
