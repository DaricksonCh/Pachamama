import { PAGE_SIZE } from '@pachamama/shared';
import { type ReactNode, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { LoadError, LoadingBlock } from '@/features/menu/load-states';
import { cn } from '@/lib/utils';
import { type Pager, usePager } from './pager';

export interface Column<T> {
  key: string;
  header: string;
  cell: (row: T, index: number) => ReactNode;
  /** Números a la derecha. */
  align?: 'end';
  className?: string;
  /** Idioma del contenido, si no es el del panel. */
  lang?: (row: T) => string | undefined;
}

interface DataTableProps<T> {
  /** Título de la tabla para lectores de pantalla. */
  caption: string;
  columns: Column<T>[];
  /** Con `total`, las filas de la página; sin él, todas. `undefined` mientras cargan. */
  rows: readonly T[] | undefined;
  rowKey: (row: T) => string | number;
  emptyText: string;
  isError?: boolean;
  onRetry?: () => void;
  /** Texto del total; sin él no se muestra. */
  countLabel?: (count: number) => string;
  /** Página actual; sin ella la tabla lleva la suya. */
  pager?: Pager;
  /** Filas en todas las páginas, cuando la API envía solo una. */
  total?: number;
  /** Se siguen viendo las filas anteriores mientras llega otra página. */
  isRefreshing?: boolean;
}

function Pagination({ caption, count, pager }: { caption: string; count: number; pager: Pager }) {
  const { t } = useTranslation();
  const { value: page, set } = pager;
  const pages = Math.ceil(count / PAGE_SIZE);
  // Con `aria-disabled` el botón conserva el foco del teclado en la primera y la última página.
  const step = (target: number, label: string) => {
    const enabled = target >= 1 && target <= pages;
    return (
      <Button
        type="button"
        variant="outline"
        size="sm"
        aria-disabled={!enabled || undefined}
        className="aria-disabled:opacity-50"
        onClick={() => {
          if (enabled) set(target);
        }}
      >
        {label}
      </Button>
    );
  };

  return (
    <nav
      aria-label={t('admin.table.pagesOf', { name: caption })}
      className="flex flex-wrap items-center gap-2"
    >
      {page === 'all' ? null : (
        <>
          {step(page - 1, t('admin.table.previous'))}
          <span aria-live="polite" className="px-1 text-sm tabular-nums">
            {t('admin.table.page', { page, pages })}
          </span>
          {step(page + 1, t('admin.table.next'))}
        </>
      )}
      <Button
        key="all"
        type="button"
        variant="ghost"
        size="sm"
        onClick={() => set(page === 'all' ? 1 : 'all')}
      >
        {page === 'all' ? t('admin.table.showPages') : t('admin.table.showAll', { count })}
      </Button>
    </nav>
  );
}

/** Tabla única de los listados del panel: carga, error, vacío, total y páginas de 10 filas. */
export function DataTable<T>({
  caption,
  columns,
  rows,
  rowKey,
  emptyText,
  isError = false,
  onRetry,
  countLabel,
  pager: ownPager,
  total,
  isRefreshing = false,
}: DataTableProps<T>) {
  const localPager = usePager();
  const pager = ownPager ?? localPager;
  const { value: page, set: setPage } = pager;
  const count = total ?? rows?.length ?? 0;
  const lastPage = Math.max(1, Math.ceil(count / PAGE_SIZE));
  const offset = total === undefined && page !== 'all' ? (page - 1) * PAGE_SIZE : 0;
  const visible =
    total === undefined && page !== 'all' ? rows?.slice(offset, offset + PAGE_SIZE) : rows;

  // Al borrar la última fila de la última página se pasa a la que ahora es la última.
  const isPastEnd = rows !== undefined && !isRefreshing && page !== 'all' && page > lastPage;
  useEffect(() => {
    if (isPastEnd) setPage(lastPage);
  });

  let content;
  if (isError) {
    content = <LoadError onRetry={() => onRetry?.()} />;
  } else if (!visible || isPastEnd) {
    content = <LoadingBlock rows={['h-12', 'h-12', 'h-12']} />;
  } else {
    content = (
      <>
        <div
          aria-busy={isRefreshing || undefined}
          className={cn('overflow-hidden rounded-lg border', isRefreshing && 'opacity-60')}
        >
          <Table>
            <caption className="sr-only">{caption}</caption>
            <TableHeader className="bg-muted/50">
              <TableRow>
                {columns.map((column) => (
                  <TableHead
                    key={column.key}
                    className={cn('px-3', column.align === 'end' && 'text-end')}
                  >
                    {column.header}
                  </TableHead>
                ))}
              </TableRow>
            </TableHeader>
            <TableBody>
              {visible.length === 0 ? (
                <TableRow>
                  <TableCell
                    colSpan={columns.length}
                    className="py-10 text-center whitespace-normal text-muted-foreground"
                  >
                    {emptyText}
                  </TableCell>
                </TableRow>
              ) : null}
              {visible.map((row, index) => (
                <TableRow key={rowKey(row)}>
                  {columns.map((column) => (
                    <TableCell
                      key={column.key}
                      lang={column.lang?.(row)}
                      className={cn(
                        'px-3',
                        column.align === 'end' && 'text-end tabular-nums',
                        column.className,
                      )}
                    >
                      {column.cell(row, offset + index)}
                    </TableCell>
                  ))}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
        {count > PAGE_SIZE ? <Pagination caption={caption} count={count} pager={pager} /> : null}
      </>
    );
  }

  return (
    <div className="space-y-3">
      {countLabel ? (
        <p role="status" className="text-sm text-muted-foreground">
          {rows && !isError ? countLabel(count) : null}
        </p>
      ) : null}
      {content}
    </div>
  );
}
