import { ArrowRight } from 'lucide-react';
import { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { cn } from '@/lib/utils';
import { Photo, type PhotoKey } from '../photo';
import { useReveal } from '../use-reveal';
import { eyebrowClass } from './cta-link';

const SLIDES: { key: 'family' | 'terrace' | 'ambience'; photo: PhotoKey }[] = [
  { key: 'family', photo: 'figmaFamily' },
  { key: 'terrace', photo: 'figmaTerrace' },
  { key: 'ambience', photo: 'figmaAmbience' },
];

const roundBtn =
  'group flex min-h-11 min-w-11 items-center justify-center rounded-full transition-colors hover:bg-selva/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-aji-deep';

/**
 * Home block 6 (Figma): "Momentos", a photo carousel. It never moves on its own (WCAG 2.2.2):
 * only the buttons, the dots and a swipe change the photo. The slide change is a CSS transition
 * that is switched off with prefers-reduced-motion.
 */
export function HomeMoments() {
  const { t } = useTranslation();
  const ref = useReveal<HTMLDivElement>();
  const [current, setCurrent] = useState(0);
  const touchStart = useRef<number | null>(null);
  const total = SLIDES.length;

  const goTo = (index: number) => setCurrent((index + total) % total);

  return (
    <section
      aria-roledescription={t('landing.moments.roledescription')}
      aria-labelledby="moments-title"
      className="bg-papel px-5 py-14 md:px-10 md:py-20"
    >
      <div ref={ref} className="mx-auto max-w-6xl">
        <div className="mb-7">
          <p className={`${eyebrowClass} mb-3`}>{t('landing.moments.eyebrow')}</p>
          <h2 id="moments-title" className="font-display text-3xl text-selva md:text-4xl">
            {t('landing.moments.title')}
          </h2>
        </div>

        <div
          className="overflow-hidden rounded-t-[60px] md:rounded-t-[100px]"
          onTouchStart={(e) => {
            touchStart.current = e.touches[0]?.clientX ?? null;
          }}
          onTouchEnd={(e) => {
            const start = touchStart.current;
            touchStart.current = null;
            const end = e.changedTouches[0]?.clientX;
            if (start === null || end === undefined) return;
            if (Math.abs(end - start) > 45) goTo(current + (end < start ? 1 : -1));
          }}
        >
          <div
            className="flex ease-in-out motion-safe:transition-transform motion-safe:duration-700"
            style={{ transform: `translateX(-${current * 100}%)` }}
          >
            {SLIDES.map((slide, i) => (
              <div
                key={slide.key}
                role="group"
                aria-roledescription={t('landing.moments.slide')}
                aria-label={`${i + 1} / ${total}`}
                aria-hidden={current !== i}
                className="relative aspect-[3/2] w-full min-w-0 shrink-0 md:aspect-[16/9]"
              >
                <Photo
                  photo={slide.photo}
                  alt={t(`landing.moments.slides.${slide.key}.alt`)}
                  sizes="(min-width: 1152px) 1152px, 100vw"
                  className="absolute inset-0 object-[55%_center]"
                />
              </div>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-selva/20 py-5">
          <p aria-live="polite" aria-atomic="true" className="text-sm font-medium text-selva">
            <span className="mr-3 text-xs">
              {String(current + 1).padStart(2, '0')} / {String(total).padStart(2, '0')}
            </span>
            {t(`landing.moments.slides.${SLIDES[current]?.key ?? 'family'}.caption`)}
          </p>
          <div className="flex items-center gap-2">
            <button
              type="button"
              aria-label={t('landing.moments.prev')}
              onClick={() => goTo(current - 1)}
              className={cn(roundBtn, 'rotate-180 border border-selva/30 text-selva')}
            >
              <ArrowRight aria-hidden="true" className="size-5" strokeWidth={1.5} />
            </button>
            {SLIDES.map((slide, i) => (
              <button
                key={slide.key}
                type="button"
                aria-label={t('landing.moments.goTo', { n: i + 1 })}
                aria-pressed={current === i}
                onClick={() => goTo(i)}
                className={roundBtn}
              >
                <span
                  aria-hidden="true"
                  className={cn(
                    'h-2.5 rounded-full motion-safe:transition-all',
                    current === i ? 'w-7 bg-selva' : 'w-2.5 bg-selva/40 group-hover:bg-selva/70',
                  )}
                />
              </button>
            ))}
            <button
              type="button"
              aria-label={t('landing.moments.next')}
              onClick={() => goTo(current + 1)}
              className={cn(roundBtn, 'border border-selva/30 text-selva')}
            >
              <ArrowRight aria-hidden="true" className="size-5" strokeWidth={1.5} />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
