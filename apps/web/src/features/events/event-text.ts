import { firstLocalizedText, type Language, type PublicEvent } from '@pachamama/shared';
import { intlLocale } from '@/lib/intl-locale';

export const eventTitle = (event: PublicEvent, lang: Language) =>
  firstLocalizedText(lang, { de: event.titleDe, es: event.titleEs, en: event.titleEn });

export const eventDescription = (event: PublicEvent, lang: Language) =>
  firstLocalizedText(lang, {
    de: event.descriptionDe,
    es: event.descriptionEs,
    en: event.descriptionEn,
  });

/** Days of an event as text; `endDay` is null when it lasts a single day. */
export function eventDays(event: Pick<PublicEvent, 'startsOn' | 'endsOn'>, lang: Language) {
  const day = new Intl.DateTimeFormat(intlLocale(lang), {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  });
  return {
    startDay: day.format(new Date(event.startsOn)),
    endDay: event.endsOn === event.startsOn ? null : day.format(new Date(event.endsOn)),
  };
}
