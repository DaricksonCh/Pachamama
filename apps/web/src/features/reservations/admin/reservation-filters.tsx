import { RESERVATION_STATUSES } from '@pachamama/shared';
import { useTranslation } from 'react-i18next';
import { FilterBar, QuickFilter, SearchField, SelectField } from '@/components/admin/filter-bar';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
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
  const { query, dateInputs, isValid, update, isPeriod, setPeriod } = filters;
  const withPeriod = filters.view === 'list';
  const active =
    (withPeriod && !isPeriod('upcoming')) || query.status !== undefined || search !== '';
  const dateProps = {
    type: 'date',
    'aria-invalid': !isValid,
    'aria-describedby': isValid ? 'reservations-period-hint' : 'reservations-period-error',
  } as const;

  return (
    <FilterBar
      label={t('admin.reservations.filters')}
      active={active}
      onReset={() => {
        onSearch('');
        update({
          ...(withPeriod ? { from: undefined, to: undefined } : {}),
          status: undefined,
        });
      }}
      quick={
        withPeriod ? (
          <QuickFilter
            label={t('admin.reservations.periods.label')}
            options={PERIODS.map((value) => ({
              value,
              label: t(`admin.reservations.periods.${value}`),
            }))}
            isActive={isPeriod}
            onChange={setPeriod}
          />
        ) : null
      }
      hint={
        !withPeriod ? null : isValid ? (
          <p id="reservations-period-hint" className="text-sm text-muted-foreground">
            {t('admin.reservations.maxPeriod')}
          </p>
        ) : (
          <p id="reservations-period-error" role="alert" className="text-sm text-destructive">
            {t('admin.reservations.invalidPeriod')}
          </p>
        )
      }
    >
      <SearchField
        label={t('admin.table.search')}
        placeholder={t('admin.reservations.searchHint')}
        value={search}
        onChange={onSearch}
      />
      <SelectField
        label={t('admin.reservations.statusFilter')}
        value={query.status ?? ''}
        onChange={(status) => update({ status })}
      >
        <option value="">{t('admin.table.allStatuses')}</option>
        {RESERVATION_STATUSES.map((s) => (
          <option key={s} value={s}>
            {t(`admin.reservations.status.${s}`)}
          </option>
        ))}
      </SelectField>
      {withPeriod ? (
        <>
          <div className="space-y-2">
            <Label htmlFor="reservations-from">{t('admin.reservations.from')}</Label>
            <Input
              id="reservations-from"
              {...dateProps}
              value={dateInputs.from}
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
              value={dateInputs.to}
              onChange={(event) => update({ to: event.target.value })}
            />
          </div>
        </>
      ) : null}
    </FilterBar>
  );
}
