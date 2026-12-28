import { ArrowLeft } from 'lucide-react';
import { type ReactNode, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router';
import { useCurrentUser } from '@/features/auth/use-current-user';
import { LoadError, LoadingBlock } from '@/features/menu/load-states';
import { useProduct, useShopCategories, useShopCategory } from '@/features/shop/admin-api';
import { ProductForm } from '@/features/shop/product-form';
import { ShopCategoryForm } from '@/features/shop/shop-category-form';
import { ApiError } from '@/lib/api';

const LIST = '/admin/shop';

function useFormRoute() {
  const params = useParams();
  const navigate = useNavigate();
  const id = Number(params.id);
  return {
    isNew: params.id === undefined,
    id: Number.isInteger(id) && id > 0 ? id : undefined,
    isAdmin: useCurrentUser().data?.role === 'admin',
    goBack: useCallback(() => void navigate(LIST), [navigate]),
  };
}

function FormPage({ title, children }: { title: string; children: ReactNode }) {
  const { t } = useTranslation();
  return (
    <section className="space-y-6">
      <div className="space-y-2">
        <Link
          to={LIST}
          className="inline-flex items-center gap-1 text-sm text-muted-foreground underline-offset-4 hover:underline"
        >
          <ArrowLeft className="size-4" aria-hidden="true" />
          {t('admin.shop.backToList')}
        </Link>
        <h1 className="font-display text-3xl font-bold">{title}</h1>
      </div>
      {children}
    </section>
  );
}

const isNotFound = (error: unknown) => error instanceof ApiError && error.status === 404;
const loading = <LoadingBlock rows={['h-9', 'h-9', 'h-20']} className="max-w-3xl space-y-4" />;

export function ShopCategoryFormPage() {
  const { t } = useTranslation();
  const { isNew, id, isAdmin, goBack } = useFormRoute();
  const query = useShopCategory(id);

  let body;
  if (!isAdmin) body = <p role="alert">{t('admin.menu.errors.forbidden')}</p>;
  else if (isNew) body = <ShopCategoryForm onSaved={goBack} />;
  else if (id === undefined || isNotFound(query.error)) {
    body = <p role="alert">{t('admin.menu.categories.notFound')}</p>;
  } else if (query.isPending) body = loading;
  else if (query.isError) body = <LoadError onRetry={() => void query.refetch()} />;
  else body = <ShopCategoryForm category={query.data} onSaved={goBack} />;

  return (
    <FormPage title={t(isNew ? 'admin.menu.categories.new' : 'admin.menu.categories.edit')}>
      {body}
    </FormPage>
  );
}

export function ProductFormPage() {
  const { t } = useTranslation();
  const { isNew, id, isAdmin, goBack } = useFormRoute();
  const [search] = useSearchParams();
  const query = useProduct(id);
  const categories = useShopCategories();
  const suggested = Number(search.get('category')) || undefined;

  let body;
  if (isNew && !isAdmin) body = <p role="alert">{t('admin.menu.errors.forbidden')}</p>;
  else if (!isNew && (id === undefined || isNotFound(query.error))) {
    body = <p role="alert">{t('admin.shop.notFound')}</p>;
  } else if (categories.isError || (!isNew && query.isError)) {
    body = (
      <LoadError
        onRetry={() => {
          void categories.refetch();
          if (!isNew) void query.refetch();
        }}
      />
    );
  } else if (categories.isPending || (!isNew && !query.isFetchedAfterMount)) body = loading;
  else {
    body = (
      <ProductForm
        product={isNew ? undefined : query.data}
        categories={categories.data}
        categoryId={suggested}
        readOnly={!isAdmin}
        onSaved={goBack}
      />
    );
  }

  return (
    <FormPage title={t(isNew ? 'admin.shop.newProduct' : 'admin.shop.editProduct')}>
      {body}
    </FormPage>
  );
}
