import { publicPath } from '@pachamama/shared';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { PageHeader } from '@/components/public/page-header';
import { ReserveButton } from '@/components/public/reserve-button';
import { textLinkClass } from '@/components/public/styles';
import { useLang } from '@/components/public/use-lang';
import { useReveal } from '@/components/public/use-reveal';
import { usePageMeta } from '@/components/public/use-page-meta';

/** Shop page: "coming soon" (the shop process is not built yet, nothing is sold). */
export function ShopPage() {
  const { t } = useTranslation();
  const lang = useLang();
  const reveal = useReveal<HTMLElement>();
  usePageMeta(t('site.shop.title'), t('site.shop.description'));

  return (
    <>
      <PageHeader title={t('site.shop.title')} lead={t('site.shop.lead')} />
      <section ref={reveal} className="mx-auto max-w-6xl px-6 py-16 md:py-24">
        <p className="text-xs font-semibold tracking-[0.2em] text-aji-deep">
          {t('site.shop.eyebrow')}
        </p>
        <h2 className="mt-4 font-display text-3xl text-selva md:text-4xl">
          {t('site.shop.soonTitle')}
        </h2>
        <p className="mt-5 max-w-xl leading-7">{t('site.shop.soonText')}</p>
        <p className="mt-4 inline-block border border-selva/30 px-3 py-1 text-xs font-semibold tracking-wide text-selva">
          {t('site.soonBadge')}
        </p>
        <div className="mt-10 flex flex-wrap items-center gap-x-8 gap-y-4">
          <ReserveButton tone="onLight" />
          <Link to={publicPath('menu', lang)} className={textLinkClass}>
            {t('site.toMenu')}
          </Link>
        </div>
      </section>
    </>
  );
}
