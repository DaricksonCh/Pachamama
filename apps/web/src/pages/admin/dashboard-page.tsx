import { toRestaurantLocal } from '@pachamama/shared';
import { CalendarOff, FileText, PartyPopper, Plus } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { useLang } from '@/components/public/use-lang';
import { Button } from '@/components/ui/button';
import { useCurrentUser } from '@/features/auth/use-current-user';
import { useDashboard } from '@/features/dashboard/api';
import { ContentGaps } from '@/features/dashboard/content-gaps';
import { TodayArrivals } from '@/features/dashboard/today-arrivals';
import { WeekOverview } from '@/features/dashboard/week-overview';
import { WorkQueue } from '@/features/dashboard/work-queue';
import { LoadError, LoadingBlock } from '@/features/menu/load-states';
import { menuPdfUrl } from '@/features/menu/pdf-url';
import { useOpeningHours } from '@/features/opening-hours/api';
import { useNow } from '@/features/opening-hours/use-now';
import { OpeningStatusText } from '@/features/opening-hours/opening-status-text';
import { formatDateLabel, formatLocalTime } from '@/features/reservations/dates';

const ADMIN_LINKS = [
  { to: '/admin/menu/dishes/new', icon: Plus, labelKey: 'admin.dashboard.newDish' },
  { to: '/admin/events/new', icon: PartyPopper, labelKey: 'admin.dashboard.newEvent' },
  {
    to: '/admin/reservations/settings?tab=closures',
    icon: CalendarOff,
    labelKey: 'admin.dashboard.addClosure',
  },
];

/** Inicio del panel: primero lo pendiente, al lado el día y debajo la semana y el contenido. */
export function DashboardPage() {
  const { t } = useTranslation();
  const lang = useLang();
  const { data: user } = useCurrentUser();
  const hours = useOpeningHours();
  const { data, dataUpdatedAt, isError, refetch } = useDashboard();
  const now = useNow();
  const today = toRestaurantLocal(now).date;

  let content = <LoadingBlock rows={['h-72', 'h-56', 'h-32']} className="space-y-6" />;
  if (data) {
    content = (
      <>
        {isError ? (
          // Sin este aviso, un "Todo al día" antiguo parecería actual.
          <div className="flex flex-wrap items-center gap-3 rounded-lg border border-destructive bg-card px-4 py-3">
            <p role="alert" className="font-medium text-destructive">
              {t('admin.dashboard.stale', {
                time: formatLocalTime(new Date(dataUpdatedAt).toISOString(), lang),
              })}
            </p>
            <Button variant="outline" onClick={() => void refetch()}>
              {t('admin.retry')}
            </Button>
          </div>
        ) : null}
        <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)]">
          <WorkQueue data={data} today={today} />
          <TodayArrivals data={data.today} today={today} />
        </div>
        <WeekOverview week={data.week} />
        <ContentGaps gaps={data.gaps} />
      </>
    );
  } else if (isError) {
    content = <LoadError onRetry={() => void refetch()} />;
  }

  return (
    <div className="space-y-8">
      <header className="flex flex-wrap items-end justify-between gap-x-6 gap-y-4">
        <div className="space-y-1">
          <h1 className="font-display text-3xl font-bold">
            {t('admin.dashboard.welcome', { name: user?.name ?? '' })}
          </h1>
          <p className="text-muted-foreground first-letter:uppercase">
            {formatDateLabel(today, lang)}
          </p>
          {hours.data ? <OpeningStatusText data={hours.data} now={now} /> : null}
        </div>
        <div className="flex flex-wrap gap-2">
          {user?.role === 'admin'
            ? ADMIN_LINKS.map(({ to, icon: Icon, labelKey }) => (
                <Button key={to} asChild variant="outline" className="max-sm:h-11">
                  <Link to={to}>
                    <Icon aria-hidden="true" />
                    {t(labelKey)}
                  </Link>
                </Button>
              ))
            : null}
          <Button asChild variant="outline" className="max-sm:h-11">
            <a href={menuPdfUrl(lang)} target="_blank" rel="noopener noreferrer">
              <FileText aria-hidden="true" />
              {t('admin.dashboard.viewPdf')}
              <span className="sr-only">{t('admin.nav.opensInNewTab')}</span>
            </a>
          </Button>
        </div>
      </header>
      {content}
    </div>
  );
}
