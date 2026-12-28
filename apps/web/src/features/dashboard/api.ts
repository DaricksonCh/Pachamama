import { dashboardSchema } from '@pachamama/shared';
import { useQuery } from '@tanstack/react-query';
import { z } from 'zod';
import { reservationKeys } from '@/features/reservations/admin/api';
import { apiGet } from '@/lib/api';

const response = z.object({ data: dashboardSchema });

/** Datos del inicio. Cuelga de las reservas: al decidir una se recarga también el inicio. */
export function useDashboard() {
  return useQuery({
    queryKey: [...reservationKeys.all, 'dashboard'],
    queryFn: async ({ signal }) =>
      (await apiGet('/api/v1/admin/dashboard', response, { signal })).data,
    refetchInterval: 60_000,
    // Al volver al inicio puede haber cambiado la carta, la tienda o un evento.
    refetchOnMount: 'always',
  });
}
