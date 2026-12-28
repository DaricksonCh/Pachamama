import {
  adminCategorySchema,
  adminDishSchema,
  type CategoryInput,
  type CategoryUpdate,
  type DishInput,
  type DishUpdate,
  type MenuStatus,
  menuSummarySchema,
} from '@pachamama/shared';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { z } from 'zod';
import { type PageValue, pageParams } from '@/components/admin/pager';
import { apiGet, apiSend, pageOf } from '@/lib/api';
import { queryString } from '@/lib/query-string';

const BASE = '/api/v1/admin/menu';

export interface CategoryFilters {
  status?: MenuStatus;
  q?: string;
}

export interface DishFilters {
  categoryId?: number;
  status?: MenuStatus;
  q?: string;
  provisional?: boolean;
  withoutImage?: boolean;
}

/** Claves de consulta de la carta: todas cuelgan de `all` para invalidarlas juntas. */
export const menuKeys = {
  all: ['admin', 'menu'] as const,
  summary: () => [...menuKeys.all, 'summary'] as const,
  categories: (status?: MenuStatus) => [...menuKeys.all, 'categories', { status }] as const,
  categoryPage: (filters: CategoryFilters, page: PageValue) =>
    [...menuKeys.all, 'categories', filters, page] as const,
  category: (id: number) => [...menuKeys.all, 'category', id] as const,
  dishes: (filters: DishFilters, page: PageValue) =>
    [...menuKeys.all, 'dishes', filters, page] as const,
  dish: (id: number) => [...menuKeys.all, 'dish', id] as const,
};

const summaryResponse = z.object({ data: menuSummarySchema });
const categoriesResponse = z.object({ data: z.array(adminCategorySchema) });
const categoryResponse = z.object({ data: adminCategorySchema });
const categoryPageResponse = pageOf(adminCategorySchema);
const dishesResponse = pageOf(adminDishSchema);
const dishResponse = z.object({ data: adminDishSchema });

export function useMenuSummary() {
  return useQuery({
    queryKey: menuKeys.summary(),
    queryFn: async ({ signal }) =>
      (await apiGet(`${BASE}/summary`, summaryResponse, { signal })).data,
  });
}

/** Todas las categorías, para los desplegables. */
export function useCategories(status?: MenuStatus) {
  return useQuery({
    queryKey: menuKeys.categories(status),
    queryFn: async ({ signal }) =>
      (await apiGet(`${BASE}/categories${queryString({ status })}`, categoriesResponse, { signal }))
        .data,
  });
}

/** Una página del listado de categorías. */
export function useCategoryPage(filters: CategoryFilters, page: PageValue) {
  return useQuery<z.infer<typeof categoryPageResponse>>({
    queryKey: menuKeys.categoryPage(filters, page),
    // Entre activas y archivadas no: las acciones de cada fila son distintas.
    placeholderData: (previous, query) =>
      (query?.queryKey[3] as CategoryFilters | undefined)?.status === filters.status
        ? previous
        : undefined,
    queryFn: ({ signal }) =>
      apiGet(
        `${BASE}/categories${queryString({ ...filters, ...pageParams(page) })}`,
        categoryPageResponse,
        { signal },
      ),
  });
}

export function useCategory(id: number | undefined) {
  return useQuery({
    queryKey: menuKeys.category(id ?? 0),
    enabled: id !== undefined,
    queryFn: async ({ signal }) =>
      (await apiGet(`${BASE}/categories/${id}`, categoryResponse, { signal })).data,
  });
}

/** Una página del listado de platos. */
export function useDishes(filters: DishFilters, page: PageValue) {
  return useQuery({
    queryKey: menuKeys.dishes(filters, page),
    placeholderData: keepPreviousData,
    queryFn: ({ signal }) =>
      apiGet(`${BASE}/dishes${queryString({ ...filters, ...pageParams(page) })}`, dishesResponse, {
        signal,
      }),
  });
}

export function useDish(id: number | undefined) {
  return useQuery({
    queryKey: menuKeys.dish(id ?? 0),
    enabled: id !== undefined,
    queryFn: async ({ signal }) =>
      (await apiGet(`${BASE}/dishes/${id}`, dishResponse, { signal })).data,
  });
}

/** Toda escritura invalida la carta entera (resumen, listados y fichas). */
function useInvalidatingMutation<TVariables, TResult>(
  mutationFn: (variables: TVariables) => Promise<TResult>,
) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: menuKeys.all }),
  });
}

/** Crea (sin `id`) o actualiza (con `id`) una categoría. */
export function useSaveCategory() {
  return useInvalidatingMutation(
    async ({ id, data }: { id?: number; data: CategoryInput | CategoryUpdate }) =>
      id === undefined
        ? (await apiSend('POST', `${BASE}/categories`, data, categoryResponse)).data
        : (await apiSend('PATCH', `${BASE}/categories/${id}`, data, categoryResponse)).data,
  );
}

/** Crea (sin `id`) o actualiza (con `id`) un plato. */
export function useSaveDish() {
  return useInvalidatingMutation(
    async ({ id, data }: { id?: number; data: DishInput | DishUpdate }) =>
      id === undefined
        ? (await apiSend('POST', `${BASE}/dishes`, data, dishResponse)).data
        : (await apiSend('PATCH', `${BASE}/dishes/${id}`, data, dishResponse)).data,
  );
}

/** Reordena categorías o platos: `ids` en el orden nuevo. */
export function useReorder(kind: 'categories' | 'dishes') {
  return useInvalidatingMutation(async (ids: number[]) => {
    await apiSend('PUT', `${BASE}/${kind}/order`, { ids });
  });
}

/** Cambia solo el estado de un plato (también lo puede hacer el personal). */
export function useSetDishStatus() {
  return useInvalidatingMutation(
    async ({ id, status }: { id: number; status: MenuStatus }) =>
      (await apiSend('PATCH', `${BASE}/dishes/${id}`, { status }, dishResponse)).data,
  );
}

export function useUploadDishImage() {
  return useInvalidatingMutation(
    async ({
      id,
      file,
      altDe,
      altEs,
      altEn,
    }: {
      id: number;
      file: File;
      altDe: string;
      altEs: string;
      /** Optional: empty means the German text is used. */
      altEn: string;
    }) => {
      const form = new FormData();
      form.set('image', file);
      form.set('altDe', altDe);
      form.set('altEs', altEs);
      form.set('altEn', altEn);
      return (await apiSend('PUT', `${BASE}/dishes/${id}/image`, form, dishResponse)).data;
    },
  );
}

export function useRemoveDishImage() {
  return useInvalidatingMutation(async (id: number) => {
    await apiSend('DELETE', `${BASE}/dishes/${id}/image`);
  });
}
