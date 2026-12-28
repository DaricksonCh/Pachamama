import type { Language } from '@pachamama/shared';
import { TriangleAlert } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link, useLocation } from 'react-router';
import { type Column, DataTable } from '@/components/admin/data-table';
import { usePager, useUrlPager } from '@/components/admin/pager';
import { Button } from '@/components/ui/button';
import { formatDateShort, formatLocalTime, localIsoDate } from '@/features/reservations/dates';
import { CustomerComment, CustomerPhone } from './customer-phone';
import { type ReservationListItem, useReservationPage } from './api';
import { searchReservations } from './search-reservations';
import { ReservationStatusBadge } from './status-badge';
import type { useReservationFilters } from './use-reservation-filters';

/** Tabla de reservas: por defecto, de hoy en adelante. */
export function ReservationsList({
  filters: { query, isValid },
  search,
}: {
  filters: ReturnType<typeof useReservationFilters>;
  search: string;
}) {
  const { t, i18n } = useTranslation();
  const { search: listSearch } = useLocation();
  const lang = i18n.language as Language;
  const urlPager = useUrlPager();
  const searchPager = usePager(JSON.stringify([query, search]));
  // El texto buscado son datos personales y no se envía: al buscar se pide el periodo entero.
  const searching = search.trim() !== '';
  const { data, isError, isPlaceholderData, refetch } = useReservationPage(
    query,
    searching ? 'all' : urlPager.value,
    isValid,
  );
  const page = searching && isPlaceholderData ? undefined : data;

  // El error del periodo se muestra junto a las fechas.
  if (!isValid) return null;

  const columns: Column<ReservationListItem>[] = [
    {
      key: 'date',
      header: t('admin.reservations.columns.date'),
      cell: (item) => formatDateShort(localIsoDate(item.startsAt), lang),
    },
    {
      key: 'time',
      header: t('admin.reservations.columns.time'),
      className: 'tabular-nums',
      cell: (item) => formatLocalTime(item.startsAt, lang),
    },
    {
      key: 'name',
      header: t('admin.reservations.columns.name'),
      className: 'font-medium',
      cell: (item) => item.name,
    },
    {
      key: 'party',
      header: t('admin.reservations.columns.party'),
      align: 'end',
      cell: (item) => item.partySize,
    },
    {
      key: 'phone',
      header: t('admin.reservations.columns.phone'),
      cell: (item) => (
        <div className="max-w-64">
          <CustomerPhone name={item.name} phone={item.phone} />
          <CustomerComment comment={item.comment} lang={item.lang} />
        </div>
      ),
    },
    {
      key: 'status',
      header: t('admin.reservations.columns.status'),
      cell: (item) => (
        <div className="flex flex-wrap items-center gap-2">
          <ReservationStatusBadge status={item.status} />
          {item.lastEmailFailed ? (
            <span className="inline-flex items-center gap-1 text-sm text-destructive">
              <TriangleAlert className="size-4" aria-hidden="true" />
              <span className="sr-only">{t('admin.reservations.emailFailed')}</span>
            </span>
          ) : null}
        </div>
      ),
    },
    {
      key: 'actions',
      header: t('admin.reservations.columns.actions'),
      cell: (item) => (
        <Button asChild variant="outline" size="sm">
          <Link
            to={`/admin/reservations/${item.id}`}
            state={{ listSearch }}
            aria-label={t('admin.reservations.openNamed', { name: item.name })}
          >
            {t('admin.reservations.open')}
          </Link>
        </Button>
      ),
    },
  ];

  return (
    <DataTable
      caption={t('admin.reservations.title')}
      columns={columns}
      rows={page && searchReservations(page.data, search)}
      total={searching ? undefined : page?.total}
      pager={searching ? searchPager : urlPager}
      isRefreshing={isPlaceholderData}
      rowKey={(item) => item.id}
      isError={isError}
      onRetry={() => void refetch()}
      countLabel={(count) => t('admin.reservations.count', { count })}
      emptyText={t(
        query.status || searching ? 'admin.reservations.emptyFiltered' : 'admin.reservations.empty',
      )}
    />
  );
}
