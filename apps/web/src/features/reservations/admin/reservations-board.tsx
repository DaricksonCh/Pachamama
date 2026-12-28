import { CalendarDays, List } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
import { ReservationCalendar } from './reservation-calendar';
import { ReservationFilters } from './reservation-filters';
import { ReservationsList } from './reservations-list';
import { type ReservationView, useReservationFilters } from './use-reservation-filters';

const VIEWS: { view: ReservationView; Icon: typeof List }[] = [
  { view: 'calendar', Icon: CalendarDays },
  { view: 'list', Icon: List },
];

/** Reservas del panel: calendario (por defecto) o lista, con el mismo estado y la misma búsqueda. */
export function ReservationsBoard() {
  const { t } = useTranslation();
  const filters = useReservationFilters();
  const [search, setSearch] = useState('');

  return (
    <section className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-3xl font-bold">{t('admin.reservations.title')}</h1>
        <div role="group" aria-label={t('admin.reservations.views.label')} className="flex gap-2">
          {VIEWS.map(({ view, Icon }) => (
            <Button
              key={view}
              type="button"
              size="sm"
              variant={filters.view === view ? 'default' : 'outline'}
              aria-pressed={filters.view === view}
              onClick={() => filters.setView(view)}
            >
              <Icon aria-hidden="true" />
              {t(`admin.reservations.views.${view}`)}
            </Button>
          ))}
        </div>
      </div>
      <ReservationFilters filters={filters} search={search} onSearch={setSearch} />
      {filters.view === 'list' ? (
        <ReservationsList filters={filters} search={search} />
      ) : (
        <ReservationCalendar filters={filters} search={search} />
      )}
    </section>
  );
}
