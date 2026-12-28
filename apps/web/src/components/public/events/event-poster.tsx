import type { PublicEvent } from '@pachamama/shared';
import { useTranslation } from 'react-i18next';
import { eventTitle, eventWhen } from '@/features/events/event-text';
import { cn } from '@/lib/utils';
import { useLang } from '../use-lang';

/**
 * The event image hanging from a cord, like a poster on the restaurant's wall. It is never
 * cropped: the box takes the image's own proportions and only its height is limited.
 */
export function EventPoster({
  event,
  maxHeight,
  sizes,
  eager = false,
  className,
}: {
  event: PublicEvent;
  /** CSS length, e.g. "55dvh". */
  maxHeight: string;
  sizes: string;
  eager?: boolean;
  className?: string;
}) {
  const { t } = useTranslation();
  const lang = useLang();
  const title = eventTitle(event, lang);
  const { url, width, height } = event.image;

  return (
    <div
      className={cn('mx-auto', className)}
      style={{ width: `min(100%, calc(${maxHeight} * ${width / height}))` }}
    >
      <svg
        aria-hidden="true"
        focusable="false"
        viewBox="0 0 100 40"
        preserveAspectRatio="none"
        className="mx-auto block h-10 w-3/5 fill-none stroke-current"
      >
        <path d="M1 40 50 2 99 40" strokeWidth="2" vectorEffect="non-scaling-stroke" />
      </svg>
      <img
        src={url.w800}
        srcSet={`${url.w400} 400w, ${url.w800} 800w, ${url.w1600} 1600w`}
        sizes={sizes}
        width={width}
        height={height}
        loading={eager ? 'eager' : 'lazy'}
        alt={
          title
            ? t('landing.events.posterAlt', { title: title.text })
            : t('landing.events.posterAltUntitled', { date: eventWhen(event, lang).startDay })
        }
        className="block h-auto w-full bg-selva/10 shadow-[0_14px_34px_-8px_rgba(31,42,29,.55)]"
      />
    </div>
  );
}
