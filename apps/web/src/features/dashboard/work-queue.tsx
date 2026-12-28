import type { Dashboard, DashboardIssue, DashboardReservation } from '@pachamama/shared';
import { useQueryClient } from '@tanstack/react-query';
import { CircleAlert, Clock, type LucideIcon, MailWarning } from 'lucide-react';
import { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { Button } from '@/components/ui/button';
import { useLang } from '@/components/public/use-lang';
import { reservationKeys } from '@/features/reservations/admin/api';
import { DecisionDialog } from '@/features/reservations/admin/decision-dialog';
import { formatDateShort, formatLocalTime, localIsoDate } from '@/features/reservations/dates';

const ISSUES: { key: keyof Dashboard['issues']; icon: LucideIcon }[] = [
  { key: 'emailFailed', icon: MailWarning },
  { key: 'unclosed', icon: Clock },
  { key: 'unanswered', icon: CircleAlert },
];

/** "Hoy" o el día corto de un instante, en la hora del restaurante. */
function useDayLabel(today: string) {
  const { t } = useTranslation();
  const lang = useLang();
  return (startsAt: string) => {
    const day = localIsoDate(startsAt);
    return day === today ? t('admin.dashboard.today') : formatDateShort(day, lang);
  };
}

/** Lo que espera al personal: reservas por responder y avisos. Se resuelve desde aquí. */
export function WorkQueue({ data, today }: { data: Dashboard; today: string }) {
  const { t } = useTranslation();
  const lang = useLang();
  const dayLabel = useDayLabel(today);
  const queryClient = useQueryClient();
  const [selected, setSelected] = useState<DashboardReservation | null>(null);
  const [open, setOpen] = useState(false);
  const heading = useRef<HTMLHeadingElement>(null);
  const opener = useRef<HTMLElement | null>(null);

  const { pending, issues } = data;
  const active = ISSUES.filter(({ key }) => issues[key].total > 0);

  const confirm = (reservation: DashboardReservation) => {
    opener.current = document.activeElement as HTMLElement | null;
    setSelected(reservation);
    setOpen(true);
  };

  let title = t('admin.dashboard.pending.title', { count: pending.total });
  if (pending.total === 0) {
    title = t(active.length > 0 ? 'admin.dashboard.pending.none' : 'admin.dashboard.allDone');
  }

  return (
    <section
      aria-labelledby="dashboard-queue"
      className="divide-y overflow-hidden rounded-lg border bg-card"
    >
      <div className="px-4 py-4 sm:px-5">
        <h2
          id="dashboard-queue"
          ref={heading}
          tabIndex={-1}
          className="font-display text-2xl font-semibold outline-none"
        >
          {title}
        </h2>
        {pending.total === 0 && active.length === 0 ? (
          <p className="mt-1 text-muted-foreground">{t('admin.dashboard.allDoneHint')}</p>
        ) : null}
      </div>

      {pending.next.length > 0 ? (
        <ul className="divide-y">
          {pending.next.map((r) => (
            <li
              key={r.id}
              className="grid grid-cols-[6rem_minmax(0,1fr)] items-center gap-x-4 gap-y-2 px-4 py-3 sm:grid-cols-[6rem_minmax(0,1fr)_auto] sm:px-5"
            >
              <p>
                <span className="block text-sm text-muted-foreground first-letter:uppercase">
                  {dayLabel(r.startsAt)}
                </span>
                <span className="font-display text-xl font-semibold tabular-nums">
                  {formatLocalTime(r.startsAt, lang)}
                </span>
              </p>
              <div>
                <p className="break-words">
                  <span className="font-semibold">{r.name}</span>,{' '}
                  {t('admin.reservations.calendar.people', { count: r.partySize })}
                </p>
                {r.comment ? (
                  <p
                    lang={r.lang}
                    className="line-clamp-2 text-sm break-words text-muted-foreground"
                  >
                    {r.comment}
                  </p>
                ) : null}
              </div>
              <div className="col-span-2 flex gap-2 max-sm:*:flex-1 sm:col-span-1">
                <Button
                  type="button"
                  className="max-sm:h-11"
                  aria-label={t('admin.reservations.calendar.confirmNamed', { name: r.name })}
                  onClick={() => confirm(r)}
                >
                  {t('admin.reservations.actions.confirmed')}
                </Button>
                <Button asChild variant="outline" className="max-sm:h-11">
                  <Link
                    to={`/admin/reservations/${r.id}`}
                    aria-label={t('admin.reservations.openNamed', { name: r.name })}
                  >
                    {t('admin.reservations.open')}
                  </Link>
                </Button>
              </div>
            </li>
          ))}
        </ul>
      ) : null}

      {pending.total > pending.next.length ? (
        <p className="px-4 py-3 sm:px-5">
          <Link
            to="/admin/reservations?view=list&status=pending"
            className="text-sm font-medium text-primary underline underline-offset-4"
          >
            {t('admin.dashboard.pending.seeAll', { count: pending.total })}
          </Link>
        </p>
      ) : null}

      {active.map(({ key, icon }) => (
        <Issue key={key} kind={key} icon={icon} issue={issues[key]} dayLabel={dayLabel} />
      ))}

      {selected ? (
        <DecisionDialog
          reservation={selected}
          status="confirmed"
          open={open}
          onOpenChange={setOpen}
          onConflict={() => {
            // Otra persona ya la decidió: la fila va a desaparecer, el foco no puede volver a ella.
            opener.current = null;
            void queryClient.invalidateQueries({ queryKey: reservationKeys.all });
          }}
          onCloseAutoFocus={(event) => {
            // Tras confirmar, la fila desaparece con su botón: el foco va al título de la lista.
            event.preventDefault();
            (opener.current?.isConnected ? opener.current : heading.current)?.focus();
          }}
        />
      ) : null}
    </section>
  );
}

function Issue({
  kind,
  icon: Icon,
  issue,
  dayLabel,
}: {
  kind: keyof Dashboard['issues'];
  icon: LucideIcon;
  issue: DashboardIssue;
  dayLabel: (startsAt: string) => string;
}) {
  const { t } = useTranslation();
  const lang = useLang();
  const more = issue.total - issue.items.length;
  return (
    <div className="flex gap-3 px-4 py-3 sm:px-5">
      <Icon aria-hidden="true" className="mt-1 size-4 shrink-0 text-aji-deep" />
      <div className="min-w-0">
        <h3 className="font-semibold">
          {t(`admin.dashboard.issues.${kind}`, { count: issue.total })}
        </h3>
        <ul className="text-sm">
          {issue.items.map((r) => (
            <li key={r.id}>
              <Link
                to={`/admin/reservations/${r.id}`}
                className="inline-block py-1 break-words text-primary underline underline-offset-4 first-letter:uppercase"
              >
                {dayLabel(r.startsAt)}, {formatLocalTime(r.startsAt, lang)}, {r.name}
              </Link>
            </li>
          ))}
        </ul>
        {more > 0 ? (
          <p className="text-sm text-muted-foreground">
            {t('admin.dashboard.issues.more', { count: more })}
          </p>
        ) : null}
      </div>
    </div>
  );
}
