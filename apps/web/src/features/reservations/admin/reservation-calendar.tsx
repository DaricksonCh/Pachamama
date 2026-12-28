import { addDays, type Language, openingTimes } from '@pachamama/shared';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
import { LoadError, LoadingBlock } from '@/features/menu/load-states';
import { intlLocale } from '@/lib/intl-locale';
import { useReservations } from './api';
import { buildDays, monthGridRange, shiftMonth } from './calendar-data';
import { DaySchedule } from './day-schedule';
import { MonthGrid } from './month-grid';
import { OccupancyBar } from './occupancy-bar';
import { searchReservations } from './search-reservations';
import { useClosures, useHours, useReservationSettings } from './settings-api';
import type { useReservationFilters } from './use-reservation-filters';

/** Calendario del mes con el día elegido al lado, franja a franja. */
export function ReservationCalendar({
  filters: { day, today, setDay, query },
  search,
}: {
  filters: ReturnType<typeof useReservationFilters>;
  search: string;
}) {
  const { t, i18n } = useTranslation();
  const { status } = query;
  // Sin el estado en la consulta: la ocupación necesita todas las reservas.
  const reservations = useReservations(monthGridRange(day));
  const hours = useHours();
  const closures = useClosures();
  const settings = useReservationSettings();
  const queries = [reservations, hours, closures, settings];

  const days = useMemo(() => {
    const all = reservations.data ?? [];
    const visible = searchReservations(all, search).filter((r) => !status || r.status === status);
    return buildDays(all, visible, status !== undefined);
  }, [reservations.data, search, status]);

  const opening =
    hours.data && closures.data && settings.data
      ? { hours: hours.data.hours, closures: closures.data, settings: settings.data }
      : undefined;
  const timesOf = (date: string) => (opening ? openingTimes(date, opening) : []);
  const capacity = settings.data?.capacityPerSlot;

  const month = day.slice(0, 7);
  const monthLabel = new Intl.DateTimeFormat(intlLocale(i18n.language as Language), {
    timeZone: 'UTC',
    month: 'long',
    year: 'numeric',
  }).format(new Date(`${month}-01T12:00:00Z`));
  const monthCount = [...days]
    .filter(([date]) => date.startsWith(month))
    .reduce((sum, [, data]) => sum + data.count, 0);

  /** Al llegar al mes actual se elige hoy; en los demás, el día 1. */
  const goToMonth = (firstDay: string) =>
    setDay(firstDay.slice(0, 7) === today.slice(0, 7) ? today : firstDay);

  const step = (key: string, target: () => void, Icon: typeof ChevronLeft, className: string) => (
    <Button
      type="button"
      variant="outline"
      size="icon"
      className={className}
      aria-label={t(`admin.reservations.calendar.${key}`)}
      onClick={target}
    >
      <Icon aria-hidden="true" />
    </Button>
  );

  return (
    <div className="grid items-start gap-6 xl:grid-cols-2">
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 aria-live="polite" className="text-xl font-semibold first-letter:uppercase">
            {monthLabel}
          </h2>
          <div className="flex gap-2">
            {step('previousWeek', () => setDay(addDays(day, -7)), ChevronLeft, 'sm:hidden')}
            {step(
              'previousMonth',
              () => goToMonth(shiftMonth(day, -1)),
              ChevronLeft,
              'max-sm:hidden',
            )}
            <Button type="button" variant="outline" onClick={() => setDay(today)}>
              {t('admin.reservations.calendar.today')}
            </Button>
            {step('nextWeek', () => setDay(addDays(day, 7)), ChevronRight, 'sm:hidden')}
            {step('nextMonth', () => goToMonth(shiftMonth(day, 1)), ChevronRight, 'max-sm:hidden')}
          </div>
        </div>
        <p role="status" className="min-h-5 text-sm text-muted-foreground">
          {reservations.data
            ? t('admin.reservations.calendar.monthCount', { count: monthCount, month: monthLabel })
            : null}
        </p>
        <MonthGrid
          day={day}
          today={today}
          days={days}
          capacity={capacity}
          isClosed={(date) => opening !== undefined && timesOf(date).length === 0}
          onSelect={setDay}
          onMonthChange={goToMonth}
        />
        <ul className="flex flex-wrap gap-x-5 gap-y-1 text-xs text-muted-foreground">
          <li className="flex items-center gap-2">
            <span
              aria-hidden="true"
              className="h-4 w-5 rounded-full border border-amber-700/30 bg-amber-50"
            />
            {t('admin.reservations.calendar.legendPending')}
          </li>
          <li className="flex items-center gap-2">
            <span className="w-8">
              <OccupancyBar booked={1} capacity={2} />
            </span>
            {t('admin.reservations.calendar.legendBar')}
          </li>
        </ul>
      </div>
      {queries.some((q) => q.isError) ? (
        <LoadError
          onRetry={() => queries.filter((q) => q.isError).forEach((q) => void q.refetch())}
        />
      ) : reservations.isPending || !opening ? (
        <LoadingBlock rows={['h-8', 'h-20', 'h-20', 'h-20']} />
      ) : (
        <DaySchedule
          day={day}
          data={days.get(day)}
          times={timesOf(day)}
          capacity={opening.settings.capacityPerSlot}
          filtered={status !== undefined || search.trim() !== ''}
        />
      )}
    </div>
  );
}
