import { publicPath, type PublicShop } from '@pachamama/shared';
import { RotateCcw } from 'lucide-react';
import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { Localized } from '@/components/public/localized';
import { PillChip } from '@/components/public/pill-button';
import { pillClass } from '@/components/public/pill-styles';
import { OrderPad, OrderPadSheet } from '@/components/public/shop/order-pad';
import { ShopProduct } from '@/components/public/shop/shop-product';
import { useLang } from '@/components/public/use-lang';
import { usePageMeta } from '@/components/public/use-page-meta';
import { Skeleton } from '@/components/ui/skeleton';
import { formatPrice } from '@/features/menu/price-format';
import { useCart } from '@/features/shop/cart';
import { buildOrder } from '@/features/shop/order';
import { usePublicShop } from '@/features/shop/public-api';

const columns =
  'lg:grid lg:grid-cols-[minmax(0,1fr)_22rem] lg:items-start lg:gap-14 xl:grid-cols-[minmax(0,1fr)_24rem]';

function ShopHeader() {
  const { t } = useTranslation();
  return (
    <header>
      <h1
        id="shop-page-title"
        tabIndex={-1}
        className="font-display text-4xl leading-tight text-selva outline-none md:text-6xl"
      >
        {t('shop.heading')}
      </h1>
      <p className="mt-4 max-w-prose text-lg leading-relaxed">{t('shop.lead')}</p>
      <p className="mt-3 max-w-prose text-sm">
        {t('shop.prices')} {t('shop.askAllergens')}
      </p>
    </header>
  );
}

function ShopSkeleton() {
  const { t } = useTranslation();
  return (
    <div aria-busy="true" data-testid="shop-loading" className="mt-12">
      <p role="status" className="sr-only">
        {t('shop.loading')}
      </p>
      <div aria-hidden="true">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="flex items-center gap-6 border-b border-border py-5">
            <Skeleton className="size-24 shrink-0 sm:size-36" />
            <div className="flex-1 space-y-3">
              <Skeleton className="h-6 w-1/2" />
              <Skeleton className="h-4 w-4/5" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function ShopContent({ shop }: { shop: PublicShop }) {
  const { t } = useTranslation();
  const lang = useLang();
  const items = useCart();
  const order = useMemo(() => buildOrder(shop, items), [shop, items]);

  return (
    <>
      <div className={columns}>
        <div>
          <ShopHeader />
          {shop.categories.map((category) => (
            <section
              key={category.id}
              aria-labelledby={`shop-category-${category.id}`}
              className="mt-12"
            >
              <h2
                id={`shop-category-${category.id}`}
                className="font-display text-3xl text-aji-deep"
              >
                <Localized
                  lang={lang}
                  de={category.nameDe}
                  es={category.nameEs}
                  en={category.nameEn}
                />
              </h2>
              <ul>
                {category.products.map((product) => (
                  <ShopProduct
                    key={product.id}
                    product={product}
                    quantity={items.find((item) => item.id === product.id)?.quantity ?? 0}
                    lang={lang}
                  />
                ))}
              </ul>
            </section>
          ))}
        </div>
        <OrderPad order={order} lang={lang} />
      </div>
      {/* aria-live also written out: Radix hides everything outside the open sheet except this. */}
      <p role="status" aria-live="polite" className="sr-only">
        {order.count > 0
          ? t('shop.cart.status', { count: order.count, total: formatPrice(lang, order.total) })
          : null}
      </p>
      <OrderPadSheet order={order} lang={lang} />
    </>
  );
}

/**
 * Shop, design "La libreta" (ADR 0022): a list of products and an order pad that writes itself.
 * The cart stays in the browser and the order is finished in WhatsApp; nothing is sent to our
 * server.
 */
export function ShopPage() {
  const { t } = useTranslation();
  const lang = useLang();
  const { data, isPending, isError, refetch, isFetching } = usePublicShop();
  usePageMeta(t('shop.title'), t('shop.description'));

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 md:py-16">
      {data && data.categories.length > 0 ? <ShopContent shop={data} /> : <ShopHeader />}
      {isPending ? <ShopSkeleton /> : null}
      {isError ? (
        <div role="alert" className="mt-8 space-y-4">
          <p className="text-lg">{t('shop.error')}</p>
          <button
            type="button"
            onClick={() => void refetch()}
            disabled={isFetching}
            className={pillClass({ tone: 'selva', size: 'sm' })}
          >
            <PillChip icon={RotateCcw} hoverIcon={RotateCcw} tone="selva" size="sm" />
            {t('shop.retry')}
          </button>
        </div>
      ) : null}
      {data && data.categories.length === 0 ? (
        <div className="mt-8 space-y-4">
          <p className="text-lg">{t('shop.empty')}</p>
          <Link to={publicPath('menu', lang)} className="underline underline-offset-4">
            {t('shop.toMenu')}
          </Link>
        </div>
      ) : null}
    </div>
  );
}
