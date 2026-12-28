import type { AdminProduct } from '@pachamama/shared';
import { QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import i18n from '@/i18n';
import { createQueryClient } from '@/lib/query-client';
import { matchesText } from '@/lib/search-text';
import { routes } from '@/router';
import { pageResponse } from '@/test/page-response';
import { alfajores, makeProduct } from '@/test/shop-fixture';

const admin = (product: ReturnType<typeof makeProduct>, categoryId = 1): AdminProduct => ({
  ...product,
  categoryId,
  status: 'visible',
  isProvisional: true,
});
const category = (id: number, nameEs: string, productCount: number) => ({
  id,
  nameDe: `${nameEs}-de`,
  nameEs,
  nameEn: null,
  status: 'visible',
  productCount,
});

function setup(
  path: string,
  role: 'admin' | 'staff' = 'admin',
  failImage = false,
  products = [admin(makeProduct()), admin(alfajores)],
) {
  const writes: { method: string; path: string; body: unknown }[] = [];
  const categories = [category(1, 'Bebidas', 2), category(2, 'Dulces', 0)];
  vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
    const url = new URL(String(input), 'http://localhost');
    const { pathname } = url;
    if (pathname === '/api/v1/me') {
      return Response.json({ data: { id: 'u', name: 'U', email: 'u@x.test', role } });
    }
    if (init?.method) {
      const body: unknown =
        init.body instanceof FormData ? 'form' : init.body && JSON.parse(String(init.body));
      writes.push({ method: init.method, path: pathname.replace('/api/v1/admin/shop', ''), body });
      if (failImage && body === 'form') return new Response(null, { status: 500 });
      if (init.method === 'DELETE' || pathname.endsWith('/order')) {
        return new Response(null, { status: 204 });
      }
      return Response.json({ data: products[0] });
    }
    if (pathname.endsWith('/shop/products')) {
      const q = url.searchParams.get('q') ?? '';
      return pageResponse(
        url,
        products.filter(
          (p) =>
            String(p.categoryId) === url.searchParams.get('categoryId') && matchesText(q, p.nameEs),
        ),
      );
    }
    if (pathname.endsWith('/shop/categories')) return Response.json({ data: categories });
    if (pathname.endsWith('/shop/products/1')) return Response.json({ data: products[0] });
    return new Response(null, { status: 404 });
  });
  const router = createMemoryRouter(routes, { initialEntries: [path] });
  render(
    <QueryClientProvider client={createQueryClient()}>
      <RouterProvider router={router} />
    </QueryClientProvider>,
  );
  return { writes, router };
}

const type = (label: RegExp, value: string) =>
  fireEvent.change(screen.getByLabelText(label), { target: { value } });

beforeEach(async () => {
  await i18n.changeLanguage('es');
  // jsdom no implementa las URL de vista previa.
  URL.createObjectURL = () => 'blob:preview';
  URL.revokeObjectURL = () => {};
});
afterEach(async () => {
  await i18n.changeLanguage('de');
});

describe('shop list', () => {
  it('takes the state filter from the URL, sends it to the API and keeps it there', async () => {
    const { router } = setup('/admin/shop?state=provisional');
    const select = await screen.findByLabelText('Estado');
    expect(select).toHaveValue('provisional');
    const requested = (state: string) =>
      vi.mocked(fetch).mock.calls.some(([url]) => String(url).includes(`state=${state}`));
    await waitFor(() => expect(requested('provisional')).toBe(true));
    await userEvent.selectOptions(select, 'withoutImage');
    expect(router.state.location.search).toBe('?state=withoutImage');
    await waitFor(() => expect(requested('withoutImage')).toBe(true));
    await userEvent.selectOptions(select, '');
    expect(router.state.location.search).toBe('');
  });

  it('ignores an unknown state in the URL', async () => {
    setup('/admin/shop?state=nope');
    expect(await screen.findByLabelText('Estado')).toHaveValue('');
  });

  it('reorders inside a category and only offers to delete an empty one', async () => {
    const { writes } = setup('/admin/shop');
    await userEvent.click(await screen.findByRole('button', { name: 'Bajar Nuestro vino' }));
    await waitFor(() =>
      expect(writes).toEqual([{ method: 'PUT', path: '/products/order', body: { ids: [2, 1] } }]),
    );
    expect(screen.queryByRole('button', { name: 'Borrar Bebidas' })).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Borrar Dulces' }));
    await userEvent.click(
      within(await screen.findByRole('alertdialog')).getByRole('button', { name: 'Borrar' }),
    );
    await waitFor(() =>
      expect(writes[1]).toEqual({ method: 'DELETE', path: '/categories/2', body: undefined }),
    );
    await waitFor(() => expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument());
    // The mocked list still has the category, so its button is back: the focus returns to it.
    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'Borrar Dulces' })).toHaveFocus(),
    );
  });

  it('filters products and hides reordering and the categories without matches', async () => {
    setup('/admin/shop');
    await screen.findByRole('heading', { name: 'Dulces' });
    await userEvent.type(screen.getByLabelText('Buscar'), 'VINO');
    await waitFor(() =>
      expect(screen.queryByRole('heading', { name: 'Dulces' })).not.toBeInTheDocument(),
    );
    expect(screen.getByRole('link', { name: 'Editar Nuestro vino' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Subir|Bajar/ })).not.toBeInTheDocument();
    await userEvent.type(screen.getByLabelText('Buscar'), 'x');
    expect(await screen.findByText('Nada coincide con los filtros.')).toBeInTheDocument();
  });

  it('loads each category page by page and only reorders it in full', async () => {
    const products = Array.from({ length: 11 }, (_, i) =>
      admin({ ...makeProduct(), id: i + 1, nameEs: `Vino ${i + 1}` }),
    );
    setup('/admin/shop', 'admin', false, products);
    expect(await screen.findByText('Vino 10')).toBeInTheDocument();
    expect(screen.queryByText('Vino 11')).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Bajar Vino 1' })).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Mostrar todos (11)' }));
    expect(await screen.findByRole('button', { name: 'Subir Vino 11' })).toBeEnabled();
  });

  it('staff can mark sold out and hide, nothing else', async () => {
    const { writes } = setup('/admin/shop', 'staff');
    await userEvent.click(
      await screen.findByRole('button', { name: 'Marcar Nuestro vino como agotado' }),
    );
    await waitFor(() =>
      expect(writes).toEqual([
        { method: 'PATCH', path: '/products/1', body: { isAvailable: false } },
      ]),
    );
    expect(screen.getByRole('button', { name: 'Ocultar Nuestro vino' })).toBeVisible();
    expect(screen.getByRole('link', { name: 'Ver Nuestro vino' })).toBeVisible();
    expect(screen.queryByRole('button', { name: /Borrar|Subir|Bajar/ })).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /Nueva categoría|Añadir/ })).not.toBeInTheDocument();
  });
});

describe('product form', () => {
  it('sends the product with its contents and then the photo', async () => {
    const { writes, router } = setup('/admin/shop/products/new?category=1');
    expect(await screen.findByLabelText(/^Categoría/)).toHaveValue('1');
    type(/Nombre \(alemán\)/, 'Sirup');
    type(/Nombre \(español\)/, 'Sirope');
    type(/^Precio/, '5,90');
    type(/^Contenido/, '0,75');
    await userEvent.selectOptions(screen.getByLabelText('Unidad'), 'l');
    await userEvent.upload(
      screen.getByLabelText('Elegir foto'),
      new File(['x'], 'x.png', { type: 'image/png' }),
    );
    await userEvent.click(screen.getByRole('button', { name: 'Guardar' }));
    await waitFor(() => expect(router.state.location.pathname).toBe('/admin/shop'));
    expect(writes).toHaveLength(2);
    expect(writes[0]).toMatchObject({
      method: 'POST',
      body: {
        categoryId: 1,
        nameEn: null,
        price: 5.9,
        content: { amount: 0.75, unit: 'l' },
        isAvailable: true,
      },
    });
    expect(writes[1]).toEqual({ method: 'PUT', path: '/products/1/image', body: 'form' });
  });

  it('lists the errors, also an ambiguous "1.000"', async () => {
    const { writes } = setup('/admin/shop/products/new');
    await screen.findByLabelText(/^Categoría/);
    type(/^Contenido/, '1.000');
    await userEvent.click(screen.getByRole('button', { name: 'Guardar' }));
    const summary = await screen.findByRole('alert');
    expect(summary).toHaveFocus();
    expect(
      within(summary)
        .getAllByRole('link')
        .map((a) => a.textContent),
    ).toEqual(['Categoría', 'Nombre (alemán)', 'Nombre (español)', 'Precio (€)', 'Contenido']);
    expect(writes).toEqual([]);
  });

  it('editing sends only what changed, so it cannot undo a "sold out" set meanwhile', async () => {
    const { writes } = setup('/admin/shop/products/1');
    await screen.findByLabelText(/^Precio/);
    type(/^Precio/, '13');
    await userEvent.click(screen.getByRole('button', { name: 'Guardar' }));
    await waitFor(() =>
      expect(writes).toEqual([{ method: 'PATCH', path: '/products/1', body: { price: 13 } }]),
    );
  });

  it('says that only the photo failed when the data was saved', async () => {
    const { router } = setup('/admin/shop/products/1', 'admin', true);
    await userEvent.upload(
      await screen.findByLabelText('Elegir foto'),
      new File(['x'], 'x.png', { type: 'image/png' }),
    );
    await userEvent.click(screen.getByRole('button', { name: 'Guardar' }));
    expect(await screen.findByText(/pero la foto no se pudo cambiar/)).toBeVisible();
    expect(router.state.location.pathname).toBe('/admin/shop');
  });

  it('is read-only for staff', async () => {
    setup('/admin/shop/products/1', 'staff');
    expect(await screen.findByLabelText(/^Precio/)).toBeDisabled();
    expect(screen.queryByRole('button', { name: 'Guardar' })).not.toBeInTheDocument();
  });
});
