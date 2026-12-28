import {
  firstLocalizedText,
  type Language,
  type PublicEvent,
  RESTAURANT_TIME_ZONE,
  toRestaurantLocal,
} from '@pachamama/shared';
import { intlLocale } from '@/lib/intl-locale';

export const eventTitle = (event: PublicEvent, lang: Language) =>
  firstLocalizedText(lang, { de: event.titleDe, es: event.titleEs, en: event.titleEn });

export const eventDescription = (event: PublicEvent, lang: Language) =>
  firstLocalizedText(lang, {
    de: event.descriptionDe,
    es: event.descriptionEs,
    en: event.descriptionEn,
  });

const HOURS_24 = 24 * 3_600_000;

/**
 * Restaurant-local dates and times of an event. A night that ends after midnight is still one
 * evening ("Saturday, 19:00 to 01:00"); `endDay` is only set when it really spans several days.
 */
export function eventWhen(event: Pick<PublicEvent, 'startsAt' | 'endsAt'>, lang: Language) {
  const start = new Date(event.startsAt);
  const end = new Date(event.endsAt);
  const day = new Intl.DateTimeFormat(intlLocale(lang), {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: RESTAURANT_TIME_ZONE,
  });
  const from = toRestaurantLocal(start);
  const to = toRestaurantLocal(end);
  const oneEvening =
    from.date === to.date || (end.getTime() - start.getTime() < HOURS_24 && to.time <= '06:00');
  return {
    startDay: day.format(start),
    startTime: from.time,
    endDay: oneEvening ? null : day.format(end),
    endTime: to.time,
  };
}
