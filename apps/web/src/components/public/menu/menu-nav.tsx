import type { Language } from '@pachamama/shared';
import { useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { cn } from '@/lib/utils';
import { Localized } from '../localized';
import { ALLERGENS_ANCHOR, type MenuGroup, type MenuSectionData } from './menu-groups';
import { goToSection } from './use-scroll-spy';

type Props = {
  sections: MenuSectionData[];
  lang: Language;
  showAllergens: boolean;
  /** Id of the section being read (see useScrollSpy). */
  active: string | undefined;
};

const GROUPS: MenuGroup[] = ['food', 'drinks'];

/** Phone/tablet: the category links as a sticky horizontal bar under the site header. */
export function MenuBar({ sections, lang, showAllergens, active }: Props) {
  const { t } = useTranslation();
  const barRef = useRef<HTMLUListElement>(null);

  // Keep the current chip visible inside the bar without moving the page.
  useEffect(() => {
    const bar = barRef.current;
    const chip = bar?.querySelector<HTMLElement>('[aria-current]');
    if (!bar || !chip) return;
    const target = chip.offsetLeft - bar.clientWidth / 2 + chip.clientWidth / 2;
    bar.scrollLeft = Math.max(0, target);
  }, [active]);

  return (
    <nav
      aria-label={t('menu.categoriesNav')}
      className="sticky top-(--site-header-h,0px) z-20 border-b border-selva/15 bg-papel/95 backdrop-blur-md lg:hidden"
    >
      <ul ref={barRef} className="flex gap-2 overflow-x-auto px-4 py-2 md:px-10">
        {sections.map((section) => {
          const current = section.anchor === active;
          return (
            <li key={section.anchor} className="shrink-0">
              <a
                href={`#${section.anchor}`}
                aria-current={current ? 'location' : undefined}
                onClick={(event) => goToSection(event, section.anchor)}
                className={cn(
                  'flex min-h-11 items-center gap-2 rounded-full border px-4 text-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-2',
                  current
                    ? 'border-selva bg-selva font-semibold text-papel'
                    : 'border-selva/25 text-selva hover:border-selva/60 hover:bg-selva/5',
                )}
              >
                <Localized
                  lang={lang}
                  de={section.category.nameDe}
                  es={section.category.nameEs}
                  en={section.category.nameEn}
                />
                <span className="text-xs">{section.dishes.length || '—'}</span>
              </a>
            </li>
          );
        })}
        {showAllergens ? (
          <li className="shrink-0">
            <a
              href={`#${ALLERGENS_ANCHOR}`}
              aria-current={active === ALLERGENS_ANCHOR ? 'location' : undefined}
              onClick={(event) => goToSection(event, ALLERGENS_ANCHOR)}
              className="flex min-h-11 items-center rounded-full px-3 text-sm text-selva underline decoration-selva/40 underline-offset-4 transition-colors hover:text-aji-deep hover:decoration-aji-deep focus-visible:outline-2 focus-visible:outline-offset-2"
            >
              {t('menuPage.allergensLink')}
            </a>
          </li>
        ) : null}
      </ul>
    </nav>
  );
}

/**
 * Desktop: category menu that follows the scroll (sticky under the site header, with its own
 * scroll when taller than the screen), grouped like the Figma (from the kitchen / in the glass).
 */
export function MenuSidebar({ sections, lang, showAllergens, active }: Props) {
  const { t } = useTranslation();
  return (
    <aside className="hidden lg:block">
      <nav
        aria-label={t('menu.categoriesNav')}
        className="sticky top-[calc(var(--site-header-h,0px)+1.5rem)] max-h-[calc(100svh-var(--site-header-h,0px)-3rem)] overflow-y-auto pr-2"
      >
        {GROUPS.map((group) => {
          const items = sections.filter((s) => s.group === group);
          if (items.length === 0) return null;
          return (
            <div key={group} className="mb-6">
              <p className="mb-3 px-3 text-xs font-semibold tracking-[.18em] text-aji-deep">
                {t(`menuPage.groups.${group}`)}
              </p>
              <ul>
                {items.map((section) => {
                  const current = section.anchor === active;
                  return (
                    <li key={section.anchor}>
                      <a
                        href={`#${section.anchor}`}
                        aria-current={current ? 'location' : undefined}
                        onClick={(event) => goToSection(event, section.anchor)}
                        className={cn(
                          'flex min-h-11 w-full items-center justify-between gap-3 rounded-lg px-3 py-2 text-left text-sm focus-visible:outline-2 focus-visible:outline-offset-2 motion-safe:transition-colors',
                          current
                            ? 'bg-selva font-semibold text-papel'
                            : 'text-tierra/80 hover:bg-selva/5',
                        )}
                      >
                        <span>
                          <Localized
                            lang={lang}
                            de={section.category.nameDe}
                            es={section.category.nameEs}
                            en={section.category.nameEn}
                          />
                        </span>
                        <span className="text-xs">{section.dishes.length || '—'}</span>
                      </a>
                    </li>
                  );
                })}
              </ul>
            </div>
          );
        })}
        {showAllergens ? (
          <a
            href={`#${ALLERGENS_ANCHOR}`}
            aria-current={active === ALLERGENS_ANCHOR ? 'location' : undefined}
            onClick={(event) => goToSection(event, ALLERGENS_ANCHOR)}
            className="flex min-h-11 items-center px-3 text-sm text-selva underline decoration-selva/40 underline-offset-4 transition-colors hover:text-aji-deep hover:decoration-aji-deep focus-visible:outline-2 focus-visible:outline-offset-2 aria-[current]:font-semibold"
          >
            {t('menuPage.allergensLink')}
          </a>
        ) : null}
      </nav>
    </aside>
  );
}
