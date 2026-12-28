import { type Language, MAX_CART_QUANTITY, type PublicProduct } from '@pachamama/shared';
import { Minus, Plus } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { setCartQuantity } from '@/features/shop/cart';
import { productName } from '@/features/shop/order';
import { cn } from '@/lib/utils';

const stepClass =
  'grid size-11 place-items-center rounded-md hover:bg-current/10 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-current aria-disabled:cursor-not-allowed aria-disabled:opacity-50';

/**
 * "Add" button that turns into a stepper once the product is in the cart. The pressed button
 * disappears in that change, so the focus moves to the one that takes its place.
 */
export function QuantityControl({
  product,
  quantity,
  lang,
  inPad = false,
  onRemoved,
}: {
  product: PublicProduct;
  quantity: number;
  lang: Language;
  /** On the order pad: no frame, so it sits on the ruled lines. */
  inPad?: boolean;
  /** For lists where the whole line goes away at zero: move the focus somewhere that stays. */
  onRemoved?: () => void;
}) {
  const { t } = useTranslation();
  const main = useRef<HTMLButtonElement>(null);
  const moveFocus = useRef(false);
  const name = productName(lang, product).text;

  useEffect(() => {
    if (!moveFocus.current) return;
    moveFocus.current = false;
    main.current?.focus();
  }, [quantity]);

  const change = (next: number) => {
    moveFocus.current = quantity === 0 || next === 0;
    setCartQuantity(product.id, next);
    if (next === 0) onRemoved?.();
  };

  if (quantity === 0) {
    return (
      <button
        ref={main}
        type="button"
        aria-label={t('shop.addNamed', { name })}
        onClick={() => change(1)}
        className="min-h-11 rounded-md bg-selva px-5 font-semibold text-papel hover:bg-selva-deep focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-selva motion-safe:transition-colors"
      >
        {t('shop.add')}
      </button>
    );
  }

  const full = quantity >= MAX_CART_QUANTITY;
  return (
    <div
      role="group"
      aria-label={t('shop.quantityOf', { name })}
      className={cn(
        'inline-flex items-center rounded-md',
        inPad ? '-my-1 -ml-3.5' : 'border border-current',
      )}
    >
      <button
        type="button"
        aria-label={t(quantity === 1 ? 'shop.removeNamed' : 'shop.oneLess', { name })}
        onClick={() => change(quantity - 1)}
        className={stepClass}
      >
        <Minus aria-hidden="true" className="size-4" />
      </button>
      <span className="min-w-7 text-center font-semibold tabular-nums">{quantity}</span>
      <button
        ref={main}
        type="button"
        aria-label={t('shop.oneMore', { name })}
        // Not `disabled`: it would drop the keyboard focus at the limit.
        aria-disabled={full || undefined}
        onClick={() => {
          if (!full) change(quantity + 1);
        }}
        className={stepClass}
      >
        <Plus aria-hidden="true" className="size-4" />
      </button>
    </div>
  );
}
