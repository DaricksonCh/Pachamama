import {
  ALLERGENS,
  basePrice,
  INTL_LOCALES,
  type Language,
  type PublicProduct,
} from '@pachamama/shared';
import { useTranslation } from 'react-i18next';
import { formatPrice } from '@/features/menu/price-format';

/** Contents and base price ("750 ml (16,67 €/l)"), allergens and the age notice for alcohol. */
export function ProductFacts({ product, lang }: { product: PublicProduct; lang: Language }) {
  const { t } = useTranslation();
  const { content, allergens, containsAlcohol } = product;
  const base = basePrice(product.price, content);

  return (
    <div className="space-y-1 text-sm">
      {content ? (
        <p>
          {content.unit === 'piece'
            ? t('shop.pieces', { count: content.amount })
            : `${new Intl.NumberFormat(INTL_LOCALES[lang]).format(content.amount)} ${content.unit}`}
          {base ? ` (${formatPrice(lang, base.price)}/${base.unit})` : null}
        </p>
      ) : null}
      {allergens.length > 0 ? (
        <p>
          {t('shop.contains', { list: allergens.map((code) => ALLERGENS[code][lang]).join(', ') })}
        </p>
      ) : null}
      {containsAlcohol ? <p className="font-semibold">{t('shop.alcohol')}</p> : null}
    </div>
  );
}
