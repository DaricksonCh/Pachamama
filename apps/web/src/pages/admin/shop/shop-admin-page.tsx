import type { AdminProduct, AdminShopCategory, ProductUpdate } from '@pachamama/shared';
import { ImageOff } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { toast } from 'sonner';
import { useLang } from '@/components/public/use-lang';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { useCurrentUser } from '@/features/auth/use-current-user';
import { LoadError, LoadingBlock } from '@/features/menu/load-states';
import { formatPrice } from '@/features/menu/price-format';
import { ReorderButtons } from '@/features/menu/reorder-buttons';
import { StatusBadge } from '@/features/menu/status-badge';
import { useMenuName, useMenuNameLang } from '@/features/menu/use-menu-name';
import { useReorderList } from '@/features/menu/use-reorder-list';
import {
  useDeleteShopItem,
  useProducts,
  useReorderShop,
  useSaveProduct,
  useShopCategories,
} from '@/features/shop/admin-api';

type ToDelete = { kind: 'categories' | 'products'; id: number; name: string };

function CategoryProducts({
  category,
  products,
  isAdmin,
  onDelete,
  onStale,
}: {
  category: AdminShopCategory;
  products: AdminProduct[];
  isAdmin: boolean;
  onDelete: (item: ToDelete) => void;
  onStale: () => void;
}) {
  const { t } = useTranslation();
  const lang = useLang();
  const nameOf = useMenuName();
  const nameLangOf = useMenuNameLang();
  const save = useSaveProduct();
  const reorder = useReorderList(useReorderShop('products'), products, nameOf, onStale);

  const change = async (product: AdminProduct, data: ProductUpdate, message: string) => {
    try {
      await save.mutateAsync({ id: product.id, data });
      toast.success(t(message, { name: nameOf(product) }));
    } catch {
      toast.error(t('admin.menu.errors.saveFailed'));
    }
  };

  if (products.length === 0) {
    return <p className="text-muted-foreground">{t('admin.shop.emptyCategory')}</p>;
  }

  return (
    <>
      <Table>
        <caption className="sr-only">{nameOf(category)}</caption>
        <TableHeader>
          <TableRow>
            <TableHead>{t('admin.menu.dishes.columns.image')}</TableHead>
            <TableHead>{t('admin.menu.dishes.columns.name')}</TableHead>
            <TableHead>{t('admin.menu.dishes.columns.price')}</TableHead>
            <TableHead>{t('admin.menu.dishes.columns.status')}</TableHead>
            <TableHead>{t('admin.menu.dishes.columns.actions')}</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {products.map((product, index) => {
            const name = nameOf(product);
            const visible = product.status === 'visible';
            return (
              <TableRow key={product.id}>
                <TableCell>
                  {product.image ? (
                    <img
                      src={product.image.w400}
                      alt=""
                      loading="lazy"
                      className="size-14 rounded-sm object-cover"
                    />
                  ) : (
                    <span className="flex size-14 items-center justify-center rounded-sm border border-dashed text-muted-foreground">
                      <ImageOff className="size-4" aria-hidden="true" />
                      <span className="sr-only">{t('admin.menu.dishes.noImage')}</span>
                    </span>
                  )}
                </TableCell>
                <TableCell className="font-medium whitespace-normal" lang={nameLangOf(product)}>
                  {name}
                </TableCell>
                <TableCell className="tabular-nums">{formatPrice(lang, product.price)}</TableCell>
                <TableCell>
                  <div className="flex flex-wrap gap-1">
                    <StatusBadge status={product.status} />
                    {product.isAvailable ? null : (
                      <Badge variant="outline">{t('admin.shop.soldOut')}</Badge>
                    )}
                    {product.isProvisional ? (
                      <Badge variant="outline">{t('admin.menu.dishes.provisional')}</Badge>
                    ) : null}
                  </div>
                </TableCell>
                <TableCell>
                  <div className="flex flex-wrap items-center gap-2">
                    <Button asChild variant="outline" size="sm">
                      <Link
                        to={`/admin/shop/products/${product.id}`}
                        aria-label={t(isAdmin ? 'admin.menu.editNamed' : 'admin.menu.viewNamed', {
                          name,
                        })}
                      >
                        {t(isAdmin ? 'admin.menu.edit' : 'admin.menu.view')}
                      </Link>
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={save.isPending}
                      aria-label={t(
                        product.isAvailable
                          ? 'admin.shop.markSoldOutNamed'
                          : 'admin.shop.markAvailableNamed',
                        { name },
                      )}
                      onClick={() =>
                        void change(
                          product,
                          { isAvailable: !product.isAvailable },
                          product.isAvailable ? 'admin.shop.nowSoldOut' : 'admin.shop.nowAvailable',
                        )
                      }
                    >
                      {t(product.isAvailable ? 'admin.shop.soldOut' : 'admin.shop.available')}
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={save.isPending}
                      aria-label={t(
                        visible ? 'admin.menu.dishes.hideNamed' : 'admin.menu.dishes.showNamed',
                        { name },
                      )}
                      onClick={() =>
                        void change(
                          product,
                          { status: visible ? 'hidden' : 'visible' },
                          visible ? 'admin.menu.dishes.nowHidden' : 'admin.menu.dishes.nowVisible',
                        )
                      }
                    >
                      {t(visible ? 'admin.menu.dishes.hide' : 'admin.menu.dishes.show')}
                    </Button>
                    {isAdmin ? (
                      <>
                        <ReorderButtons
                          id={product.id}
                          index={index}
                          total={products.length}
                          name={name}
                          disabled={reorder.isPending}
                          onMove={(direction) => void reorder.move(index, direction)}
                        />
                        <Button
                          variant="outline"
                          size="sm"
                          aria-label={t('admin.events.deleteNamed', { name })}
                          onClick={() => onDelete({ kind: 'products', id: product.id, name })}
                        >
                          {t('admin.events.delete')}
                        </Button>
                      </>
                    ) : null}
                  </div>
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
      <p role="status" className="sr-only">
        {reorder.announcement}
      </p>
    </>
  );
}

/** Tienda en el panel: cada categoría con sus productos, en el orden en que salen en la web. */
export function ShopAdminPage() {
  const { t } = useTranslation();
  const isAdmin = useCurrentUser().data?.role === 'admin';
  const categories = useShopCategories();
  const products = useProducts();
  const remove = useDeleteShopItem();
  const nameOf = useMenuName();
  const nameLangOf = useMenuNameLang();
  const [toDelete, setToDelete] = useState<ToDelete | null>(null);
  const reload = () => {
    void categories.refetch();
    void products.refetch();
  };
  const reorder = useReorderList(
    useReorderShop('categories'),
    categories.data,
    nameOf,
    reload,
    'category',
  );

  const confirmDelete = async () => {
    if (!toDelete) return;
    try {
      await remove.mutateAsync(toDelete);
      toast.success(t('admin.shop.deleted', { name: toDelete.name }));
    } catch {
      toast.error(t('admin.shop.deleteFailed'));
      reload();
    }
    setToDelete(null);
  };

  let content;
  if (categories.isError || products.isError) {
    content = <LoadError onRetry={reload} />;
  } else if (categories.isPending || products.isPending) {
    content = <LoadingBlock rows={['h-12', 'h-20', 'h-20']} />;
  } else if (categories.data.length === 0) {
    content = <p className="text-muted-foreground">{t('admin.shop.empty')}</p>;
  } else {
    content = categories.data.map((category, index) => {
      const name = nameOf(category);
      return (
        <section
          key={category.id}
          aria-labelledby={`shop-category-${category.id}`}
          className="space-y-3 border-t pt-5"
        >
          <div className="flex flex-wrap items-center gap-3">
            <h2
              id={`shop-category-${category.id}`}
              lang={nameLangOf(category)}
              className="font-display text-xl font-semibold"
            >
              {name}
            </h2>
            <StatusBadge status={category.status} />
            {isAdmin ? (
              <div className="flex flex-wrap items-center gap-2 sm:ml-auto">
                <Button asChild variant="outline" size="sm">
                  <Link
                    to={`/admin/shop/products/new?category=${category.id}`}
                    aria-label={t('admin.shop.addProductTo', { name })}
                  >
                    {t('admin.shop.addProduct')}
                  </Link>
                </Button>
                <Button asChild variant="outline" size="sm">
                  <Link
                    to={`/admin/shop/categories/${category.id}`}
                    aria-label={t('admin.menu.editNamed', { name })}
                  >
                    {t('admin.menu.edit')}
                  </Link>
                </Button>
                <ReorderButtons
                  id={category.id}
                  scope="category"
                  index={index}
                  total={categories.data.length}
                  name={name}
                  disabled={reorder.isPending}
                  onMove={(direction) => void reorder.move(index, direction)}
                />
                {category.productCount === 0 ? (
                  <Button
                    variant="outline"
                    size="sm"
                    aria-label={t('admin.events.deleteNamed', { name })}
                    onClick={() => setToDelete({ kind: 'categories', id: category.id, name })}
                  >
                    {t('admin.events.delete')}
                  </Button>
                ) : null}
              </div>
            ) : null}
          </div>
          <CategoryProducts
            category={category}
            products={products.data.filter((p) => p.categoryId === category.id)}
            isAdmin={isAdmin}
            onDelete={setToDelete}
            onStale={reload}
          />
        </section>
      );
    });
  }

  return (
    <section className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-3xl font-bold">{t('admin.shop.title')}</h1>
        {isAdmin ? (
          <Button asChild>
            <Link to="/admin/shop/categories/new">{t('admin.menu.categories.new')}</Link>
          </Button>
        ) : null}
      </div>
      <p className="max-w-prose text-muted-foreground">{t('admin.shop.intro')}</p>

      {content}

      <p role="status" className="sr-only">
        {reorder.announcement}
      </p>
      <AlertDialog open={toDelete !== null} onOpenChange={(open) => !open && setToDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {t('admin.events.deleteTitle', { name: toDelete?.name ?? '' })}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {t(
                toDelete?.kind === 'categories'
                  ? 'admin.shop.deleteCategoryText'
                  : 'admin.shop.deleteProductText',
              )}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t('admin.menu.cancel')}</AlertDialogCancel>
            <AlertDialogAction
              disabled={remove.isPending}
              onClick={(e) => {
                e.preventDefault();
                void confirmDelete();
              }}
            >
              {t('admin.events.delete')}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </section>
  );
}
