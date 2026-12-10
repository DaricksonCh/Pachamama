import { ArrowRight } from 'lucide-react';
import type { CSSProperties } from 'react';
import { publicPath } from '@pachamama/shared';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { Photo, type PhotoKey } from '../photo';
import { ProvisionalMark } from '../provisional-mark';
import { useLang } from '../use-lang';
import { useReveal } from '../use-reveal';
import { CtaLink, eyebrowClass } from './cta-link';

/** Preview products (nothing is for sale yet); photos are stand-ins until the real ones arrive. */
const PRODUCTS: { key: 'wine' | 'lucuma' | 'tresLeches'; photo: PhotoKey }[] = [
  { key: 'wine', photo: 'stockMaizMorado' },
  { key: 'lucuma', photo: 'stockMercadoAndino' },
  { key: 'tresLeches', photo: 'empanadas' },
];

function ProductCard({ product, index }: { product: (typeof PRODUCTS)[number]; index: number }) {
  const { t } = useTranslation();
  const lang = useLang();
  const ref = useReveal<HTMLElement>();

  return (
    <article ref={ref} data-testid={`shop-product-${product.key}`} className="min-w-0">
      <div
        className="relative isolate h-64 overflow-hidden rounded-sm"
        style={{ '--reveal-delay': `${index * 120}ms` } as CSSProperties}
      >
        <Photo
          photo={product.photo}
          alt=""
          sizes="(min-width: 768px) 33vw, 100vw"
          className="absolute inset-0"
        />
      </div>
      <p className={`${eyebrowClass} mt-5 tracking-widest`}>
        {t(`landing.shop.products.${product.key}.category`)}
      </p>
      <h3 className="mt-2 font-display text-2xl">
        {t(`landing.shop.products.${product.key}.name`)}
      </h3>
      <div className="mt-4 flex items-center justify-between gap-3 text-sm">
        <span>
          {t('landing.shop.price')}
          <ProvisionalMark />
        </span>
        <Link
          to={publicPath('shop', lang)}
          className="group flex min-h-11 items-center gap-3 underline underline-offset-4 hover:decoration-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-aji-deep"
        >
          {t('landing.shop.details')}
          <ArrowRight aria-hidden="true" className="size-5" strokeWidth={1.5} />
        </Link>
      </div>
    </article>
  );
}

/** Home block 9 (Figma): "Para llevar · Shop", three products as a preview of the shop page. */
export function HomeShop() {
  const { t } = useTranslation();
  const lang = useLang();
  const introRef = useReveal<HTMLDivElement>();

  return (
    <section aria-labelledby="shop-title" className="mx-auto max-w-6xl px-6 py-20">
      <div ref={introRef} className="flex flex-wrap items-end justify-between gap-6">
        <div>
          <p className={`${eyebrowClass} mb-4`}>{t('landing.shop.eyebrow')}</p>
          <h2 id="shop-title" className="font-display text-4xl text-selva md:text-5xl">
            {t('landing.shop.title')}
          </h2>
          <p className="mt-5 text-sm">{t('landing.shop.note')}</p>
        </div>
        <CtaLink to={publicPath('shop', lang)} className="text-selva">
          {t('landing.shop.link')}
        </CtaLink>
      </div>
      <div className="mt-9 grid gap-8 md:grid-cols-3">
        {PRODUCTS.map((product, i) => (
          <ProductCard key={product.key} product={product} index={i} />
        ))}
      </div>
    </section>
  );
}
