import type { PublicEvent } from '@pachamama/shared';
import { useTranslation } from 'react-i18next';
import { eventWhen } from '@/features/events/event-text';
import { useLang } from '../use-lang';

/** Date and hours of an event in two lines (restaurant time). */
export function EventDate({ event }: { event: PublicEvent }) {
  const { t } = useTranslation();
  const when = eventWhen(event, useLang());
  const lines = when.endDay
    ? [
        t('landing.events.from', { day: when.startDay, time: when.startTime }),
        t('landing.events.until', { day: when.endDay, time: when.endTime }),
      ]
    : [when.startDay, t('landing.events.hours', { from: when.startTime, to: when.endTime })];
  return (
    <>
      <span className="block">{lines[0]}</span>
      <span className="block">{lines[1]}</span>
    </>
  );
}
