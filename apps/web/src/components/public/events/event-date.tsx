import type { PublicEvent } from '@pachamama/shared';
import { useTranslation } from 'react-i18next';
import { eventDays } from '@/features/events/event-text';
import { useLang } from '../use-lang';

/** Day of an event, or its first and last day in two lines. */
export function EventDate({ event }: { event: PublicEvent }) {
  const { t } = useTranslation();
  const { startDay, endDay } = eventDays(event, useLang());
  if (!endDay) return <span className="block">{startDay}</span>;
  return (
    <>
      <span className="block">{t('landing.events.from', { day: startDay })}</span>
      <span className="block">{t('landing.events.until', { day: endDay })}</span>
    </>
  );
}
