import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, within } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { describe, expect, it } from 'vitest';
import { routes } from './router';

function renderAt(path: string) {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const router = createMemoryRouter(routes, { initialEntries: [path] });
  render(
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>,
  );
  return router;
}

describe('home page', () => {
  it('redirects / to German', async () => {
    const router = renderAt('/');

    expect(
      await screen.findByRole('heading', { level: 1, name: /^Von der Erde./ }),
    ).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/de');
  });

  it('renders Spanish under /es with localized navigation', async () => {
    renderAt('/es');

    expect(
      await screen.findByRole('heading', { level: 1, name: /^De la tierra./ }),
    ).toBeInTheDocument();
    const nav = screen.getAllByRole('navigation', { name: 'Navegación principal' })[0]!;
    expect(within(nav).getByRole('link', { name: 'Carta' })).toHaveAttribute('href', '/es/carta');
    expect(within(nav).getByRole('link', { name: 'Contacto' })).toHaveAttribute(
      'href',
      '/es/contacto',
    );
  });

  it('sends unknown public pages to the home page of the same language', async () => {
    const router = renderAt('/es/no-existe/para-nada');

    expect(
      await screen.findByRole('heading', { level: 1, name: /^De la tierra./ }),
    ).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/es');
  });

  it.each([
    ['/de/speisekarte', 'Speisekarte', 'Peru, Bissen für Bissen.'],
    ['/es/carta', 'Carta', 'Perú, bocado a bocado.'],
    ['/de/geschichte', 'Unsere Geschichte'],
    ['/es/contacto', 'Contacto y cómo llegar'],
    ['/de/impressum', 'Impressum'],
    ['/es/privacidad', 'Política de privacidad'],
  ])('routes %s to its page with a localized title', async (path, title, heading = title) => {
    renderAt(path);

    expect(await screen.findByRole('heading', { level: 1, name: heading })).toBeInTheDocument();
    expect(document.title).toBe(`${title} – Pachamama`);
  });

  it('sends a slug from the other language to the home page', async () => {
    const router = renderAt('/es/speisekarte');

    expect(
      await screen.findByRole('heading', { level: 1, name: /^De la tierra./ }),
    ).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/es');
  });

  it('links imprint and privacy from the footer', async () => {
    renderAt('/de');

    const footer = await screen.findByRole('contentinfo');
    expect(within(footer).getByRole('link', { name: 'Impressum' })).toHaveAttribute(
      'href',
      '/de/impressum',
    );
    expect(within(footer).getByRole('link', { name: 'Datenschutz' })).toHaveAttribute(
      'href',
      '/de/datenschutz',
    );
  });

  it('offers a skip link to the main content', async () => {
    renderAt('/de');

    expect(await screen.findByRole('link', { name: 'Zum Inhalt springen' })).toHaveAttribute(
      'href',
      '#main',
    );
    expect(document.getElementById('main')).toBeInTheDocument();
  });
});
