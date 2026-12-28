import { type Language, localizedText, type PublicProduct } from '@pachamama/shared';
import { useTranslation } from 'react-i18next';
import { formatPrice } from '@/features/menu/price-format';
import { cn } from '@/lib/utils';
import { Localized } from '../localized';
import { ProductFacts } from './product-facts';
import { QuantityControl } from './quantity-control';

/** A row of the list: photo, what it is, and price with the "Add" button. */
export function ShopProduct({
  product,
  quantity,
  lang,
}: {
  product: PublicProduct;
  quantity: number;
  lang: Language;
}) {
  const { t } = useTranslation();
  const { image, isAvailable } = product;
  const hasDescription =
    localizedText(lang, {
      de: product.descriptionDe,
      es: product.descriptionEs,
      en: product.descriptionEn,
    }).text !== '';

  return (
    <li className="grid grid-cols-[6rem_minmax(0,1fr)] gap-x-4 gap-y-3 border-b border-border py-5 sm:grid-cols-[9rem_minmax(0,1fr)_auto] sm:items-center sm:gap-x-6">
      <div
        className={cn(
          'aspect-square overflow-hidden rounded-sm bg-selva/10',
          !isAvailable && 'opacity-60 grayscale',
        )}
      >
        {image ? (
          <img
            src={image.w400}
            alt=""
            loading="lazy"
            decoding="async"
            className="size-full object-cover"
          />
        ) : (
          <div aria-hidden="true" className="grid size-full place-items-center">
            <span className="size-1/3 bg-maiz diamond" />
          </div>
        )}
      </div>
      <div className="min-w-0 space-y-1.5">
        <h3 className="font-display text-2xl leading-tight break-words hyphens-auto">
          <Localized lang={lang} de={product.nameDe} es={product.nameEs} en={product.nameEn} />
        </h3>
        {hasDescription ? (
          <p className="leading-6">
            <Localized
              lang={lang}
              de={product.descriptionDe}
              es={product.descriptionEs}
              en={product.descriptionEn}
            />
          </p>
        ) : null}
        <ProductFacts product={product} lang={lang} />
      </div>
      <div className="col-start-2 flex items-center justify-between gap-3 sm:col-start-3 sm:flex-col sm:items-end">
        <p className="text-lg font-semibold tabular-nums">{formatPrice(lang, product.price)}</p>
        {isAvailable ? (
          <QuantityControl product={product} quantity={quantity} lang={lang} />
        ) : (
          <p className="flex min-h-11 items-center font-semibold text-aji-deep">
            {t('shop.soldOut')}
          </p>
        )}
      </div>
    </li>
  );
}
