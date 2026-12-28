import type { Language } from '@pachamama/shared';
import { useQueryClient } from '@tanstack/react-query';
import { TriangleAlert } from 'lucide-react';
import { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useLocation } from 'react-router';
import { Button } from '@/components/ui/button';
import { formatDateLabel } from '@/features/reservations/dates';
import { CustomerComment, CustomerPhone } from './customer-phone';
import { type ReservationListItem, reservationKeys } from './api';
import { type DayData, groupFreeSlots, mergeSlots } from './calendar-data';
import { DecisionDialog, type DecisionStatus } from './decision-dialog';
import { OccupancyBar } from './occupancy-bar';
import { ReservationStatusBadge } from './status-badge';

/** Un día por franjas: ocupación de cada una y sus reservas, con las decisiones a mano. */
export function DaySchedule({
  day,
  data,
  times,
  capacity,
  filtered,
}: {
  day: string;
  data: DayData | undefined;
  /** Franjas según el horario; vacío si ese día está cerrado. */
  times: string[];
  capacity: number;
  filtered: boolean;
}) {
  const { t, i18n } = useTranslation();
  const queryClient = useQueryClient();
  const headingRef = useRef<HTMLHeadingElement>(null);
  const openerRef = useRef<HTMLElement | null>(null);
  const [decision, setDecision] = useState<{
    reservation: ReservationListItem;
    status: DecisionStatus;
  } | null>(null);
  const [open, setOpen] = useState(false);
  const slots = groupFreeSlots(mergeSlots(times, data?.slots ?? []));

  const decide = (reservation: ReservationListItem, status: DecisionStatus) => {
    openerRef.current = document.activeElement as HTMLElement | null;
    setDecision({ reservation, status });
    setOpen(true);
  };

  return (
    <section aria-labelledby="reservations-day" className="space-y-3">
      <div>
        <h2
          id="reservations-day"
          ref={headingRef}
          tabIndex={-1}
          className="text-xl font-semibold outline-none first-letter:uppercase"
        >
          {formatDateLabel(day, i18n.language as Language)}
        </h2>
        <p className="text-sm text-muted-foreground">
          {t('admin.reservations.count', { count: data?.count ?? 0 })}
          {' · '}
          {t('admin.reservations.calendar.people', { count: data?.people ?? 0 })}
        </p>
      </div>
      {times.length === 0 ? (
        <p className="rounded-lg border bg-muted p-4 text-sm">
          {t('admin.reservations.calendar.closedDay')}
        </p>
      ) : null}
      {slots.length > 0 ? (
        <ol className="divide-y rounded-lg border bg-card">
          {slots.map((slot) => (
            <li key={slot.time} className="grid grid-cols-[6.5rem_minmax(0,1fr)] gap-3 px-3 py-2">
              <div className="space-y-1">
                <p className="font-medium whitespace-nowrap tabular-nums">
                  {slot.until ? `${slot.time} – ${slot.until}` : slot.time}
                </p>
                {slot.booked > 0 ? (
                  <>
                    <p className="text-xs text-muted-foreground tabular-nums">
                      <span aria-hidden="true">
                        {t('admin.reservations.calendar.occupancy', {
                          booked: slot.booked,
                          capacity,
                        })}
                      </span>
                      <span className="sr-only">
                        {t('admin.reservations.calendar.occupancyLabel', {
                          booked: slot.booked,
                          capacity,
                        })}
                      </span>
                    </p>
                    <OccupancyBar booked={slot.booked} capacity={capacity} />
                    {slot.booked >= capacity ? (
                      <p className="text-xs font-medium text-destructive">
                        {t('admin.reservations.calendar.full')}
                      </p>
                    ) : null}
                  </>
                ) : null}
              </div>
              {slot.items.length > 0 ? (
                <ul className="space-y-2">
                  {slot.items.map((item) => (
                    <ReservationCard key={item.id} item={item} onDecide={decide} />
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-muted-foreground">
                  {t(
                    filtered && slot.booked > 0
                      ? 'admin.reservations.calendar.noMatch'
                      : 'admin.reservations.calendar.free',
                  )}
                </p>
              )}
            </li>
          ))}
        </ol>
      ) : null}

      {decision ? (
        <DecisionDialog
          reservation={decision.reservation}
          status={decision.status}
          open={open}
          onOpenChange={setOpen}
          onConflict={() => {
            // Otra persona ya la decidió: el botón va a desaparecer, el foco no puede volver a él.
            openerRef.current = null;
            void queryClient.invalidateQueries({ queryKey: reservationKeys.all });
          }}
          onCloseAutoFocus={(event) => {
            // Tras decidir, el botón que abrió el diálogo ya no existe: el foco va al título del día.
            event.preventDefault();
            const opener = openerRef.current;
            (opener?.isConnected ? opener : headingRef.current)?.focus();
          }}
        />
      ) : null}
    </section>
  );
}

function ReservationCard({
  item,
  onDecide,
}: {
  item: ReservationListItem;
  onDecide: (item: ReservationListItem, status: DecisionStatus) => void;
}) {
  const { t } = useTranslation();
  const { search: listSearch } = useLocation();
  return (
    <li className="space-y-2 rounded-md border bg-background p-2.5">
      <div className="flex flex-wrap items-start justify-between gap-x-3 gap-y-1">
        <div className="min-w-0">
          <p className="font-medium break-words">{item.name}</p>
          <p className="text-sm text-muted-foreground tabular-nums">
            {t('admin.reservations.calendar.people', { count: item.partySize })}
            {' · '}
            <CustomerPhone name={item.name} phone={item.phone} />
          </p>
          <CustomerComment comment={item.comment} lang={item.lang} />
        </div>
        <ReservationStatusBadge status={item.status} />
      </div>
      {item.lastEmailFailed ? (
        <p className="flex items-center gap-1 text-sm text-destructive">
          <TriangleAlert className="size-4 shrink-0" aria-hidden="true" />
          {t('admin.reservations.emailFailed')}
        </p>
      ) : null}
      <div className="flex flex-wrap gap-2">
        {item.status === 'pending' ? (
          <>
            <Button
              type="button"
              size="sm"
              aria-label={t('admin.reservations.calendar.confirmNamed', { name: item.name })}
              onClick={() => onDecide(item, 'confirmed')}
            >
              {t('admin.reservations.actions.confirmed')}
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              aria-label={t('admin.reservations.calendar.rejectNamed', { name: item.name })}
              onClick={() => onDecide(item, 'rejected')}
            >
              {t('admin.reservations.actions.rejected')}
            </Button>
          </>
        ) : null}
        <Button asChild variant="outline" size="sm">
          <Link
            to={`/admin/reservations/${item.id}`}
            state={{ listSearch }}
            aria-label={t('admin.reservations.openNamed', { name: item.name })}
          >
            {t('admin.reservations.open')}
          </Link>
        </Button>
      </div>
    </li>
  );
}
