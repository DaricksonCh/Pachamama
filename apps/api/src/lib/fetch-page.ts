import type { PageQuery } from '@pachamama/shared';
import type { SelectQueryBuilder } from 'kysely';

export interface Page<T> {
  data: T[];
  /** Filas que cumplen los filtros, contando todas las páginas. */
  total: number;
}

/** Ejecuta un listado ya filtrado y ordenado: una página con su total o, sin `limit`, entero. */
export async function fetchPage<DB, TB extends keyof DB, O>(
  query: SelectQueryBuilder<DB, TB, O>,
  { page, limit }: PageQuery = { page: 1 },
): Promise<Page<O>> {
  if (limit === undefined) {
    const data = await query.execute();
    return { data, total: data.length };
  }
  const [data, count] = await Promise.all([
    query
      .limit(limit)
      .offset((page - 1) * limit)
      .execute(),
    query
      .clearSelect()
      .clearOrderBy()
      .select((eb) => eb.fn.countAll<string | number>().as('n'))
      .executeTakeFirstOrThrow(),
  ]);
  return { data, total: Number((count as { n: string | number }).n) };
}

/** La misma página con cada fila convertida. */
export const mapPage = <T, R>({ data, total }: Page<T>, map: (row: T) => R): Page<R> => ({
  data: data.map(map),
  total,
});
