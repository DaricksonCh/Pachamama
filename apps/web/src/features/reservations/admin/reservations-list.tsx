import type { Language } from '@pachamama/shared';
import { TriangleAlert } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useLocation } from 'react-router';
import { Button } from '@/components/ui/button';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { LoadError, LoadingBlock } from '@/features/menu/load-states';
import { formatDateShort, formatLocalTime, localIsoDate } from '@/features/reservations/dates';
import { useReservations, type ReservationListItem } from './api';
import { ReservationFilters } from './reservation-filters';
import { searchReservations } from './search-reservations';
import { ReservationStatusBadge } from './status-badge';
import { useReservationFilters } from './use-reservation-filters';

const PAGE_SIZE = 50;

/** Tabla de reservas: por defecto, de hoy en adelante. */
export function ReservationsList() {
  const { t } = useTranslation();
  const filters = useReservationFilters();
  const { query, isValid } = filters;
  const [search, setSearch] = useState('');
  const { data, isPending, isError, refetch } = useReservations(query, isValid);

  const items = data && isValid ? searchReservations(data, search) : undefined;

  let content = null;
  if (!isValid) {
    // El error del periodo se muestra junto a las fechas.
  } else if (isPending) {
    content = <LoadingBlock rows={['h-12', 'h-12', 'h-12']} />;
  } else if (isError) {
    content = <LoadError onRetry={() => void refetch()} />;
  } else {
    content = (
      <ReservationsTable
        // Al cambiar los filtros se vuelve al principio de la lista.
        key={JSON.stringify([query, search])}
        items={items ?? []}
        emptyText={t(
          query.status || search.trim()
            ? 'admin.reservations.emptyFiltered'
            : 'admin.reservations.empty',
        )}
      />
    );
  }

  return (
    <section className="space-y-6">
      <h1 className="font-display text-3xl font-bold">{t('admin.reservations.title')}</h1>
      <ReservationFilters filters={filters} search={search} onSearch={setSearch} />
      <div className="space-y-3">
        <p role="status" className="text-sm text-muted-foreground">
          {items ? t('admin.reservations.count', { count: items.length }) : null}
        </p>
        {content}
      </div>
    </section>
  );
}

function ReservationsTable({
  items,
  emptyText,
}: {
  items: ReservationListItem[];
  emptyText: string;
}) {
  const { t, i18n } = useTranslation();
  const { search: listSearch } = useLocation();
  const [limit, setLimit] = useState(PAGE_SIZE);
  const lang = i18n.language as Language;

  return (
    <div className="space-y-3">
      <div className="rounded-lg border">
        <Table>
          <caption className="sr-only">{t('admin.reservations.title')}</caption>
          <TableHeader>
            <TableRow>
              <TableHead>{t('admin.reservations.columns.date')}</TableHead>
              <TableHead>{t('admin.reservations.columns.time')}</TableHead>
              <TableHead>{t('admin.reservations.columns.name')}</TableHead>
              <TableHead className="text-end">{t('admin.reservations.columns.party')}</TableHead>
              <TableHead>{t('admin.reservations.columns.phone')}</TableHead>
              <TableHead>{t('admin.reservations.columns.status')}</TableHead>
              <TableHead>{t('admin.reservations.columns.actions')}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {items.length === 0 ? (
              <TableRow>
                <TableCell
                  colSpan={7}
                  className="py-10 text-center whitespace-normal text-muted-foreground"
                >
                  {emptyText}
                </TableCell>
              </TableRow>
            ) : null}
            {items.slice(0, limit).map((item) => (
              <TableRow key={item.id}>
                <TableCell>{formatDateShort(localIsoDate(item.startsAt), lang)}</TableCell>
                <TableCell className="tabular-nums">
                  {formatLocalTime(item.startsAt, lang)}
                </TableCell>
                <TableCell className="font-medium">{item.name}</TableCell>
                <TableCell className="text-end tabular-nums">{item.partySize}</TableCell>
                <TableCell className="tabular-nums">{item.phone}</TableCell>
                <TableCell>
                  <div className="flex flex-wrap items-center gap-2">
                    <ReservationStatusBadge status={item.status} />
                    {item.lastEmailFailed ? (
                      <span className="inline-flex items-center gap-1 text-sm text-destructive">
                        <TriangleAlert className="size-4" aria-hidden="true" />
                        <span className="sr-only">{t('admin.reservations.emailFailed')}</span>
                      </span>
                    ) : null}
                  </div>
                </TableCell>
                <TableCell>
                  <Button asChild variant="outline" size="sm">
                    <Link
                      to={`/admin/reservations/${item.id}`}
                      state={{ listSearch }}
                      aria-label={t('admin.reservations.openNamed', { name: item.name })}
                    >
                      {t('admin.reservations.open')}
                    </Link>
                  </Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
      {items.length > limit ? (
        <Button type="button" variant="outline" onClick={() => setLimit(limit + PAGE_SIZE)}>
          {t('admin.reservations.showMore')}
        </Button>
      ) : null}
    </div>
  );
}
