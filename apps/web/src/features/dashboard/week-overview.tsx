import { type DashboardDay, firstLocalizedText } from '@pachamama/shared';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { useLang } from '@/components/public/use-lang';
import { formatDateShort } from '@/features/reservations/dates';

/** Rayado de lo que aún no está confirmado (no depende solo del color). */
const PENDING_PATTERN =
  'bg-[repeating-linear-gradient(135deg,var(--color-maiz)_0_4px,#f3d98f_4px_8px)]';

const peopleOf = (day: DashboardDay) => day.confirmedPeople + day.pendingPeople;

/** Personas por día, con lo pendiente aparte, los cierres y los eventos. */
export function WeekOverview({ week }: { week: DashboardDay[] }) {
  const { t } = useTranslation();
  const lang = useLang();
  const max = Math.max(1, ...week.map(peopleOf));
  const width = (people: number) => ({ width: `${(people / max) * 100}%` });

  return (
    <section aria-labelledby="dashboard-week" className="space-y-3">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h2 id="dashboard-week" className="font-display text-xl font-semibold">
          {t('admin.dashboard.week.title')}
        </h2>
        <div className="flex gap-4 text-sm text-muted-foreground">
          <span className="flex items-center gap-1.5">
            <span aria-hidden="true" className="size-3 rounded-xs bg-primary" />
            {t('admin.dashboard.week.confirmed')}
          </span>
          <span className="flex items-center gap-1.5">
            <span aria-hidden="true" className={`size-3 rounded-xs ${PENDING_PATTERN}`} />
            {t('admin.dashboard.week.pending')}
          </span>
        </div>
      </div>
      <ul className="divide-y border-y">
        {week.map((day) => {
          const people = peopleOf(day);
          const reason = day.closureReason && firstLocalizedText(lang, day.closureReason);
          return (
            <li
              key={day.date}
              className="grid grid-cols-[6.5rem_minmax(0,1fr)] items-center gap-x-4 gap-y-1 py-2 sm:grid-cols-[8rem_minmax(0,1fr)_15rem]"
            >
              <Link
                to={`/admin/reservations?day=${day.date}`}
                className="py-1 font-semibold underline-offset-4 first-letter:uppercase hover:underline"
              >
                {formatDateShort(day.date, lang)}
              </Link>
              {day.closed && people === 0 ? null : (
                <span
                  aria-hidden="true"
                  className="flex h-4 overflow-hidden rounded-xs bg-secondary"
                >
                  <span className="bg-primary" style={width(day.confirmedPeople)} />
                  <span className={PENDING_PATTERN} style={width(day.pendingPeople)} />
                </span>
              )}
              <div className="text-sm max-sm:col-start-2">
                {day.closed ? (
                  <p className="text-muted-foreground">
                    {t('admin.dashboard.week.closed')}
                    {reason ? (
                      <>
                        : <span lang={reason.lang}>{reason.text}</span>
                      </>
                    ) : null}
                  </p>
                ) : null}
                {day.closed && people === 0 ? null : (
                  <p className="tabular-nums">
                    {t('admin.reservations.calendar.people', { count: people })}
                    {day.pendingCount > 0
                      ? `, ${t('admin.reservations.calendar.pending', { count: day.pendingCount })}`
                      : null}
                  </p>
                )}
                {day.events.map((event) => {
                  const title = firstLocalizedText(lang, {
                    de: event.titleDe,
                    es: event.titleEs,
                    en: event.titleEn,
                  });
                  return (
                    <p key={event.id} lang={title?.lang} className="font-semibold text-chicha">
                      {title?.text ?? t('admin.dashboard.week.event')}
                    </p>
                  );
                })}
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
