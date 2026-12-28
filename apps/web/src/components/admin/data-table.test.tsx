import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import i18n from '@/i18n';
import { DataTable } from './data-table';

const columns = [{ key: 'n', header: 'Número', cell: (n: number) => `Fila ${n}` }];
const base = { caption: 'Lista', columns, rowKey: (n: number) => n, emptyText: 'Nada' };
const rows = Array.from({ length: 25 }, (_, i) => i + 1);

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

  it('goes page by page without losing the focus, and can show every row', async () => {
    render(<DataTable {...base} rows={rows} />);
    expect(screen.getAllByRole('row')).toHaveLength(11);
    const previous = screen.getByRole('button', { name: 'Anterior' });
    const next = screen.getByRole('button', { name: 'Siguiente' });
    expect(previous).toHaveAttribute('aria-disabled', 'true');

    await userEvent.click(next);
    expect(screen.getByText('Fila 11')).toBeInTheDocument();
    expect(screen.queryByText('Fila 10')).not.toBeInTheDocument();
    await userEvent.click(next);
    expect(screen.getByText('Página 3 de 3')).toBeInTheDocument();
    expect(next).toHaveAttribute('aria-disabled', 'true');
    expect(next).toHaveFocus();
    await userEvent.click(next);
    expect(screen.getByText('Página 3 de 3')).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Mostrar todos (25)' }));
    expect(screen.getAllByRole('row')).toHaveLength(26);
    expect(screen.queryByRole('button', { name: 'Siguiente' })).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Mostrar por páginas' }));
    expect(screen.getAllByRole('row')).toHaveLength(11);
  });

  it('has no page controls when everything fits', () => {
    render(<DataTable {...base} rows={rows.slice(0, 10)} />);
    expect(screen.queryByRole('navigation')).not.toBeInTheDocument();
  });

  it('goes to the last page when the current one no longer exists', () => {
    const pager = { value: 3, set: vi.fn() };
    const { rerender } = render(
      <DataTable {...base} rows={[]} total={20} pager={pager} isRefreshing />,
    );
    expect(pager.set).not.toHaveBeenCalled();
    rerender(<DataTable {...base} rows={[]} total={20} pager={pager} />);
    expect(pager.set).toHaveBeenCalledWith(2);
  });
});
