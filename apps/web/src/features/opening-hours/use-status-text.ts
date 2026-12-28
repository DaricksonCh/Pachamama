import {
  nextOpening,
  openingStatus,
  toRestaurantLocal,
  weekdayOfDate,
  weekSchedule,
  type PublicOpeningHours,
} from '@pachamama/shared';
import { useTranslation } from 'react-i18next';
import { useLang } from '@/components/public/use-lang';
import { formatDayMonth, weekdayNames } from './weekday-names';

/** One status sentence for today: open until…, opens at…, rest day or closed until… */
export function useStatusText(
  data: PublicOpeningHours,
  now: Date,
): { text: string; open: boolean } {
  const { t } = useTranslation();
  const lang = useLang();
  const status = openingStatus(now, data);

  if (status.state === 'open')
    return { open: true, text: t('home.visit.status.open', { time: status.closes }) };
  if (status.state === 'opensLater')
    return { open: false, text: t('home.visit.status.opensLater', { time: status.opens }) };
  if (status.state === 'closure')
    return {
      open: false,
      text: t('home.visit.status.closure', { date: formatDayMonth(lang, status.until) }),
    };

  const today = weekdayOfDate(toRestaurantLocal(now).date);
  const restDay = weekSchedule(data.hours).find((d) => d.weekday === today)?.ranges.length === 0;
  const next = nextOpening(now, data);
  const base = restDay ? t('home.visit.status.restDay') : t('home.visit.status.closed');
  if (!next) return { open: false, text: base };
  const when =
    next.daysAhead === 1
      ? t('home.visit.status.tomorrow')
      : weekdayNames(lang, 'long')[next.weekday];
  return {
    open: false,
    text: t('home.visit.status.next', { base, when, time: next.opens }),
  };
}
