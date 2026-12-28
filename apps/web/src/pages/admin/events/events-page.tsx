import { type AdminEvent, type AdminEventState, toRestaurantLocal } from '@pachamama/shared';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { toast } from 'sonner';
import { type Column, DataTable } from '@/components/admin/data-table';
import { FilterBar, SearchField, SelectField } from '@/components/admin/filter-bar';
import { usePager } from '@/components/admin/pager';
import { useLang } from '@/components/public/use-lang';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { useCurrentUser } from '@/features/auth/use-current-user';
import { useAdminEvents, useDeleteEvent, useUpdateEvent } from '@/features/events/api';
import { eventDays, eventTitle } from '@/features/events/event-text';
import { StatusBadge } from '@/features/menu/status-badge';
import { useNow } from '@/features/opening-hours/use-now';
import { useDebounced } from '@/lib/use-debounced';

/** Listado de eventos: el estado dice lo que ve el cliente (visible, oculto o terminado). */
export function EventsPage() {
  const { t } = useTranslation();
  const lang = useLang();
  const today = toRestaurantLocal(useNow()).date;
  const isAdmin = useCurrentUser().data?.role === 'admin';
  const update = useUpdateEvent();
  const remove = useDeleteEvent();
  const [toDelete, setToDelete] = useState<AdminEvent | null>(null);
  const [search, setSearch] = useState('');
  const [state, setState] = useState<AdminEventState | ''>('');
  const q = useDebounced(search.trim());
  const pager = usePager(`${state}|${q}`);
  const { data, isError, isPlaceholderData, refetch } = useAdminEvents(
    { state: state || undefined, q: q || undefined },
    pager.value,
  );

  /** Sin título, el evento se nombra por su fecha. */
  const nameOf = (event: AdminEvent) =>
    eventTitle(event, lang)?.text ??
    t('admin.events.untitled', { date: eventDays(event, lang).startDay });

  const toggle = async (event: AdminEvent) => {
    const status = event.status === 'visible' ? 'hidden' : 'visible';
    try {
      await update.mutateAsync({ id: event.id, data: { status } });
      toast.success(
        t(status === 'visible' ? 'admin.events.nowVisible' : 'admin.events.nowHidden', {
          name: nameOf(event),
        }),
      );
    } catch {
      toast.error(t('admin.menu.errors.saveFailed'));
    }
  };

  const confirmDelete = async () => {
    if (!toDelete) return;
    try {
      await remove.mutateAsync(toDelete.id);
      toast.success(t('admin.events.deleted'));
    } catch {
      toast.error(t('admin.events.deleteFailed'));
    }
    setToDelete(null);
  };

  const stateOf = (event: AdminEvent): AdminEventState =>
    event.endsOn < today ? 'ended' : event.status;
  const active = search !== '' || state !== '';
  const columns: Column<AdminEvent>[] = [
    {
      key: 'image',
      header: t('admin.events.form.image'),
      cell: (event) => (
        <img
          src={event.image.url.w400}
          alt=""
          loading="lazy"
          className="h-20 w-16 object-contain"
        />
      ),
    },
    {
      key: 'event',
      header: t('admin.events.columns.event'),
      cell: (event) => {
        const title = eventTitle(event, lang);
        const { startDay, endDay } = eventDays(event, lang);
        return (
          <>
            {title ? (
              <span lang={title.lang} className="block font-medium">
                {title.text}
              </span>
            ) : null}
            <span className="block">{startDay}</span>
            {endDay ? (
              <span className="block text-muted-foreground">
                {t('admin.events.until', { end: endDay })}
              </span>
            ) : null}
          </>
        );
      },
    },
    {
      key: 'status',
      header: t('admin.events.columns.status'),
      cell: (event) =>
        stateOf(event) === 'ended' ? (
          <Badge variant="outline">{t('admin.events.ended')}</Badge>
        ) : (
          <StatusBadge status={event.status} />
        ),
    },
    {
      key: 'actions',
      header: t('admin.events.columns.actions'),
      cell: (event) => {
        const name = nameOf(event);
        const ended = stateOf(event) === 'ended';
        return (
          <div className="flex flex-wrap items-center gap-2">
            <Button asChild variant="outline" size="sm">
              <Link
                to={`/admin/events/${event.id}`}
                aria-label={t(isAdmin ? 'admin.menu.editNamed' : 'admin.menu.viewNamed', {
                  name,
                })}
              >
                {t(isAdmin ? 'admin.menu.edit' : 'admin.menu.view')}
              </Link>
            </Button>
            {isAdmin ? (
              <>
                {ended ? null : (
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={update.isPending}
                    aria-label={t(
                      event.status === 'visible'
                        ? 'admin.menu.dishes.hideNamed'
                        : 'admin.menu.dishes.showNamed',
                      { name },
                    )}
                    onClick={() => void toggle(event)}
                  >
                    {t(
                      event.status === 'visible'
                        ? 'admin.menu.dishes.hide'
                        : 'admin.menu.dishes.show',
                    )}
                  </Button>
                )}
                <Button
                  variant="outline"
                  size="sm"
                  aria-label={t('admin.events.deleteNamed', { name })}
                  onClick={() => setToDelete(event)}
                >
                  {t('admin.events.delete')}
                </Button>
              </>
            ) : null}
          </div>
        );
      },
    },
  ];

  return (
    <section className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-3xl font-bold">{t('admin.events.title')}</h1>
        {isAdmin ? (
          <Button asChild>
            <Link to="/admin/events/new">{t('admin.events.new')}</Link>
          </Button>
        ) : null}
      </div>
      <p className="max-w-prose text-muted-foreground">{t('admin.events.intro')}</p>

      <FilterBar
        label={t('admin.table.filters')}
        active={active}
        onReset={() => {
          setSearch('');
          setState('');
        }}
      >
        <SearchField label={t('admin.table.search')} value={search} onChange={setSearch} />
        <SelectField
          label={t('admin.events.columns.status')}
          value={state}
          onChange={(value) => setState(value as AdminEventState | '')}
        >
          <option value="">{t('admin.table.allStatuses')}</option>
          <option value="visible">{t('admin.menu.status.visible')}</option>
          <option value="hidden">{t('admin.menu.status.hidden')}</option>
          <option value="ended">{t('admin.events.ended')}</option>
        </SelectField>
      </FilterBar>

      <DataTable
        caption={t('admin.events.title')}
        columns={columns}
        rows={data?.data}
        total={data?.total}
        pager={pager}
        isRefreshing={isPlaceholderData}
        rowKey={(event) => event.id}
        isError={isError}
        onRetry={() => void refetch()}
        countLabel={(count) => t('admin.table.count', { count })}
        emptyText={t(q || state ? 'admin.table.emptyFiltered' : 'admin.events.empty')}
      />

      <AlertDialog open={toDelete !== null} onOpenChange={(open) => !open && setToDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {t('admin.events.deleteTitle', { name: toDelete ? nameOf(toDelete) : '' })}
            </AlertDialogTitle>
            <AlertDialogDescription>{t('admin.events.deleteDescription')}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t('admin.menu.cancel')}</AlertDialogCancel>
            <AlertDialogAction
              disabled={remove.isPending}
              onClick={(e) => {
                e.preventDefault();
                void confirmDelete();
              }}
            >
              {t('admin.events.delete')}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </section>
  );
}
