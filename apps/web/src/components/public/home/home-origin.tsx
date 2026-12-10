import { useTranslation } from 'react-i18next';
import { Photo } from '../photo';
import { useReveal } from '../use-reveal';
import { eyebrowClass } from './cta-link';

/** Home block 4 (Figma): "Alles beginnt mit María" — the arch-shaped portrait and the origin. */
export function HomeOrigin() {
  const { t } = useTranslation();
  const photoRef = useReveal<HTMLDivElement>();
  const textRef = useReveal<HTMLDivElement>();

  return (
    <section
      aria-labelledby="origin-title"
      className="mx-auto grid max-w-6xl items-center gap-12 px-6 pb-20 md:grid-cols-2 md:gap-20 md:pb-28"
    >
      <div ref={photoRef} className="relative isolate min-h-[450px] overflow-hidden rounded-t-full">
        <Photo
          photo="mariaCochachin"
          alt={t('landing.origin.photoAlt')}
          sizes="(min-width: 768px) 45vw, 100vw"
          className="absolute inset-0 object-[55%_center]"
        />
      </div>
      <div ref={textRef} className="[--reveal-delay:120ms]">
        <p className={`${eyebrowClass} mb-5`}>{t('landing.origin.eyebrow')}</p>
        <h2
          id="origin-title"
          className="font-display text-4xl leading-tight text-selva md:text-5xl"
        >
          {t('landing.origin.title')}
        </h2>
        <p className="mt-6 leading-8">{t('landing.origin.text')}</p>
        <p className="mt-7 font-display text-2xl text-aji-deep italic">
          {t('landing.origin.signoff')}
        </p>
      </div>
    </section>
  );
}
