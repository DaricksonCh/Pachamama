import { PAGE_SIZE } from '@pachamama/shared';
import { useState } from 'react';
import { useSearchParams } from 'react-router';

/** Página de un listado (desde 1) o la lista entera. */
export type PageValue = number | 'all';

export interface Pager {
  value: PageValue;
  set: (value: PageValue) => void;
}

/** Parámetros `page` y `limit` de la API; sin ellos devuelve la lista entera. */
export const pageParams = (value: PageValue): { page?: number; limit?: number } =>
  value === 'all' ? {} : { page: value, limit: PAGE_SIZE };

/** Página en memoria. Al cambiar `resetKey` (los filtros) se vuelve a la primera. */
export function usePager(resetKey = ''): Pager {
  const [state, setState] = useState<{ key: string; value: PageValue }>({
    key: resetKey,
    value: 1,
  });
  return {
    value: state.key === resetKey ? state.value : 1,
    set: (value) => setState({ key: resetKey, value }),
  };
}

/** Página en la URL (`?page=`): se conserva al volver de una ficha. Los filtros la quitan. */
export function useUrlPager(): Pager {
  const [params, setParams] = useSearchParams();
  const raw = params.get('page');
  const number = Number(raw);
  return {
    value: raw === 'all' ? 'all' : Number.isInteger(number) && number > 0 ? number : 1,
    set: (value) =>
      setParams(
        (previous) => {
          const next = new URLSearchParams(previous);
          if (value === 1) next.delete('page');
          else next.set('page', String(value));
          return next;
        },
        { replace: true },
      ),
  };
}
