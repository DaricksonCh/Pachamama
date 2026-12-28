import { type Language, publicPath } from '@pachamama/shared';
import { type ReactNode, type RefObject, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { Sheet, SheetClose, SheetContent, SheetTitle, SheetTrigger } from '@/components/ui/sheet';
import { formatPrice } from '@/features/menu/price-format';
import { clearCart, removeFromCart } from '@/features/shop/cart';
import { type Order, productName, whatsappOrderUrl } from '@/features/shop/order';
import { WovenStripe } from '../woven-stripe';
import { QuantityControl } from './quantity-control';

const plainButton =
  'min-h-11 underline underline-offset-4 hover:decoration-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-selva';
const titleClass = 'font-script text-4xl/9 font-medium outline-none';
/** Ruled lines every 36px: everything on them uses a line height of 9 (36px). */
const ruled = 'bg-[repeating-linear-gradient(transparent_0_35px,#c9d6de_35px_36px)]';

const isEmptyOrder = ({ lines, unavailable }: Order) =>
  lines.length === 0 && unavailable.length === 0;

/**
 * The page of the order pad: a line is written by hand for each product, as the message that will
 * be sent. `title` comes from outside because the sheet needs its own dialog title.
 */
function PadPage({
  order,
  lang,
  title,
  titleRef,
}: {
  order: Order;
  lang: Language;
  title: ReactNode;
  titleRef: RefObject<HTMLHeadingElement | null>;
}) {
  const { t } = useTranslation();
  const { lines, unavailable, total } = order;
  // The pressed control disappears with its line: keep the keyboard inside the pad.
  const focusTitle = () => titleRef.current?.focus();

  return (
    <div className="bg-[#fffdf5] text-tierra">
      <WovenStripe />
      <div className="relative pt-4 pr-5 pb-6 pl-13 before:absolute before:inset-y-0 before:left-9 before:w-px before:bg-aji/50">
        <div className={`-mr-5 -ml-13 pr-5 pl-13 ${ruled}`}>
          {title}
          {isEmptyOrder(order) ? (
            <p className="font-script text-[1.7rem]/9">{t('shop.cart.empty')}</p>
          ) : null}
          {lines.length > 0 ? (
            <>
              <ul>
                {lines.map(({ product, quantity, cents }) => {
                  const name = productName(lang, product);
                  return (
                    <li
                      key={product.id}
                      className="grid grid-cols-[minmax(0,1fr)_auto] gap-x-3 font-script text-[1.7rem]/9"
                    >
                      <span lang={name.lang} className="break-words motion-safe:animate-pad-write">
                        {name.text}
                      </span>
                      <span className="tabular-nums">{formatPrice(lang, cents / 100)}</span>
                      <div className="col-span-2 h-9 font-sans text-base">
                        <QuantityControl
                          product={product}
                          quantity={quantity}
                          lang={lang}
                          inPad
                          onRemoved={focusTitle}
                        />
                      </div>
                    </li>
                  );
                })}
              </ul>
              <p className="flex justify-between font-script text-3xl/9 shadow-[inset_0_2px_0_var(--color-tierra)]">
                <span>{t('shop.cart.total')}</span>
                <span className="tabular-nums">{formatPrice(lang, total)}</span>
              </p>
            </>
          ) : null}
        </div>

        {unavailable.length > 0 ? (
          <div className="mt-5 text-sm leading-6">
            <p>
              {t('shop.cart.unavailable', {
                count: unavailable.length,
                names: unavailable
                  .map(({ product }) =>
                    product ? productName(lang, product).text : t('shop.cart.unknownProduct'),
                  )
                  .join(', '),
              })}
            </p>
            <button
              type="button"
              className={plainButton}
              onClick={() => {
                removeFromCart(unavailable.map(({ id }) => id));
                focusTitle();
              }}
            >
              {t('shop.cart.removeUnavailable')}
            </button>
          </div>
        ) : null}

        {lines.length > 0 ? (
          <div className="space-y-3 pt-5 text-sm leading-6">
            <p>{t('shop.prices')}</p>
            {lines.some(({ product }) => product.containsAlcohol) ? (
              <p>{t('shop.cart.alcohol')}</p>
            ) : null}
            <a
              href={whatsappOrderUrl(order, lang, t)}
              target="_blank"
              rel="noopener noreferrer"
              className="flex min-h-13 items-center justify-center rounded-md bg-selva px-5 text-center text-base font-semibold text-papel hover:bg-selva-deep focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-selva"
            >
              {t('shop.cart.order')}
              <span className="sr-only"> {t('shop.cart.newTab')}</span>
            </a>
            <p>{t('shop.cart.hint')}</p>
            <p>
              {t('shop.cart.privacy')}{' '}
              <Link to={publicPath('privacy', lang)} className="underline underline-offset-4">
                {t('shop.cart.privacyLink')}
              </Link>
            </p>
          </div>
        ) : null}

        {isEmptyOrder(order) ? null : (
          <button
            type="button"
            className={`${plainButton} text-sm`}
            onClick={() => {
              clearCart();
              focusTitle();
            }}
          >
            {t('shop.cart.clear')}
          </button>
        )}
      </div>
    </div>
  );
}

/** Large screens: the pad lies next to the products and follows the scroll. */
export function OrderPad({ order, lang }: { order: Order; lang: Language }) {
  const { t } = useTranslation();
  const title = useRef<HTMLHeadingElement>(null);
  return (
    <section
      aria-labelledby="shop-order-title"
      className="sticky top-[calc(var(--site-header-h,0px)+1.5rem)] hidden max-h-[calc(100svh-var(--site-header-h,0px)-3rem)] rotate-[.8deg] overflow-y-auto shadow-[0_14px_30px_-14px_rgba(31,42,29,.5)] lg:block"
    >
      <PadPage
        order={order}
        lang={lang}
        titleRef={title}
        title={
          <h2 id="shop-order-title" ref={title} tabIndex={-1} className={titleClass}>
            {t('shop.cart.title')}
          </h2>
        }
      />
    </section>
  );
}

/** Phones and tablets: a button with the running total opens the same page from below. */
export function OrderPadSheet({ order, lang }: { order: Order; lang: Language }) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const title = useRef<HTMLHeadingElement>(null);
  const isEmpty = isEmptyOrder(order);

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      {isEmpty ? null : (
        <div
          data-order-bar
          className="sticky bottom-0 z-30 pt-6 pb-[max(1rem,env(safe-area-inset-bottom))] lg:hidden"
        >
          <SheetTrigger className="flex min-h-14 w-full items-center justify-between gap-3 rounded-md border-2 border-papel bg-selva px-5 font-semibold text-papel shadow-lg hover:bg-selva-deep focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-selva">
            <span>{t('shop.cart.title')}</span>
            <span className="tabular-nums">
              {t('shop.cart.summary', {
                count: order.count,
                total: formatPrice(lang, order.total),
              })}
            </span>
          </SheetTrigger>
        </div>
      )}
      <SheetContent
        side="bottom"
        showCloseButton={false}
        aria-describedby={undefined}
        className="max-h-[88svh] gap-0 overflow-y-auto border-0 bg-[#fffdf5]"
        onCloseAutoFocus={(event) => {
          // The bar is gone when the order was emptied: go back to the start of the shop instead.
          if (!isEmpty) return;
          event.preventDefault();
          document.getElementById('shop-page-title')?.focus();
        }}
      >
        <PadPage
          order={order}
          lang={lang}
          titleRef={title}
          title={
            <div className="flex h-9 items-center justify-between gap-3">
              <SheetTitle ref={title} tabIndex={-1} className={titleClass}>
                {t('shop.cart.title')}
              </SheetTitle>
              <SheetClose className={plainButton}>{t('common.close')}</SheetClose>
            </div>
          }
        />
      </SheetContent>
    </Sheet>
  );
}
