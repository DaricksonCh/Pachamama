import type { AdminCategory, MenuStatus } from '@pachamama/shared';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { type Column, DataTable } from '@/components/admin/data-table';
import { FilterBar, QuickFilter, SearchField } from '@/components/admin/filter-bar';
import { Button } from '@/components/ui/button';
import { useCurrentUser } from '@/features/auth/use-current-user';
import { useCategories, useReorder } from '@/features/menu/api';
import { ReorderButtons } from '@/features/menu/reorder-buttons';
import { StatusBadge } from '@/features/menu/status-badge';
import { useCategoryStatus } from '@/features/menu/use-category-status';
import { useMenuName, useMenuNameLang } from '@/features/menu/use-menu-name';
import { useReorderList } from '@/features/menu/use-reorder-list';
import { matchesText } from '@/lib/search-text';

type Filter = 'active' | 'archived';

export function CategoriesPage() {
  const { t } = useTranslation();
  const { data: user } = useCurrentUser();
  const isAdmin = user?.role === 'admin';
  const [filter, setFilter] = useState<Filter>('active');
  const [search, setSearch] = useState('');
  const status: MenuStatus | undefined = filter === 'archived' ? 'archived' : undefined;
  const { data, isError, refetch } = useCategories(status);

  const nameOf = useMenuName();
  const nameLangOf = useMenuNameLang();
  const categoryStatus = useCategoryStatus(nameOf);
  // Si la lista quedó desfasada (otra persona añadió o archivó categorías), se recarga.
  const reorder = useReorderList(useReorder('categories'), data, nameOf, () => void refetch());

  const searching = search.trim() !== '';
  const rows = data?.filter((c) => matchesText(search, c.nameDe, c.nameEs, c.nameEn));
  const emptyText = searching
    ? t('admin.table.emptyFiltered')
    : t(
        filter === 'archived'
          ? 'admin.menu.categories.emptyArchived'
          : 'admin.menu.categories.empty',
      );

  const columns: Column<AdminCategory>[] = [
    {
      key: 'name',
      header: t('admin.menu.categories.columns.name'),
      className: 'font-medium',
      lang: nameLangOf,
      cell: nameOf,
    },
    {
      key: 'status',
      header: t('admin.menu.categories.columns.status'),
      cell: (category) => <StatusBadge status={category.status} />,
    },
    {
      key: 'dishes',
      header: t('admin.menu.categories.columns.dishes'),
      align: 'end',
      cell: (category) => category.dishCount,
    },
    {
      key: 'actions',
      header: t('admin.menu.categories.columns.actions'),
      cell: (category, index) => (
        <div className="flex flex-wrap items-center gap-2">
          <Button asChild variant="outline" size="sm">
            <Link
              to={`/admin/menu/categories/${category.id}`}
              aria-label={t(isAdmin ? 'admin.menu.editNamed' : 'admin.menu.viewNamed', {
                name: nameOf(category),
              })}
            >
              {t(isAdmin ? 'admin.menu.edit' : 'admin.menu.view')}
            </Link>
          </Button>
          {isAdmin && filter === 'active' ? (
            <>
              {searching ? null : (
                <ReorderButtons
                  id={category.id}
                  index={index}
                  total={data?.length ?? 0}
                  name={nameOf(category)}
                  disabled={reorder.isPending}
                  onMove={(direction) => void reorder.move(index, direction)}
                />
              )}
              <Button
                variant="outline"
                size="sm"
                aria-label={t('admin.menu.archive.actionNamed', { name: nameOf(category) })}
                onClick={() => categoryStatus.askArchive(category)}
              >
                {t('admin.menu.archive.action')}
              </Button>
            </>
          ) : null}
          {isAdmin && filter === 'archived' ? (
            <Button
              variant="outline"
              size="sm"
              disabled={categoryStatus.isPending}
              aria-label={t('admin.menu.restoreNamed', { name: nameOf(category) })}
              onClick={() => void categoryStatus.restore(category)}
            >
              {t('admin.menu.restore')}
            </Button>
          ) : null}
        </div>
      ),
    },
  ];

  return (
    <section className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-3xl font-bold">{t('admin.menu.categories.title')}</h1>
        {isAdmin ? (
          <Button asChild>
            <Link to="/admin/menu/categories/new">{t('admin.menu.categories.new')}</Link>
          </Button>
        ) : null}
      </div>

      <FilterBar
        label={t('admin.table.filters')}
        active={searching}
        onReset={() => setSearch('')}
        quick={
          <QuickFilter
            label={t('admin.menu.filter.label')}
            options={(['active', 'archived'] as const).map((value) => ({
              value,
              label: t(`admin.menu.filter.${value}`),
            }))}
            isActive={(value) => filter === value}
            onChange={setFilter}
          />
        }
      >
        <SearchField label={t('admin.table.search')} value={search} onChange={setSearch} />
      </FilterBar>

      <DataTable
        caption={t('admin.menu.categories.title')}
        columns={columns}
        rows={rows}
        rowKey={(category) => category.id}
        isError={isError}
        onRetry={() => void refetch()}
        countLabel={(count) => t('admin.table.count', { count })}
        emptyText={emptyText}
        resetKey={`${filter}|${search}`}
      />

      <p role="status" className="sr-only">
        {reorder.announcement}
      </p>
      {categoryStatus.dialog}
    </section>
  );
}
