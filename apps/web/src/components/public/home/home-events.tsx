import type { PublicEvent } from '@pachamama/shared';
import { useTranslation } from 'react-i18next';
import { usePublicEvents } from '@/features/events/api';
import { eventDescription, eventTitle } from '@/features/events/event-text';
import { EventDate } from '../events/event-date';
import { EventPoster } from '../events/event-poster';
import { pillClass } from '../pill-styles';
import { ReserveButton } from '../reserve-button';
import { useLang } from '../use-lang';
import { useReveal } from '../use-reveal';
import { eyebrowClass } from './cta-link';
import { HomeBlockSkeleton } from './home-skeleton';

function EventItem({ event }: { event: PublicEvent }) {
  const lang = useLang();
  const ref = useReveal<HTMLLIElement>();
  const title = eventTitle(event, lang);
  const description = eventDescription(event, lang);

  return (
    <li ref={ref} className="grid items-center gap-8 md:grid-cols-2 md:gap-16">
      <div className="w-full text-aji-deep">
        <EventPoster
          event={event}
          maxHeight="34rem"
          sizes="(min-width: 72rem) 32rem, (min-width: 48rem) 45vw, 90vw"
        />
      </div>
      <div className="flex flex-col items-start gap-5">
        {title ? (
          <h3 lang={title.lang} className="font-display text-3xl text-selva md:text-4xl">
            {title.text}
          </h3>
        ) : null}
        {description ? (
          <p lang={description.lang} className="max-w-prose leading-7 whitespace-pre-line">
            {description.text}
          </p>
        ) : null}
        <p className="font-semibold">
          <EventDate event={event} />
        </p>
        <ReserveButton tone="onLight" />
      </div>
    </li>
  );
}

/** Home block 8: the coming events, or a line saying that new dates will follow (ADR 0021). */
export function HomeEvents() {
  const { t } = useTranslation();
  const { data, isPending, isError, refetch } = usePublicEvents();

  if (isPending) {
    return (
      <div role="status" aria-busy="true">
        <HomeBlockSkeleton />
        <span className="sr-only">{t('landing.events.loading')}</span>
      </div>
    );
  }
  // A failed refresh keeps the events already loaded.
  const failed = isError && !data;
  const events = data ?? [];

  return (
    <section aria-labelledby="events-title" className="border-y border-selva/20 px-6 py-16">
      <div className="mx-auto max-w-6xl">
        {events.length > 0 ? (
          <>
            <h2 id="events-title" className={eyebrowClass}>
              {t('landing.events.eyebrow')}
            </h2>
            <ul className="mt-6 space-y-20">
              {events.map((event) => (
                <EventItem key={event.id} event={event} />
              ))}
            </ul>
          </>
        ) : (
          <>
            <p className={eyebrowClass}>{t('landing.events.eyebrow')}</p>
            <h2 id="events-title" className="mt-4 font-display text-3xl text-selva">
              {t(failed ? 'landing.events.error' : 'landing.events.title')}
            </h2>
            {failed ? (
              <button
                type="button"
                onClick={() => void refetch()}
                className={pillClass({ tone: 'outline', withIcon: false, className: 'mt-6' })}
              >
                {t('landing.events.retry')}
              </button>
            ) : null}
          </>
        )}
      </div>
    </section>
  );
}
