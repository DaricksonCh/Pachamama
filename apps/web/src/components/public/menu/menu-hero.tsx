import { useTranslation } from 'react-i18next';
import { ArrowDown, FileText } from 'lucide-react';
import { menuPdfUrl } from '@/features/menu/pdf-url';
import { PillChip } from '../pill-button';
import { pillClass } from '../pill-styles';
import { useLang } from '../use-lang';

/** Green opening of the menu with the PDF download in the page's language. */
export function MenuHero() {
  const { t } = useTranslation();
  const lang = useLang();

  return (
    <section className="relative overflow-hidden bg-selva px-6 py-14 text-papel md:px-12 md:py-20">
      <svg
        className="absolute top-6 -right-12 hidden size-64 text-maiz/30 md:block"
        viewBox="0 0 200 200"
        fill="none"
        stroke="currentColor"
        aria-hidden="true"
      >
        <circle cx="100" cy="100" r="80" />
        <circle cx="100" cy="100" r="66" />
        <path d="m20 150 40-40 25 25 40-65 55 80M50 50l20 20m60-20 20 20" />
      </svg>
      <div className="relative mx-auto max-w-[1280px]">
        <p className="mb-5 text-xs font-semibold tracking-[.22em] text-maiz">
          {t('menuPage.eyebrow')}
        </p>
        <h1 className="font-display text-5xl leading-tight break-words hyphens-auto motion-safe:animate-hero-in md:text-7xl">
          {t('menuPage.title')}
        </h1>
        <p className="mt-5 max-w-xl text-base leading-8">{t('menuPage.subtitle')}</p>
        <div className="mt-7 flex flex-wrap gap-x-6 gap-y-3 text-sm">
          <span>{t('menuPage.metaDishes')}</span>
          <span aria-hidden="true" className="text-maiz">
            /
          </span>
          <span>{t('menuPage.metaPrices')}</span>
        </div>
        <a
          href={menuPdfUrl(lang)}
          target="_blank"
          rel="noopener noreferrer"
          className={pillClass({ tone: 'maiz', className: 'mt-9 gap-4' })}
        >
          <PillChip icon={FileText} hoverIcon={ArrowDown} tone="maiz" />
          <span className="flex flex-col leading-tight">
            <span>{t('menu.pdf')}</span>
            <span className="text-xs font-medium text-tierra/75">{t('menuPage.pdfMeta')}</span>
          </span>
          <span className="sr-only"> {t('menu.pdfHint')}</span>
        </a>
      </div>
    </section>
  );
}
