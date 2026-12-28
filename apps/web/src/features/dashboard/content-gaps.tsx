import type { Dashboard } from '@pachamama/shared';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { useLang } from '@/components/public/use-lang';

/** Lo que le falta a la carta y a la tienda; cada cifra abre su listado ya filtrado. */
export function ContentGaps({ gaps: { menu, shop } }: { gaps: Dashboard['gaps'] }) {
  const { t } = useTranslation();
  const lang = useLang();
  const items = [
    ['dishesWithoutAllergens', menu.withoutAllergens, 'menu/dishes?withoutAllergens=true'],
    ['provisionalDishes', menu.provisional, 'menu/dishes?provisional=true'],
    ['dishesWithoutImage', menu.withoutImage, 'menu/dishes?withoutImage=true'],
    ['dishesWithoutEnglish', menu.withoutEnglish, 'menu/dishes?withoutEnglish=true'],
    ['provisionalProducts', shop.provisional, 'shop?state=provisional'],
    ['productsWithoutImage', shop.withoutImage, 'shop?state=withoutImage'],
    ['soldOutProducts', shop.soldOut, 'shop?state=soldOut'],
  ] as const;
  const open = items.filter(([, count]) => count > 0);

  return (
    <section aria-labelledby="dashboard-gaps" className="space-y-3">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h2 id="dashboard-gaps" className="font-display text-xl font-semibold">
          {t('admin.dashboard.gaps.title')}
        </h2>
        <Link
          to={`/${lang}`}
          className="text-sm font-medium text-primary underline underline-offset-4"
        >
          {t('admin.dashboard.gaps.viewSite')}
        </Link>
      </div>
      {open.length === 0 ? (
        <p className="text-muted-foreground">{t('admin.dashboard.gaps.none')}</p>
      ) : (
        <ul className="gap-x-8 sm:columns-2">
          {open.map(([key, count, path]) => (
            <li key={key} className="break-inside-avoid border-t">
              <Link
                to={`/admin/${path}`}
                className="flex justify-between gap-3 py-2.5 underline-offset-4 hover:underline"
              >
                <span>{t(`admin.dashboard.gaps.${key}`)}</span>
                <span className="font-semibold tabular-nums">{count}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
