import { publicShopSchema } from '@pachamama/shared';
import { useQuery } from '@tanstack/react-query';
import { z } from 'zod';
import { apiGet } from '@/lib/api';

export const publicShopKey = ['public', 'shop'] as const;

const publicShopResponse = z.object({ data: publicShopSchema });

/** Public catalogue (every language in one answer, shared by the shop page and the home). */
export function usePublicShop() {
  return useQuery({
    queryKey: publicShopKey,
    // A tab left open must not order with old prices or sold-out products.
    refetchOnWindowFocus: true,
    queryFn: async ({ signal }) =>
      (await apiGet('/api/v1/shop', publicShopResponse, { signal })).data,
  });
}
