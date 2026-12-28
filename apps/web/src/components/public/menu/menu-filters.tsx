import { useTranslation } from 'react-i18next';
import { cn } from '@/lib/utils';
import type { DietFilter } from './menu-groups';

const DIETS: DietFilter[] = ['all', 'vegan', 'vegetarian'];

type Props = {
  query: string;
  diet: DietFilter;
  count: number;
  onQuery: (value: string) => void;
  onDiet: (value: DietFilter) => void;
};

/** Search box, diet filters and the live count of dishes shown. */
export function MenuFilters({ query, diet, count, onQuery, onDiet }: Props) {
  const { t } = useTranslation();
  return (
    <div className="mb-10 rounded-xl border border-selva/15 bg-white p-4 md:p-6">
      <label className="flex min-h-12 items-center gap-3 rounded-lg border border-selva/25 bg-papel px-4 focus-within:outline-2 focus-within:outline-selva">
        <span aria-hidden="true" className="text-selva">
          ⌕
        </span>
        <input
          type="search"
          aria-label={t('menuPage.searchLabel')}
          placeholder={t('menuPage.searchPlaceholder')}
          value={query}
          onChange={(event) => onQuery(event.target.value)}
          className="min-h-12 min-w-0 flex-1 bg-transparent text-sm outline-none"
        />
      </label>
      <div className="mt-4 flex flex-wrap items-center gap-2">
        {DIETS.map((value) => (
          <button
            key={value}
            type="button"
            aria-pressed={diet === value}
            onClick={() => onDiet(value)}
            className={cn(
              'min-h-11 rounded-full border px-4 text-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-2',
              diet === value
                ? 'border-selva bg-selva text-papel'
                : 'border-selva/25 text-selva hover:border-selva/60 hover:bg-selva/5',
            )}
          >
            {t(`menuPage.filters.${value}`)}
          </button>
        ))}
        <span role="status" className="ml-auto text-xs text-muted-foreground">
          {t('menuPage.entries', { count })}
        </span>
      </div>
    </div>
  );
}
