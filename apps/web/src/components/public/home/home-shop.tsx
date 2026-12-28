import { type PublicProduct, publicPath, type PublicShop } from '@pachamama/shared';
import type { CSSProperties } from 'react';
import { useTranslation } from 'react-i18next';
import { Skeleton } from '@/components/ui/skeleton';
import { formatPrice } from '@/features/menu/price-format';
import { usePublicShop } from '@/features/shop/public-api';
import { Localized } from '../localized';
import { useLang } from '../use-lang';
import { ProductFacts } from '../shop/product-facts';
import { useReveal } from '../use-reveal';
import { CtaLink, eyebrowClass } from './cta-link';

type Category = PublicShop['categories'][number];

/** One available product of each category first, so the three show what the shop is about. */
function pickProducts(categories: Category[]) {
  const lists = categories.map((category) =>
    category.products.filter((p) => p.isAvailable).map((product) => ({ category, product })),
  );
  const first = lists.flatMap((list) => list.slice(0, 1));
  const rest = lists.flatMap((list) => list.slice(1));
  return [...first, ...rest].slice(0, 3);
}

function ProductCard({
  product,
  category,
  index,
}: {
  product: PublicProduct;
  category: Category;
  index: number;
}) {
  const lang = useLang();
  const ref = useReveal<HTMLElement>();
  const { image } = product;

  return (
    <article
      ref={ref}
      data-testid="home-shop-product"
      style={{ '--reveal-delay': `${index * 120}ms` } as CSSProperties}
      className="min-w-0"
    >
      <div className="grid h-64 place-items-center overflow-hidden rounded-sm bg-selva/10">
        {image ? (
          <img
            src={image.w800}
            srcSet={`${image.w400} 400w, ${image.w800} 800w`}
            sizes="(min-width: 768px) 33vw, 100vw"
            alt=""
            loading="lazy"
            decoding="async"
            className="size-full object-cover"
          />
        ) : (
          <span aria-hidden="true" className="size-20 bg-maiz diamond" />
        )}
      </div>
      <p className={`${eyebrowClass} mt-5 tracking-widest`}>
        <Localized lang={lang} de={category.nameDe} es={category.nameEs} en={category.nameEn} />
      </p>
      <div className="mt-2 flex items-baseline justify-between gap-3">
        <h3 className="min-w-0 font-display text-2xl break-words">
          <Localized lang={lang} de={product.nameDe} es={product.nameEs} en={product.nameEn} />
        </h3>
        <p className="font-semibold tabular-nums">{formatPrice(lang, product.price)}</p>
      </div>
      <div className="mt-2">
        <ProductFacts product={product} lang={lang} />
      </div>
    </article>
  );
}

/** Home block 9: up to three products of the shop. Hidden while the shop has nothing to offer. */
export function HomeShop() {
  const { t } = useTranslation();
  const lang = useLang();
  const { data, isPending } = usePublicShop();
  const picks = pickProducts(data?.categories ?? []);
  if (!isPending && picks.length === 0) return null;

  return (
    <section aria-labelledby="shop-title" className="mx-auto max-w-6xl px-6 py-20">
      <div className="flex flex-wrap items-end justify-between gap-6">
        <div>
          <p className={`${eyebrowClass} mb-4`}>{t('landing.shop.eyebrow')}</p>
          <h2 id="shop-title" className="font-display text-4xl text-selva md:text-5xl">
            {t('landing.shop.title')}
          </h2>
          <p className="mt-5 text-sm">
            {t('landing.shop.note')} {t('shop.prices')}
          </p>
        </div>
        <CtaLink to={publicPath('shop', lang)} className="text-selva">
          {t('landing.shop.link')}
        </CtaLink>
      </div>
      <div className="mt-9 grid gap-8 md:grid-cols-3">
        {isPending
          ? [0, 1, 2].map((i) => <Skeleton key={i} className="h-80" />)
          : picks.map(({ product, category }, i) => (
              <ProductCard key={product.id} product={product} category={category} index={i} />
            ))}
      </div>
    </section>
  );
}
