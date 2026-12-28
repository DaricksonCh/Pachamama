import { QueryClientProvider } from '@tanstack/react-query';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import i18n from '@/i18n';
import { createQueryClient } from '@/lib/query-client';
import { routes } from '@/router';

const { signOut } = vi.hoisted(() => ({ signOut: vi.fn() }));
vi.mock('@/lib/auth-client', () => ({
  authClient: { signOut, signIn: { email: vi.fn() } },
}));

const USER = { id: 'u1', name: 'Ana Admin', email: 'ana@pachamama.test', role: 'admin' };
type Handler = () => Response | Promise<Response>;

/** Responde por ruta; lo no registrado devuelve 404. */
function mockApi(handlers: Record<string, Handler>) {
  return vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
    const url = new URL(String(input), 'http://localhost');
    const handler = handlers[url.pathname];
    return handler ? handler() : new Response(null, { status: 404 });
  });
}

function renderAt(path: string, queryClient = createQueryClient()) {
  const router = createMemoryRouter(routes, { initialEntries: [path] });
  render(
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>,
  );
  return router;
}

beforeEach(async () => {
  await i18n.changeLanguage('es');
});
afterEach(async () => {
  await i18n.changeLanguage('de');
});

describe('AdminLayout', () => {
  it('shows the side navigation with the menu section and a PDF link in the current language', async () => {
    mockApi({
      '/api/v1/me': () => Response.json({ data: USER }),
    });
    renderAt('/admin');

    const nav = await screen.findByRole('navigation', { name: 'Navegación principal' });
    expect(within(nav).getByRole('link', { name: 'Inicio' })).toHaveAttribute('href', '/admin');
    expect(within(nav).getByRole('link', { name: 'Categorías' })).toHaveAttribute(
      'href',
      '/admin/menu/categories',
    );
    expect(within(nav).getByRole('link', { name: 'Platos' })).toHaveAttribute(
      'href',
      '/admin/menu/dishes',
    );
    const pdf = within(nav).getByRole('link', { name: /PDF/ });
    expect(pdf).toHaveAttribute('href', '/api/v1/menu/pdf?lang=es');
    expect(pdf).toHaveAttribute('target', '_blank');
    expect(pdf).toHaveAttribute('rel', expect.stringContaining('noopener'));
    expect(screen.getByText('Ana Admin (Administrador)')).toBeInTheDocument();
  });

  it('redirects to the login with a next parameter when there is no session', async () => {
    mockApi({ '/api/v1/me': () => new Response(null, { status: 401 }) });
    const router = renderAt('/admin/menu/dishes');

    await vi.waitFor(() => expect(router.state.location.pathname).toBe('/admin/login'));
    expect(router.state.location.search).toBe('?next=%2Fadmin%2Fmenu%2Fdishes');
  });

  it('redirects to the login when a data request answers 401 (expired session)', async () => {
    mockApi({
      '/api/v1/me': () => Response.json({ data: USER }),
      '/api/v1/admin/dashboard': () => new Response(null, { status: 401 }),
    });
    const router = renderAt('/admin');

    await vi.waitFor(() => expect(router.state.location.pathname).toBe('/admin/login'));
  });

  it('rechecks the session on navigation and goes to the login when it is gone', async () => {
    let signedIn = true;
    mockApi({
      '/api/v1/me': () =>
        signedIn ? Response.json({ data: USER }) : new Response(null, { status: 401 }),
    });
    const router = renderAt('/admin');
    const nav = await screen.findByRole('navigation', { name: 'Navegación principal' });

    signedIn = false;
    await userEvent.click(within(nav).getByRole('link', { name: 'Platos' }));

    await vi.waitFor(() => expect(router.state.location.pathname).toBe('/admin/login'));
    expect(router.state.location.search).toBe('?next=%2Fadmin%2Fmenu%2Fdishes');
  });

  it('shows a loading skeleton while the session is checked', () => {
    vi.spyOn(globalThis, 'fetch').mockReturnValue(new Promise<Response>(() => {}));
    renderAt('/admin');

    expect(screen.getByRole('status')).toHaveAttribute('aria-busy', 'true');
  });

  it('shows an error with retry when the session check fails', async () => {
    mockApi({ '/api/v1/me': () => new Response(null, { status: 500 }) });
    renderAt('/admin');

    expect(await screen.findByRole('alert')).toHaveTextContent('No se pudo cargar el panel');
    expect(screen.getByRole('button', { name: 'Reintentar' })).toBeInTheDocument();
  });

  it('tells the user when sign-out fails and keeps them in the panel', async () => {
    signOut.mockResolvedValue({ data: null, error: { status: 500, message: 'fail' } });
    mockApi({
      '/api/v1/me': () => Response.json({ data: USER }),
    });
    const router = renderAt('/admin');

    await userEvent.click(await screen.findByRole('button', { name: 'Cerrar sesión' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('No se pudo cerrar la sesión');
    expect(signOut).toHaveBeenCalledTimes(1);
    expect(router.state.location.pathname).toBe('/admin');
  });
});

describe('AdminLayout landmarks and login redirect', () => {
  it.each(['sign-out', 'expired session', 'session gone on navigation'])(
    'removes the panel data from memory: %s',
    async (how) => {
      signOut.mockResolvedValue({ data: {}, error: null });
      let signedIn = true;
      const guarded = (body: unknown) => () =>
        signedIn ? Response.json(body) : new Response(null, { status: 401 });
      mockApi({
        '/api/v1/me': guarded({ data: USER }),
        '/api/v1/admin/reservations/pending-count': guarded({ data: { count: 3 } }),
      });
      const queryClient = createQueryClient();
      const customer = { data: { name: 'Carlos', email: 'carlos@example.test' } };
      queryClient.setQueryData(['admin', 'reservations', 'detail', 7], customer);
      queryClient.setQueryData(['public', 'events'], []);
      queryClient.getMutationCache().build(queryClient, { mutationKey: ['decide'] });
      const router = renderAt('/admin', queryClient);
      const nav = await screen.findByRole('navigation', { name: 'Navegación principal' });
      const panelData = () => queryClient.getQueryCache().findAll({ queryKey: ['admin'] });
      await vi.waitFor(() => expect(panelData().length).toBeGreaterThan(1));

      signedIn = false;
      if (how === 'sign-out') {
        await userEvent.click(screen.getByRole('button', { name: 'Cerrar sesión' }));
      } else if (how === 'expired session') {
        void queryClient.refetchQueries({ queryKey: ['admin', 'reservations', 'pending-count'] });
      } else {
        await userEvent.click(within(nav).getByRole('link', { name: 'Platos' }));
      }

      await vi.waitFor(() => expect(router.state.location.pathname).toBe('/admin/login'));
      await screen.findByRole('heading', { name: i18n.t('admin.login.title') });
      await vi.waitFor(() => expect(panelData()).toEqual([]));
      expect(queryClient.getMutationCache().getAll()).toEqual([]);
      // Lo público no es privado: se conserva.
      expect(queryClient.getQueryData(['public', 'events'])).toEqual([]);
    },
  );

  it('has exactly one main landmark and a skip link to it as first focusable element', async () => {
    mockApi({
      '/api/v1/me': () => Response.json({ data: USER }),
    });
    renderAt('/admin');
    await screen.findByRole('navigation', { name: 'Navegación principal' });

    const mains = screen.getAllByRole('main');
    expect(mains).toHaveLength(1);
    expect(mains[0]).toHaveAttribute('id', 'main-content');

    await userEvent.tab();
    const skip = screen.getByRole('link', { name: 'Saltar al contenido' });
    expect(skip).toHaveFocus();
    expect(skip).toHaveAttribute('href', '#main-content');
  });

  it('sends a signed-in user who lands on the login with a valid next to that section', async () => {
    mockApi({ '/api/v1/me': () => Response.json({ data: USER }) });
    const router = renderAt('/admin/login?next=%2Fadmin%2Fmenu%2Fdishes%3Fstatus%3Dvisible');

    await vi.waitFor(() => expect(router.state.location.pathname).toBe('/admin/menu/dishes'));
    expect(router.state.location.search).toBe('?status=visible');
  });

  it('ignores an external next', async () => {
    mockApi({
      '/api/v1/me': () => Response.json({ data: USER }),
    });
    const router = renderAt('/admin/login?next=https%3A%2F%2Fevil.com');

    await vi.waitFor(() => expect(router.state.location.pathname).toBe('/admin'));
  });

  it('can be used in English and remembers the choice', async () => {
    mockApi({
      '/api/v1/me': () => Response.json({ data: USER }),
    });
    renderAt('/admin');

    await userEvent.click(await screen.findByRole('button', { name: 'Idioma: ES' }));
    expect(screen.getAllByRole('menuitem').map((item) => item.textContent)).toEqual([
      'Deutsch',
      'Español',
      'English',
    ]);
    await userEvent.click(screen.getByRole('menuitem', { name: 'English' }));

    expect(await screen.findByRole('navigation', { name: 'Main navigation' })).toBeInTheDocument();
    expect(document.documentElement.lang).toBe('en');
    expect(localStorage.getItem('pachamama.adminLanguage')).toBe('en');
    localStorage.removeItem('pachamama.adminLanguage');
  });
});
