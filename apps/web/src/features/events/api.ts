import {
  type AdminEventListQuery,
  adminEventSchema,
  type EventInput,
  type EventUpdate,
  publicEventsSchema,
} from '@pachamama/shared';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { z } from 'zod';
import { type PageValue, pageParams } from '@/components/admin/pager';
import { apiGet, apiSend, pageOf } from '@/lib/api';
import { queryString } from '@/lib/query-string';

const ADMIN = '/api/v1/admin/events';

export const publicEventsKey = ['public', 'events'] as const;
export const adminEventsKey = ['admin', 'events'] as const;

const publicResponse = z.object({ data: publicEventsSchema });
const listResponse = pageOf(adminEventSchema);
const eventResponse = z.object({ data: adminEventSchema });

/** Visible events that have not ended, the closest first (shared by the modal and the home). */
export function usePublicEvents(enabled = true) {
  return useQuery({
    queryKey: publicEventsKey,
    enabled,
    queryFn: async ({ signal }) =>
      (await apiGet('/api/v1/events', publicResponse, { signal })).data,
  });
}

/** Una página del listado de eventos. */
export function useAdminEvents(filters: AdminEventListQuery, page: PageValue) {
  return useQuery({
    queryKey: [...adminEventsKey, 'list', filters, page],
    placeholderData: keepPreviousData,
    queryFn: ({ signal }) =>
      apiGet(`${ADMIN}${queryString({ ...filters, ...pageParams(page) })}`, listResponse, {
        signal,
      }),
  });
}

export function useAdminEvent(id: number | undefined) {
  return useQuery({
    queryKey: [...adminEventsKey, id ?? 0],
    enabled: id !== undefined,
    queryFn: async ({ signal }) => (await apiGet(`${ADMIN}/${id}`, eventResponse, { signal })).data,
  });
}

/** Tras escribir se recargan el panel y la web pública (misma caché si se navega entre ambos). */
function useEventMutation<TArgs, TResult>(mutationFn: (args: TArgs) => Promise<TResult>) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn,
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: adminEventsKey }),
        queryClient.invalidateQueries({ queryKey: publicEventsKey }),
      ]);
    },
  });
}

/** Alta: datos e imagen van en la misma petición (un evento nunca existe sin imagen). */
export function useCreateEvent() {
  return useEventMutation(async ({ data, image }: { data: EventInput; image: File }) => {
    const form = new FormData();
    for (const [key, value] of Object.entries(data)) {
      if (value) form.set(key, value);
    }
    form.set('image', image);
    return (await apiSend('POST', ADMIN, form, eventResponse)).data;
  });
}

export function useUpdateEvent() {
  return useEventMutation(
    async ({ id, data }: { id: number; data: EventUpdate }) =>
      (await apiSend('PATCH', `${ADMIN}/${id}`, data, eventResponse)).data,
  );
}

export function useReplaceEventImage() {
  return useEventMutation(async ({ id, image }: { id: number; image: File }) => {
    const form = new FormData();
    form.set('image', image);
    return (await apiSend('PUT', `${ADMIN}/${id}/image`, form, eventResponse)).data;
  });
}

export function useDeleteEvent() {
  return useEventMutation(async (id: number) => {
    await apiSend('DELETE', `${ADMIN}/${id}`);
  });
}
