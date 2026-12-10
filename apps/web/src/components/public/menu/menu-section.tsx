import { ALLERGENS, type Language } from '@pachamama/shared';
import { useTranslation } from 'react-i18next';
import { formatPrice } from '@/features/menu/price-format';
import { cn } from '@/lib/utils';
import { LazySection } from '../lazy-section';
import { useReveal } from '../use-reveal';
import { type MenuDish, type MenuSectionData, pickText } from './menu-groups';

function DishCard({ dish, lang }: { dish: MenuDish; lang: Language }) {
  const { t } = useTranslation();
  const ref = useReveal<HTMLLIElement>();
  const description = pickText(lang, dish.descriptionDe ?? '', dish.descriptionEs ?? '');
  const { image } = dish;

  return (
    <li
      ref={ref}
      className="flex min-w-0 gap-4 rounded-xl border border-selva/15 bg-white/50 p-4 hover:border-selva/35 motion-safe:transition-colors md:gap-5 md:p-5"
    >
      <div className="h-32 w-24 shrink-0 overflow-hidden rounded-lg bg-selva/5 md:h-36 md:w-32">
        {image ? (
          <img
            src={image.url.w400}
            srcSet={`${image.url.w400} 400w, ${image.url.w800} 800w`}
            sizes="8rem"
            alt=""
            loading="lazy"
            decoding="async"
            className="size-full object-cover"
          />
        ) : (
          <div aria-hidden="true" className="flex size-full items-center justify-center">
            <span className="size-8 bg-maiz/60 diamond" />
          </div>
        )}
      </div>
      <div className="min-w-0 flex-1">
        <h3 className="font-display text-xl leading-tight break-words text-selva md:text-2xl">
          {pickText(lang, dish.nameDe, dish.nameEs)}
        </h3>
        <p className="mt-2 text-lg font-semibold text-selva tabular-nums">
          {formatPrice(lang, dish.price)}
        </p>
        {description ? (
          <p className="mt-3 text-sm leading-6 text-tierra/80">{description}</p>
        ) : null}
        {dish.diet ? (
          <span className="mt-3 inline-flex rounded-full border border-selva/25 px-2 py-1 text-xs font-semibold text-selva">
            {t(`menu.diet.${dish.diet}`)}
          </span>
        ) : null}
        {dish.allergens.length > 0 ? (
          <ul aria-label={t('menu.allergens')} className="mt-3 flex flex-wrap gap-1">
            {dish.allergens.map((code) => (
              <li
                key={code}
                className="inline-flex size-6 items-center justify-center rounded-sm border border-tierra/40 text-xs font-semibold"
              >
                <span aria-hidden="true">{code}</span>
                <span className="sr-only">{ALLERGENS[code][lang]}</span>
              </li>
            ))}
          </ul>
        ) : null}
      </div>
    </li>
  );
}

function SectionPlaceholder({ rows }: { rows: number }) {
  return (
    <div aria-hidden="true" className="space-y-6 pt-2">
      <div className="h-10 w-2/3 max-w-sm animate-pulse rounded-md bg-gray-300/70 motion-reduce:animate-none" />
      <div className="grid gap-4 xl:grid-cols-2">
        {Array.from({ length: Math.min(rows, 4) }, (_, i) => (
          <div
            key={i}
            className="h-40 animate-pulse rounded-xl bg-gray-300/40 motion-reduce:animate-none"
          />
        ))}
      </div>
    </div>
  );
}

type Props = {
  section: MenuSectionData;
  lang: Language;
  /** First block of its group: shows the "the food menu / the drinks menu" divider. */
  groupStart: boolean;
  filtering: boolean;
  /** Mounted at once (first screen) instead of when it gets near the viewport. */
  eager: boolean;
};

/** One numbered category (01 Vorspeisen / Entradas) with its dish cards. */
export function MenuSection({ section, lang, groupStart, filtering, eager }: Props) {
  const { t } = useTranslation();
  const { category, anchor, number, dishes, group } = section;
  const other = pickText(lang, category.nameEs, category.nameDe);
  const description = pickText(lang, category.descriptionDe ?? '', category.descriptionEs ?? '');

  const content = (
    <section aria-labelledby={`${anchor}-title`}>
      {groupStart ? (
        <div className="mb-9 flex items-center gap-4 border-b border-selva/25 pb-4">
          <span aria-hidden="true" className="size-2 rounded-full bg-maiz" />
          <p className="text-xs font-semibold tracking-[.2em] text-selva">
            {t(`menuPage.sections.${group}`)}
          </p>
        </div>
      ) : null}
      <div className="mb-6 flex items-baseline justify-between gap-4">
        <div>
          <p className="mb-2 text-xs font-semibold tracking-widest text-aji-deep">
            {String(number).padStart(2, '0')}
          </p>
          <h2
            id={`${anchor}-title`}
            tabIndex={-1}
            className="font-display text-3xl text-selva focus-visible:outline-2 focus-visible:outline-offset-4 md:text-4xl"
          >
            {pickText(lang, category.nameDe, category.nameEs)}
          </h2>
          {other !== pickText(lang, category.nameDe, category.nameEs) ? (
            <p lang={lang === 'de' ? 'es' : 'de'} className="mt-2 text-sm text-muted-foreground">
              {other}
            </p>
          ) : null}
          {description ? (
            <p className="mt-3 max-w-prose text-muted-foreground">{description}</p>
          ) : null}
        </div>
        <span className="text-sm whitespace-nowrap text-muted-foreground">
          {t('menu.dishCount', { count: dishes.length })}
        </span>
      </div>
      {dishes.length > 0 ? (
        <ul className="grid items-start gap-4 xl:grid-cols-2">
          {dishes.map((dish) => (
            <DishCard key={dish.id} dish={dish} lang={lang} />
          ))}
        </ul>
      ) : (
        <p className="rounded-lg border border-selva/15 p-5 text-sm text-muted-foreground">
          {t(filtering ? 'menuPage.noMatchInCategory' : 'menu.empty')}
        </p>
      )}
    </section>
  );

  const className = cn(
    'mb-14 scroll-mt-[calc(var(--site-header-h,0px)+4.5rem)] lg:scroll-mt-[calc(var(--site-header-h,0px)+1.5rem)]',
  );
  if (eager) {
    return (
      <div id={anchor} className={className}>
        {content}
      </div>
    );
  }
  return (
    <LazySection
      id={anchor}
      className={className}
      minHeight={`${8 + Math.ceil(dishes.length / 2) * 11}rem`}
      fallback={<SectionPlaceholder rows={dishes.length} />}
    >
      {content}
    </LazySection>
  );
}
