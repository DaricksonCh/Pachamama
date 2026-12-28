import { publicPath, type PublicMenu } from '@pachamama/shared';
import type { CSSProperties } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { Skeleton } from '@/components/ui/skeleton';
import { formatPrice } from '@/features/menu/price-format';
import { usePublicMenu } from '@/features/menu/public-api';
import { cn } from '@/lib/utils';
import { Photo, type PhotoKey } from '../photo';
import { useLang } from '../use-lang';
import { useReveal } from '../use-reveal';
import { CtaLink, eyebrowClass } from './cta-link';

/**
 * Home block 7 (Figma): three dishes, the first one wide and with the "house special" seal.
 * Price and description come from the live menu, matched by the German dish name (ignoring case);
 * while it loads they are skeletons, and if the menu is down or the dish was renamed or hidden in
 * /admin the card keeps its i18n description and simply shows no price.
 * The photos are provisional stock photos until the professional ones arrive (docs/pendientes.md).
 */
const FEATURED = [
  { key: 'seco', menuName: 'Seco a la Norteña', photo: 'mesaSurtida', crop: '', wide: true },
  { key: 'ceviche', menuName: 'Ceviche Clásico', photo: 'stockCeviche', crop: 'object-[50%_55%]' },
  { key: 'lomo', menuName: 'Lomo Saltado de Carne o Pollo', photo: 'stockLomo', crop: '' },
] as const satisfies readonly {
  key: string;
  menuName: string;
  photo: PhotoKey;
  crop: string;
  wide?: boolean;
}[];

type Dish = PublicMenu['categories'][number]['dishes'][number];

const sameName = (a: string, b: string) =>
  a.localeCompare(b, 'de', { sensitivity: 'accent' }) === 0;

function findDish(menu: PublicMenu | undefined, nameDe: string): Dish | undefined {
  for (const category of menu?.categories ?? []) {
    const dish = category.dishes.find((d) => sameName(d.nameDe, nameDe));
    if (dish) return dish;
  }
  return undefined;
}

function DishCard({
  dish,
  menuDish,
  loading,
  index,
}: {
  dish: (typeof FEATURED)[number];
  menuDish: Dish | undefined;
  loading: boolean;
  index: number;
}) {
  const { t } = useTranslation();
  const lang = useLang();
  const ref = useReveal<HTMLLIElement>();
  const wide = 'wide' in dish && dish.wide;
  // No German fallback here: the card already has its own translated text.
  const descriptions = {
    de: menuDish?.descriptionDe,
    es: menuDish?.descriptionEs,
    en: menuDish?.descriptionEn,
  };
  const description = descriptions[lang] || t(`landing.kitchen.dishes.${dish.key}.text`);

  return (
    // The whole card opens the menu (stretched link from the heading).
    <li
      ref={ref}
      data-testid={`kitchen-dish-${dish.key}`}
      style={{ '--reveal-delay': `${index * 120}ms` } as CSSProperties}
      className={cn(
        'group relative min-w-0 has-[a:focus-visible]:outline-2 has-[a:focus-visible]:outline-offset-8 has-[a:focus-visible]:outline-aji-deep',
        wide && 'md:col-span-2',
      )}
    >
      <article>
        <div className="relative">
          <div
            className={cn(
              'relative isolate overflow-hidden rounded-t-[100px]',
              wide ? 'h-80 md:h-[390px]' : 'h-72',
            )}
          >
            <Photo
              photo={dish.photo}
              alt=""
              sizes={wide ? '(min-width: 1152px) 1152px, 100vw' : '(min-width: 768px) 50vw, 100vw'}
              className={cn(
                'absolute inset-0 motion-safe:transition-transform motion-safe:duration-500 motion-safe:group-hover:scale-[1.04]',
                dish.crop,
              )}
            />
          </div>
          {wide && (
            <span className="absolute top-5 right-4 flex size-24 rotate-12 items-center justify-center rounded-full bg-maiz px-3 text-center text-xs leading-5 font-bold text-selva uppercase">
              {t('landing.kitchen.special')}
            </span>
          )}
        </div>
        <div className="flex flex-wrap items-baseline justify-between gap-3 pt-5">
          <h3 className="font-display text-2xl md:text-3xl">
            <Link
              to={publicPath('menu', lang)}
              className="decoration-maiz decoration-2 underline-offset-[6px] group-hover:underline after:absolute after:inset-0 after:content-[''] focus-visible:outline-none"
            >
              {t(`landing.kitchen.dishes.${dish.key}.name`)}
            </Link>
          </h3>
          {loading ? (
            <Skeleton className="h-4 w-14" />
          ) : (
            menuDish && (
              <span className="text-sm font-semibold tabular-nums">
                {formatPrice(lang, menuDish.price)}
              </span>
            )
          )}
        </div>
        {loading ? (
          <div className="mt-3 space-y-2">
            <Skeleton className="h-3.5 w-full" />
            <Skeleton className="h-3.5 w-2/3" />
          </div>
        ) : (
          <p className="mt-3 text-sm leading-6">{description}</p>
        )}
      </article>
    </li>
  );
}

export function HomeKitchen() {
  const { t } = useTranslation();
  const lang = useLang();
  const { data: menu, isPending } = usePublicMenu();
  const introRef = useReveal<HTMLDivElement>();

  return (
    <section aria-labelledby="kitchen-title" className="mx-auto max-w-6xl px-6 py-20 md:py-24">
      <div ref={introRef} className="mb-10 flex flex-wrap items-end justify-between gap-6">
        <div>
          <p className={`${eyebrowClass} mb-4`}>{t('landing.kitchen.eyebrow')}</p>
          <h2 id="kitchen-title" className="font-display text-4xl text-selva md:text-5xl">
            {t('landing.kitchen.title')}
          </h2>
        </div>
        <CtaLink to={publicPath('menu', lang)} className="text-selva">
          {t('landing.kitchen.link')}
        </CtaLink>
      </div>
      <ul className="grid gap-9 md:grid-cols-2">
        {FEATURED.map((dish, i) => (
          <DishCard
            key={dish.key}
            dish={dish}
            index={i}
            loading={isPending}
            menuDish={findDish(menu, dish.menuName)}
          />
        ))}
      </ul>
    </section>
  );
}
