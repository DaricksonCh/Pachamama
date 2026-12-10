import { publicPath } from '@pachamama/shared';
import { useTranslation } from 'react-i18next';
import { useLang } from '../use-lang';
import { useReveal } from '../use-reveal';
import { CtaLink, eyebrowClass } from './cta-link';

/** Home block 8 (Figma): events teaser — no dates yet, a link to the events page. */
export function HomeEvents() {
  const { t } = useTranslation();
  const lang = useLang();
  const ref = useReveal<HTMLDivElement>();

  return (
    <section aria-labelledby="events-title" className="border-y border-selva/20 px-6 py-16">
      <div ref={ref} className="mx-auto max-w-6xl">
        <p className={eyebrowClass}>{t('landing.events.eyebrow')}</p>
        <div className="mt-4 flex flex-wrap items-center justify-between gap-6">
          <h2 id="events-title" className="font-display text-3xl text-selva">
            {t('landing.events.title')}
          </h2>
          <CtaLink to={publicPath('events', lang)} className="text-selva">
            {t('landing.events.link')}
          </CtaLink>
        </div>
      </div>
    </section>
  );
}
