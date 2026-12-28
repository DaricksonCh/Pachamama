import { type ReactNode, useState } from 'react';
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

const PAGE_SIZE = 50;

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
  /** Filas ya filtradas; `undefined` mientras cargan. */
  rows: readonly T[] | undefined;
  rowKey: (row: T) => string | number;
  emptyText: string;
  isError?: boolean;
  onRetry?: () => void;
  /** Texto del total; sin él no se muestra. */
  countLabel?: (count: number) => string;
  /** Al cambiar (p. ej. con los filtros) se vuelve al principio de la lista. */
  resetKey?: string;
}

/** Tabla única de los listados del panel: carga, error, vacío, total y «Mostrar más». */
export function DataTable<T>({
  caption,
  columns,
  rows,
  rowKey,
  emptyText,
  isError = false,
  onRetry,
  countLabel,
  resetKey = '',
}: DataTableProps<T>) {
  const { t } = useTranslation();
  const [page, setPage] = useState({ key: resetKey, limit: PAGE_SIZE });
  const limit = page.key === resetKey ? page.limit : PAGE_SIZE;

  let content;
  if (isError) {
    content = <LoadError onRetry={() => onRetry?.()} />;
  } else if (!rows) {
    content = <LoadingBlock rows={['h-12', 'h-12', 'h-12']} />;
  } else {
    content = (
      <>
        <div className="overflow-hidden rounded-lg border">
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
              {rows.length === 0 ? (
                <TableRow>
                  <TableCell
                    colSpan={columns.length}
                    className="py-10 text-center whitespace-normal text-muted-foreground"
                  >
                    {emptyText}
                  </TableCell>
                </TableRow>
              ) : null}
              {rows.slice(0, limit).map((row, index) => (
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
                      {column.cell(row, index)}
                    </TableCell>
                  ))}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
        {rows.length > limit ? (
          <Button
            type="button"
            variant="outline"
            onClick={() => setPage({ key: resetKey, limit: limit + PAGE_SIZE })}
          >
            {t('admin.table.showMore')}
          </Button>
        ) : null}
      </>
    );
  }

  return (
    <div className="space-y-3">
      {countLabel ? (
        <p role="status" className="text-sm text-muted-foreground">
          {rows && !isError ? countLabel(rows.length) : null}
        </p>
      ) : null}
      {content}
    </div>
  );
}
