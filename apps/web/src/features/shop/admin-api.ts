import {
  adminProductSchema,
  adminShopCategorySchema,
  type ProductListQuery,
  type ProductUpdate,
  type ShopCategoryUpdate,
} from '@pachamama/shared';
import { useMutation, useQueries, useQuery, useQueryClient } from '@tanstack/react-query';
import { z } from 'zod';
import { type PageValue, pageParams } from '@/components/admin/pager';
import { apiGet, apiSend, pageOf } from '@/lib/api';
import { queryString } from '@/lib/query-string';
import { publicShopKey } from './public-api';

const BASE = '/api/v1/admin/shop';
const adminShopKey = ['admin', 'shop'] as const;

const categoryResponse = z.object({ data: adminShopCategorySchema });
const categoriesResponse = z.object({ data: z.array(adminShopCategorySchema) });
const productResponse = z.object({ data: adminProductSchema });
const productsResponse = pageOf(adminProductSchema);

export function useShopCategories() {
  return useQuery({
    queryKey: [...adminShopKey, 'categories'],
    queryFn: async ({ signal }) =>
      (await apiGet(`${BASE}/categories`, categoriesResponse, { signal })).data,
  });
}

export function useShopCategory(id: number | undefined) {
  return useQuery({
    queryKey: [...adminShopKey, 'categories', id ?? 0],
    enabled: id !== undefined,
    queryFn: async ({ signal }) =>
      (await apiGet(`${BASE}/categories/${id}`, categoryResponse, { signal })).data,
  });
}

/** Una página de productos por cada categoría pedida, en el mismo orden. */
export function useProductPages(
  requests: { filters: ProductListQuery & { categoryId: number }; page: PageValue }[],
) {
  return useQueries({
    queries: requests.map(({ filters, page }) => ({
      queryKey: [...adminShopKey, 'products', 'list', filters.categoryId, filters, page] as const,
      // Solo de la misma categoría: nunca se enseñan productos de otra.
      placeholderData: (
        previous: z.infer<typeof productsResponse> | undefined,
        query: { queryKey: readonly unknown[] } | undefined,
      ) => (query?.queryKey[4] === filters.categoryId ? previous : undefined),
      queryFn: ({ signal }: { signal: AbortSignal }) =>
        apiGet(
          `${BASE}/products${queryString({ ...filters, ...pageParams(page) })}`,
          productsResponse,
          { signal },
        ),
    })),
  });
}

export function useProduct(id: number | undefined) {
  return useQuery({
    queryKey: [...adminShopKey, 'products', id ?? 0],
    enabled: id !== undefined,
    // El formulario espera al dato recién leído: el staff puede haberlo marcado agotado.
    refetchOnMount: 'always',
    queryFn: async ({ signal }) =>
      (await apiGet(`${BASE}/products/${id}`, productResponse, { signal })).data,
  });
}

/** Tras escribir se recargan el panel y la tienda pública. */
function useShopMutation<TArgs, TResult>(mutationFn: (args: TArgs) => Promise<TResult>) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn,
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: adminShopKey }),
        queryClient.invalidateQueries({ queryKey: publicShopKey }),
      ]);
    },
  });
}

/** Alta (sin `id`) o cambio de una categoría. */
export function useSaveShopCategory() {
  return useShopMutation(
    async ({ id, data }: { id?: number; data: ShopCategoryUpdate }) =>
      (
        await apiSend(
          id === undefined ? 'POST' : 'PATCH',
          id === undefined ? `${BASE}/categories` : `${BASE}/categories/${id}`,
          data,
          categoryResponse,
        )
      ).data,
  );
}

/** Alta (sin `id`) o cambio de un producto. */
export function useSaveProduct() {
  return useShopMutation(
    async ({ id, data }: { id?: number; data: ProductUpdate }) =>
      (
        await apiSend(
          id === undefined ? 'POST' : 'PATCH',
          id === undefined ? `${BASE}/products` : `${BASE}/products/${id}`,
          data,
          productResponse,
        )
      ).data,
  );
}

/** Sube la foto de un producto o, con `null`, la quita. */
export function useSetProductImage() {
  return useShopMutation(async ({ id, image }: { id: number; image: File | null }) => {
    const path = `${BASE}/products/${id}/image`;
    if (!image) return (await apiSend('DELETE', path, undefined, productResponse)).data;
    const form = new FormData();
    form.set('image', image);
    return (await apiSend('PUT', path, form, productResponse)).data;
  });
}

type Kind = 'categories' | 'products';

export function useDeleteShopItem() {
  return useShopMutation(async ({ kind, id }: { kind: Kind; id: number }) => {
    await apiSend('DELETE', `${BASE}/${kind}/${id}`);
  });
}

export function useReorderShop(kind: Kind) {
  return useShopMutation(async (ids: number[]) => {
    await apiSend('PUT', `${BASE}/${kind}/order`, { ids });
  });
}
