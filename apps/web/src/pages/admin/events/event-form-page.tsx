import { ArrowLeft } from 'lucide-react';
import { useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate, useParams } from 'react-router';
import { useCurrentUser } from '@/features/auth/use-current-user';
import { useAdminEvent } from '@/features/events/api';
import { EventForm } from '@/features/events/event-form';
import { LoadError, LoadingBlock } from '@/features/menu/load-states';
import { ApiError } from '@/lib/api';

const LIST = '/admin/events';

export function EventFormPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const params = useParams();
  const isNew = params.id === undefined;
  const id = Number(params.id);
  const validId = Number.isInteger(id) && id > 0;
  const query = useAdminEvent(validId ? id : undefined);
  const readOnly = useCurrentUser().data?.role !== 'admin';
  const goBack = useCallback(() => void navigate(LIST), [navigate]);

  let body;
  if (isNew) {
    body = readOnly ? (
      <p role="alert">{t('admin.menu.errors.forbidden')}</p>
    ) : (
      <EventForm onSaved={goBack} />
    );
  } else if (!validId || (query.error instanceof ApiError && query.error.status === 404)) {
    body = <p role="alert">{t('admin.events.notFound')}</p>;
  } else if (query.isPending) {
    body = <LoadingBlock rows={['h-32', 'h-9', 'h-9', 'h-20']} className="max-w-3xl space-y-4" />;
  } else if (query.isError) {
    body = <LoadError onRetry={() => void query.refetch()} />;
  } else {
    body = <EventForm event={query.data} readOnly={readOnly} onSaved={goBack} />;
  }

  return (
    <section className="space-y-6">
      <div className="space-y-2">
        <Link
          to={LIST}
          className="inline-flex items-center gap-1 text-sm text-muted-foreground underline-offset-4 hover:underline"
        >
          <ArrowLeft className="size-4" aria-hidden="true" />
          {t('admin.events.backToList')}
        </Link>
        <h1 className="font-display text-3xl font-bold">
          {t(isNew ? 'admin.events.new' : 'admin.events.edit')}
        </h1>
      </div>
      {body}
    </section>
  );
}
