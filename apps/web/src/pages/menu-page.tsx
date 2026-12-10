import { ALLERGENS, type AllergenCode, type Language, type PublicMenu } from '@pachamama/shared';
import { RotateCcw } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { MenuFilters } from '@/components/public/menu/menu-filters';
import {
  ALLERGENS_ANCHOR,
  buildSections,
  navIds,
  type DietFilter,
} from '@/components/public/menu/menu-groups';
import { MenuHero } from '@/components/public/menu/menu-hero';
import { MenuBar, MenuSidebar } from '@/components/public/menu/menu-nav';
import { MenuSection } from '@/components/public/menu/menu-section';
import { PillChip } from '@/components/public/pill-button';
import { pillClass } from '@/components/public/pill-styles';
import { textLinkClass } from '@/components/public/styles';
import { useLang } from '@/components/public/use-lang';
import { useScrollSpy } from '@/components/public/menu/use-scroll-spy';
import { usePageMeta } from '@/components/public/use-page-meta';
import { Skeleton } from '@/components/ui/skeleton';
import { menuPdfUrl } from '@/features/menu/pdf-url';
import { usePublicMenu } from '@/features/menu/public-api';

/** Text link to the PDF, used where the hero is not enough (empty menu). */
function PdfLink() {
  const { t } = useTranslation();
  const lang = useLang();
  return (
    <a href={menuPdfUrl(lang)} target="_blank" rel="noopener noreferrer" className={textLinkClass}>
      {t('menu.pdf')}
      <span className="sr-only"> {t('menu.pdfHint')}</span>
    </a>
  );
}

function MenuSkeleton() {
  const { t } = useTranslation();
  return (
    <div
      aria-busy="true"
      className="mx-auto max-w-[1440px] space-y-12 px-4 py-12 md:px-10 lg:px-14"
      data-testid="menu-loading"
    >
      <p role="status" className="sr-only">
        {t('menu.loading')}
      </p>
      {[0, 1].map((group) => (
        <div key={group} className="space-y-6">
          <Skeleton className="block h-20 w-full" />
          {[0, 1, 2].map((row) => (
            <div key={row} className="space-y-2">
              <Skeleton className="block h-6 w-2/3 max-w-sm" />
              <Skeleton className="block h-4 w-full max-w-xl" />
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}

/** Number of category blocks mounted at once; the rest wait until they get near the viewport. */
const EAGER_SECTIONS = 2;

function MenuContent({ menu, lang }: { menu: PublicMenu; lang: Language }) {
  const { t } = useTranslation();
  const [query, setQuery] = useState('');
  const [diet, setDiet] = useState<DietFilter>('all');
  const sections = useMemo(
    () => buildSections(menu.categories, query, diet),
    [menu.categories, query, diet],
  );
  const active = useScrollSpy(navIds(sections, true));
  const total = sections.reduce((sum, s) => sum + s.dishes.length, 0);
  const filtering = query.trim() !== '' || diet !== 'all';
  const used = useMemo(
    () =>
      [
        ...new Set(menu.categories.flatMap((c) => c.dishes.flatMap((d) => d.allergens))),
      ].sort() as AllergenCode[],
    [menu.categories],
  );

  return (
    <div className="bg-papel">
      <MenuBar sections={sections} lang={lang} showAllergens active={active} />
      <div className="mx-auto grid max-w-[1440px] gap-10 px-4 py-9 md:px-10 lg:grid-cols-[220px_minmax(0,1fr)] lg:gap-12 lg:px-14 lg:py-12">
        <MenuSidebar sections={sections} lang={lang} showAllergens active={active} />
        <div className="min-w-0">
          <MenuFilters
            query={query}
            diet={diet}
            count={total}
            onQuery={setQuery}
            onDiet={setDiet}
          />
          {total === 0 && filtering ? (
            <div className="mb-10 rounded-xl border border-selva/20 p-8">
              <h2 className="font-display text-3xl text-selva">{t('menuPage.noResultsTitle')}</h2>
              <button
                type="button"
                onClick={() => {
                  setQuery('');
                  setDiet('all');
                }}
                className="mt-4 min-h-11 text-sm text-aji-deep underline underline-offset-4 transition-colors hover:text-selva focus-visible:outline-2 focus-visible:outline-offset-2"
              >
                {t('menuPage.resetFilters')}
              </button>
            </div>
          ) : null}
          {sections.map((section, index) => (
            <MenuSection
              key={section.anchor}
              section={section}
              lang={lang}
              groupStart={index === 0 || section.group !== sections[index - 1]!.group}
              filtering={filtering}
              eager={index < EAGER_SECTIONS || filtering}
            />
          ))}
          <section
            id={ALLERGENS_ANCHOR}
            aria-labelledby="allergen-legend-title"
            className="scroll-mt-[calc(var(--site-header-h,0px)+4.5rem)] rounded-xl bg-selva p-6 text-papel md:p-9 lg:scroll-mt-[calc(var(--site-header-h,0px)+1.5rem)]"
          >
            <p className="mb-4 text-xs font-semibold tracking-[.2em] text-maiz">
              {t('menuPage.allergensKicker')}
            </p>
            <h2 id="allergen-legend-title" tabIndex={-1} className="font-display text-3xl">
              {t('menuPage.allergensTitle')}
            </h2>
            {used.length > 0 ? (
              <dl className="mt-5 grid gap-x-8 gap-y-1 text-sm sm:grid-cols-2 lg:grid-cols-3">
                {used.map((code) => (
                  <div key={code} className="flex gap-2">
                    <dt className="min-w-5 font-semibold">{code}</dt>
                    <dd>{ALLERGENS[code][lang]}</dd>
                  </div>
                ))}
              </dl>
            ) : null}
            <p className="mt-5 max-w-2xl text-sm leading-7">{t('menu.askStaff')}</p>
          </section>
        </div>
      </div>
    </div>
  );
}

export function MenuPage() {
  const { t } = useTranslation();
  const lang = useLang();
  const { data, isPending, isError, refetch, isFetching } = usePublicMenu();
  usePageMeta(t('pages.menu.title'), t('pages.menu.description'));

  const categories = data?.categories.filter((c) => c.dishes.length > 0);

  return (
    <>
      <MenuHero />
      {isPending ? <MenuSkeleton /> : null}
      {isError ? (
        <div role="alert" className="mx-auto max-w-6xl space-y-4 px-4 py-16 sm:px-6">
          <p className="text-lg">{t('menu.error')}</p>
          <button
            type="button"
            onClick={() => void refetch()}
            disabled={isFetching}
            className={pillClass({ size: 'sm' })}
          >
            <PillChip icon={RotateCcw} hoverIcon={RotateCcw} size="sm" />
            {t('menu.retry')}
          </button>
        </div>
      ) : null}
      {categories && categories.length === 0 ? (
        <div className="mx-auto max-w-6xl space-y-4 px-4 py-16 sm:px-6">
          <p className="text-lg">{t('menu.empty')}</p>
          <PdfLink />
        </div>
      ) : null}
      {categories && categories.length > 0 ? (
        <MenuContent menu={{ categories }} lang={lang} />
      ) : null}
    </>
  );
}
