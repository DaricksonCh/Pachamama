import { Sun } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useReveal } from '../use-reveal';
import { eyebrowClass } from './cta-link';

/** Home block 3 (Figma): "Pachamama · Mutter Erde" — what the name means. */
export function HomeEarth() {
  const { t } = useTranslation();
  const ref = useReveal<HTMLElement>();

  return (
    <section
      ref={ref}
      aria-labelledby="earth-title"
      className="mx-auto max-w-3xl px-6 py-20 text-center md:py-24"
    >
      <Sun
        aria-hidden="true"
        className="mx-auto mb-6 size-12 text-aji-deep motion-safe:animate-[spin_40s_linear_infinite]"
        strokeWidth={1.5}
      />
      <p className={`${eyebrowClass} mb-5`}>{t('landing.earth.eyebrow')}</p>
      <h2 id="earth-title" className="font-display text-4xl text-selva md:text-5xl">
        {t('landing.earth.title')}
      </h2>
      <p className="mt-6 text-base leading-8">{t('landing.earth.text')}</p>
    </section>
  );
}
