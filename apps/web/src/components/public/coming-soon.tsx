import { publicPath } from '@pachamama/shared';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { PageHeader } from './page-header';
import { ReserveButton } from './reserve-button';
import { textLinkClass } from './styles';
import { useLang } from './use-lang';
import { useReveal } from './use-reveal';
import { usePageMeta } from './use-page-meta';

/** Simple "coming soon" page used by Events and Shop (green header like the Figma menu page). */
export function ComingSoon({ section }: { section: 'events' | 'shop' }) {
  const { t } = useTranslation();
  const lang = useLang();
  const reveal = useReveal<HTMLElement>();
  usePageMeta(t(`site.${section}.title`), t(`site.${section}.description`));

  return (
    <>
      <PageHeader title={t(`site.${section}.title`)} lead={t(`site.${section}.lead`)} />
      <section ref={reveal} className="mx-auto max-w-6xl px-6 py-16 md:py-24">
        <p className="text-xs font-semibold tracking-[0.2em] text-aji-deep">
          {t(`site.${section}.eyebrow`)}
        </p>
        <h2 className="mt-4 font-display text-3xl text-selva md:text-4xl">
          {t(`site.${section}.soonTitle`)}
        </h2>
        <p className="mt-5 max-w-xl leading-7">{t(`site.${section}.soonText`)}</p>
        <p className="mt-4 inline-block border border-selva/30 px-3 py-1 text-xs font-semibold tracking-wide text-selva">
          {t('site.soonBadge')}
        </p>
        <div className="mt-10 flex flex-wrap items-center gap-x-8 gap-y-4">
          <ReserveButton tone="onLight" className="rounded-sm" />
          <Link to={publicPath('menu', lang)} className={textLinkClass}>
            {t('site.toMenu')}
          </Link>
        </div>
      </section>
    </>
  );
}
