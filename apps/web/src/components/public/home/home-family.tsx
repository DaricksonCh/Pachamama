import { useTranslation } from 'react-i18next';
import { Photo } from '../photo';
import { ProvisionalMark } from '../provisional-mark';
import { useReveal } from '../use-reveal';

/**
 * Home block 5 (Figma): "Unsere Familie". The names, roles and contributions are placeholders until
 * the restaurant sends them (docs/pendientes.md), so the marker line carries a ProvisionalMark.
 */
export function HomeFamily() {
  const { t } = useTranslation();
  const textRef = useReveal<HTMLDivElement>();
  const photoRef = useReveal<HTMLDivElement>();

  return (
    <section aria-labelledby="family-title" className="bg-selva px-6 py-20 text-papel">
      <div className="mx-auto grid max-w-6xl gap-10 md:grid-cols-[.8fr_1.2fr] md:items-center">
        <div ref={textRef}>
          <p className="mb-4 text-xs tracking-[.2em] text-maiz uppercase">
            {t('landing.family.eyebrow')}
          </p>
          <h2 id="family-title" className="font-display text-4xl md:text-5xl">
            {t('landing.family.title')}
          </h2>
          <p className="mt-5 leading-8">{t('landing.family.text')}</p>
          <p className="mt-5 text-sm">
            [{t('landing.family.placeholder')}]<ProvisionalMark />
          </p>
        </div>
        <div
          ref={photoRef}
          className="relative isolate min-h-96 overflow-hidden rounded-t-[130px] [--reveal-delay:120ms]"
        >
          <Photo
            photo="equipo"
            alt={t('landing.family.photoAlt')}
            sizes="(min-width: 768px) 60vw, 100vw"
            className="absolute inset-0"
          />
        </div>
      </div>
    </section>
  );
}
