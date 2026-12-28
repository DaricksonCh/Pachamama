import type { AdminEvent } from '@pachamama/shared';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { toast } from 'sonner';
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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { useCurrentUser } from '@/features/auth/use-current-user';
import { useAdminEvents, useDeleteEvent, useUpdateEvent } from '@/features/events/api';
import { eventTitle, eventWhen } from '@/features/events/event-text';
import { LoadError, LoadingBlock } from '@/features/menu/load-states';
import { StatusBadge } from '@/features/menu/status-badge';
import { useNow } from '@/features/opening-hours/use-now';

/** Listado de eventos: el estado dice lo que ve el cliente (visible, oculto o terminado). */
export function EventsPage() {
  const { t } = useTranslation();
  const lang = useLang();
  const now = useNow();
  const isAdmin = useCurrentUser().data?.role === 'admin';
  const { data, isPending, isError, refetch } = useAdminEvents();
  const update = useUpdateEvent();
  const remove = useDeleteEvent();
  const [toDelete, setToDelete] = useState<AdminEvent | null>(null);

  /** Sin título, el evento se nombra por su fecha. */
  const nameOf = (event: AdminEvent) =>
    eventTitle(event, lang)?.text ??
    t('admin.events.untitled', { date: eventWhen(event, lang).startDay });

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

  let content;
  if (isPending) {
    content = <LoadingBlock rows={['h-20', 'h-20']} />;
  } else if (isError) {
    content = <LoadError onRetry={() => void refetch()} />;
  } else if (data.length === 0) {
    content = <p className="text-muted-foreground">{t('admin.events.empty')}</p>;
  } else {
    content = (
      <Table>
        <caption className="sr-only">{t('admin.events.title')}</caption>
        <TableHeader>
          <TableRow>
            <TableHead>{t('admin.events.form.image')}</TableHead>
            <TableHead>{t('admin.events.columns.event')}</TableHead>
            <TableHead>{t('admin.events.columns.status')}</TableHead>
            <TableHead>{t('admin.events.columns.actions')}</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {data.map((event) => {
            const name = nameOf(event);
            const title = eventTitle(event, lang);
            const when = eventWhen(event, lang);
            const ended = Date.parse(event.endsAt) <= now.getTime();
            return (
              <TableRow key={event.id}>
                <TableCell>
                  <img
                    src={event.image.url.w400}
                    alt=""
                    loading="lazy"
                    className="h-20 w-16 object-contain"
                  />
                </TableCell>
                <TableCell>
                  {title ? (
                    <span lang={title.lang} className="block font-medium">
                      {title.text}
                    </span>
                  ) : null}
                  <span className="block">
                    {when.startDay}, {when.startTime}
                  </span>
                  <span className="block text-muted-foreground">
                    {t('admin.events.until', {
                      end: when.endDay ? `${when.endDay}, ${when.endTime}` : when.endTime,
                    })}
                  </span>
                </TableCell>
                <TableCell>
                  {ended ? (
                    <Badge variant="outline">{t('admin.events.ended')}</Badge>
                  ) : (
                    <StatusBadge status={event.status} />
                  )}
                </TableCell>
                <TableCell>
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
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    );
  }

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

      {content}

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
