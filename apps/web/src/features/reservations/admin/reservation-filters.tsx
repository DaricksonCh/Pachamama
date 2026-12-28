import { RESERVATION_STATUSES } from '@pachamama/shared';
import { Search } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { NativeSelect } from '@/components/ui/native-select';
import { cn } from '@/lib/utils';
import type { ReservationPeriod, useReservationFilters } from './use-reservation-filters';

const PERIODS: ReservationPeriod[] = ['upcoming', 'today', 'week'];

/** Estado y búsqueda de las reservas; el periodo, solo en el listado (el calendario va por meses). */
export function ReservationFilters({
  filters,
  search,
  onSearch,
}: {
  filters: ReturnType<typeof useReservationFilters>;
  search: string;
  onSearch: (text: string) => void;
}) {
  const { t } = useTranslation();
  const { query, isValid, update, isPeriod, setPeriod } = filters;
  const withPeriod = filters.view === 'list';
  const active =
    (withPeriod && !isPeriod('upcoming')) || query.status !== undefined || search !== '';
  const dateProps = {
    type: 'date',
    'aria-invalid': !isValid,
    'aria-describedby': isValid ? 'reservations-period-hint' : 'reservations-period-error',
  } as const;

  return (
    <form
      role="search"
      aria-label={t('admin.reservations.filters')}
      className="space-y-4 rounded-lg border p-4"
      onSubmit={(event) => event.preventDefault()}
    >
      {withPeriod ? (
        <div
          role="group"
          aria-label={t('admin.reservations.periods.label')}
          className="flex flex-wrap gap-2"
        >
          {PERIODS.map((period) => (
            <Button
              key={period}
              type="button"
              size="sm"
              variant={isPeriod(period) ? 'default' : 'outline'}
              aria-pressed={isPeriod(period)}
              onClick={() => setPeriod(period)}
            >
              {t(`admin.reservations.periods.${period}`)}
            </Button>
          ))}
        </div>
      ) : null}

      <div className={cn('grid gap-4 sm:grid-cols-2', withPeriod && 'xl:grid-cols-4')}>
        <div className="space-y-2">
          <Label htmlFor="reservations-search">{t('admin.reservations.search')}</Label>
          <div className="relative">
            <Search
              className="pointer-events-none absolute start-2.5 top-2.5 size-4 text-muted-foreground"
              aria-hidden="true"
            />
            <Input
              id="reservations-search"
              type="search"
              autoComplete="off"
              className="ps-8"
              placeholder={t('admin.reservations.searchHint')}
              value={search}
              onChange={(event) => onSearch(event.target.value)}
            />
          </div>
        </div>
        <div className="space-y-2">
          <Label htmlFor="reservations-status">{t('admin.reservations.statusFilter')}</Label>
          <NativeSelect
            id="reservations-status"
            value={query.status ?? ''}
            onChange={(event) => update({ status: event.target.value })}
          >
            <option value="">{t('admin.reservations.allStatuses')}</option>
            {RESERVATION_STATUSES.map((s) => (
              <option key={s} value={s}>
                {t(`admin.reservations.status.${s}`)}
              </option>
            ))}
          </NativeSelect>
        </div>
        {withPeriod ? (
          <>
            <div className="space-y-2">
              <Label htmlFor="reservations-from">{t('admin.reservations.from')}</Label>
              <Input
                id="reservations-from"
                {...dateProps}
                value={query.from}
                onChange={(event) => {
                  // Vacío mientras se escribe una fecha incompleta: se mantiene la anterior.
                  if (event.target.value) update({ from: event.target.value });
                }}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="reservations-to">{t('admin.reservations.to')}</Label>
              <Input
                id="reservations-to"
                {...dateProps}
                value={query.to ?? ''}
                onChange={(event) => update({ to: event.target.value })}
              />
            </div>
          </>
        ) : null}
      </div>

      {withPeriod || active ? (
        <div className="flex flex-wrap items-center justify-between gap-2">
          {!withPeriod ? null : isValid ? (
            <p id="reservations-period-hint" className="text-sm text-muted-foreground">
              {t('admin.reservations.maxPeriod')}
            </p>
          ) : (
            <p id="reservations-period-error" role="alert" className="text-sm text-destructive">
              {t('admin.reservations.invalidPeriod')}
            </p>
          )}
          {active ? (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                onSearch('');
                update({
                  ...(withPeriod ? { from: undefined, to: undefined } : {}),
                  status: undefined,
                });
              }}
            >
              {t('admin.reservations.reset')}
            </Button>
          ) : null}
        </div>
      ) : null}
    </form>
  );
}
