import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import i18n from '@/i18n';
import { DataTable } from './data-table';

const columns = [{ key: 'n', header: 'Número', cell: (n: number) => `Fila ${n}` }];
const base = { caption: 'Lista', columns, rowKey: (n: number) => n, emptyText: 'Nada' };
const rows = Array.from({ length: 60 }, (_, i) => i + 1);

beforeEach(async () => {
  await i18n.changeLanguage('es');
});
afterEach(async () => {
  await i18n.changeLanguage('de');
});

describe('DataTable', () => {
  it('shows loading, error with retry and empty', async () => {
    const onRetry = vi.fn();
    const { rerender } = render(<DataTable {...base} rows={undefined} />);
    expect(screen.getByRole('status', { busy: true })).toBeInTheDocument();
    rerender(<DataTable {...base} rows={undefined} isError onRetry={onRetry} />);
    await userEvent.click(screen.getByRole('button', { name: 'Reintentar' }));
    expect(onRetry).toHaveBeenCalledOnce();
    rerender(<DataTable {...base} rows={[]} />);
    expect(screen.getByRole('cell', { name: 'Nada' })).toBeInTheDocument();
    expect(screen.getByRole('columnheader', { name: 'Número' })).toBeInTheDocument();
  });

  it('shows 50 rows, then more, and starts again when the filters change', async () => {
    const { rerender } = render(<DataTable {...base} rows={rows} resetKey="a" />);
    expect(screen.queryByText('Fila 51')).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Mostrar más' }));
    expect(screen.getByText('Fila 60')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Mostrar más' })).not.toBeInTheDocument();
    rerender(<DataTable {...base} rows={rows} resetKey="b" />);
    expect(screen.queryByText('Fila 51')).not.toBeInTheDocument();
  });
});
