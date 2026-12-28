import { publicPath, type PublicPage } from '@pachamama/shared';
import { Menu } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, NavLink, useLocation } from 'react-router';
import { LanguageSwitcher } from '@/components/language-switcher';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet';
import { InstagramLink } from './instagram-link';
import { ReserveButton } from './reserve-button';
import { useLang } from './use-lang';

const NAV_PAGES = [
  'menu',
  'story',
  'events',
  'shop',
  'contact',
] as const satisfies readonly PublicPage[];

const navLinkClass =
  'inline-flex min-h-11 items-center rounded-sm px-1 underline-offset-8 decoration-2 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 aria-[current=page]:text-aji-deep aria-[current=page]:underline aria-[current=page]:decoration-aji-deep';

export function SiteHeader() {
  const { t } = useTranslation();
  const lang = useLang();
  const [open, setOpen] = useState(false);
  const { pathname } = useLocation();
  const [lastPath, setLastPath] = useState(pathname);
  const headerRef = useRef<HTMLElement>(null);

  // Publish the header height so other sticky elements (menu category bar) and anchor jumps sit below it.
  useEffect(() => {
    const header = headerRef.current;
    if (!header) return;
    const root = document.documentElement;
    const update = () => root.style.setProperty('--site-header-h', `${header.offsetHeight}px`);
    update();
    const observer = new ResizeObserver(update);
    observer.observe(header);
    return () => {
      observer.disconnect();
      root.style.removeProperty('--site-header-h');
    };
  }, []);

  // Close the mobile menu after any navigation (page links, language switch, logo).
  if (pathname !== lastPath) {
    setLastPath(pathname);
    setOpen(false);
  }

  return (
    <header
      ref={headerRef}
      className="sticky top-0 z-30 border-b border-selva/15 bg-papel/95 text-tierra backdrop-blur-md"
    >
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-50 focus:rounded-md focus:bg-selva focus:px-4 focus:py-2 focus:text-papel"
      >
        {t('nav.skip')}
      </a>
      <div className="mx-auto flex min-h-24 max-w-[1440px] items-center justify-between gap-3 px-4 md:px-10 lg:grid lg:grid-cols-[1fr_auto_1fr] lg:px-6 xl:px-14">
        <Link
          to={publicPath('home', lang)}
          className="flex shrink-0 items-center gap-3 justify-self-start rounded-sm border-2 border-selva px-3 py-2 transition-colors hover:bg-selva/5 focus-visible:outline-2 focus-visible:outline-offset-4"
        >
          <img src="/images/logo-mark.png" alt="" width={36} height={36} className="size-9" />
          <span className="font-display text-lg leading-none font-semibold tracking-[0.2em] text-selva sm:text-xl">
            PACHAMAMA
          </span>
          <span className="sr-only">{t('nav.home')}</span>
        </Link>

        <nav aria-label={t('nav.label')} className="hidden lg:block">
          <ul className="flex items-center gap-4 text-sm font-medium whitespace-nowrap xl:gap-8">
            {NAV_PAGES.map((page) => (
              <li key={page}>
                <NavLink to={publicPath(page, lang)} className={navLinkClass}>
                  {t(`nav.${page}`)}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>

        <div className="flex items-center gap-2 justify-self-end md:gap-4 lg:gap-2 xl:gap-4">
          <InstagramLink className="hidden text-selva xl:inline-flex" />
          <LanguageSwitcher className="hidden md:inline-flex" />
          <ReserveButton
            tone="onLight"
            size="sm"
            className="hidden whitespace-nowrap sm:inline-flex"
          />
          <Sheet open={open} onOpenChange={setOpen}>
            <SheetTrigger
              className="inline-flex size-11 items-center justify-center rounded-md text-selva transition-colors hover:bg-selva/10 focus-visible:outline-2 lg:hidden"
              aria-label={t('nav.open')}
            >
              <Menu aria-hidden="true" className="size-6" />
            </SheetTrigger>
            <SheetContent side="right" className="bg-selva text-papel">
              <SheetTitle className="px-6 pt-6 font-display text-2xl text-papel">
                Pachamama
              </SheetTitle>
              <SheetDescription className="sr-only">{t('nav.label')}</SheetDescription>
              <nav aria-label={t('nav.label')} className="px-6">
                <ul className="flex flex-col gap-1 text-lg">
                  {NAV_PAGES.map((page) => (
                    <li key={page}>
                      <NavLink
                        to={publicPath(page, lang)}
                        onClick={() => setOpen(false)}
                        className={`${navLinkClass} block py-3 focus-visible:outline-maiz`}
                      >
                        {t(`nav.${page}`)}
                      </NavLink>
                    </li>
                  ))}
                </ul>
              </nav>
              <div className="mt-auto flex flex-col gap-6 px-6 pb-8">
                <ReserveButton tone="onDark" />
                <div className="flex items-center justify-between gap-4">
                  <LanguageSwitcher
                    align="start"
                    className="text-base focus-visible:outline-maiz"
                  />
                  <InstagramLink className="focus-visible:outline-maiz" />
                </div>
              </div>
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </header>
  );
}
