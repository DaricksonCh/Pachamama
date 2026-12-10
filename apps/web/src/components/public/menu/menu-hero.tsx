import { useTranslation } from 'react-i18next';
import { menuPdfUrl } from '@/features/menu/pdf-url';
import { useLang } from '../use-lang';

/** Green opening of the menu with the PDF downloads (current language first, then the other). */
export function MenuHero() {
  const { t } = useTranslation();
  const lang = useLang();
  const other = lang === 'de' ? 'es' : 'de';
  const link =
    'inline-flex min-h-11 items-center rounded-md px-5 py-2.5 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-maiz';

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
        <div className="mt-8 flex flex-wrap gap-3">
          <a
            href={menuPdfUrl(lang)}
            target="_blank"
            rel="noopener noreferrer"
            className={`${link} bg-maiz text-tierra hover:bg-maiz/90`}
          >
            {t('menu.pdf')}
            <span className="sr-only"> {t('menu.pdfHint')}</span>
          </a>
          <a
            href={menuPdfUrl(other)}
            target="_blank"
            rel="noopener noreferrer"
            lang={other}
            className={`${link} border border-papel/50 hover:bg-papel/10`}
          >
            {t(`menuPage.pdfOther.${other}`)}
            <span className="sr-only"> {t('menu.pdfHint')}</span>
          </a>
        </div>
      </div>
    </section>
  );
}
