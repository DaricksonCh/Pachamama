import { z } from 'zod';

/** Rows per page in the admin lists. */
export const PAGE_SIZE = 10;

/** `?page=&limit=` of the admin lists. Without `limit` the whole list is returned. */
export const pageQuerySchema = z.object({
  page: z.coerce.number().int().min(1).max(100_000).default(1),
  limit: z.coerce.number().int().min(1).max(100).optional(),
});
export type PageQuery = z.infer<typeof pageQuerySchema>;
