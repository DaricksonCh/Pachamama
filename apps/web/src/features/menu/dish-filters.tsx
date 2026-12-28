import type { AdminCategory } from '@pachamama/shared';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { FilterBar, SearchField, SelectField } from '@/components/admin/filter-bar';
import type { DishFilters as Filters } from './api';
import type { DishFilterKey } from './use-dish-filters';
import { useMenuName, useMenuNameLang } from './use-menu-name';

const SEARCH_DELAY_MS = 300;

/** Búsqueda y filtros del listado de platos (el estado vive en la URL, ver `useDishFilters`). */
export function DishFilters({
  categories,
  filters,
  onChange,
  onReset,
}: {
  categories: AdminCategory[];
  filters: Filters;
  onChange: (patch: Partial<Record<DishFilterKey, string | undefined>>, replace?: boolean) => void;
  onReset: () => void;
}) {
  const { t } = useTranslation();
  const nameOf = useMenuName();
  const nameLangOf = useMenuNameLang();
  const [text, setText] = useState(filters.q ?? '');
  const currentQ = filters.q;

  // La búsqueda se aplica al dejar de escribir (sin llenar el historial con cada tecla).
  useEffect(() => {
    const next = text.trim() || undefined;
    if (next === currentQ) return;
    const timer = setTimeout(() => onChange({ q: next }, true), SEARCH_DELAY_MS);
    return () => clearTimeout(timer);
  }, [text, currentQ, onChange]);

  return (
    <FilterBar
      label={t('admin.menu.dishes.filters.label')}
      active={Object.keys(filters).length > 0}
      onReset={() => {
        setText('');
        onReset();
      }}
      onSubmit={() => onChange({ q: text.trim() || undefined }, true)}
    >
      <SearchField label={t('admin.menu.dishes.filters.search')} value={text} onChange={setText} />
      <SelectField
        label={t('admin.menu.dishes.filters.category')}
        value={filters.categoryId ?? ''}
        onChange={(categoryId) => onChange({ categoryId })}
      >
        <option value="">{t('admin.menu.dishes.filters.allCategories')}</option>
        {categories.map((category) => (
          <option key={category.id} value={category.id} lang={nameLangOf(category)}>
            {nameOf(category)}
          </option>
        ))}
      </SelectField>
      <SelectField
        label={t('admin.menu.dishes.filters.status')}
        value={filters.status ?? ''}
        onChange={(status) => onChange({ status })}
      >
        <option value="">{t('admin.menu.dishes.filters.statusActive')}</option>
        <option value="visible">{t('admin.menu.status.visible')}</option>
        <option value="hidden">{t('admin.menu.status.hidden')}</option>
        <option value="archived">{t('admin.menu.status.archived')}</option>
      </SelectField>
      <div className="flex flex-col justify-end gap-2">
        {(['provisional', 'withoutImage'] as const).map((key) => (
          <div key={key} className="flex items-center gap-2">
            <input
              type="checkbox"
              id={`dish-filter-${key}`}
              className="size-4 accent-primary"
              checked={filters[key] === true}
              onChange={(event) => onChange({ [key]: event.target.checked ? 'true' : undefined })}
            />
            <label htmlFor={`dish-filter-${key}`} className="text-sm">
              {t(`admin.menu.dishes.filters.${key}`)}
            </label>
          </div>
        ))}
      </div>
    </FilterBar>
  );
}
