import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import i18n from '@/i18n';
import { MenuPage } from './menu-page';

const menu = {
  categories: [
    {
      id: 1,
      nameDe: 'Vorspeisen',
      nameEs: 'Entradas',
      nameEn: null,
      descriptionDe: 'Zum Teilen',
      descriptionEs: 'Para compartir',
      descriptionEn: null,
      dishes: [
        {
          id: 10,
          nameDe: 'Ceviche klassisch',
          nameEs: 'Ceviche clásico',
          nameEn: null,
          descriptionDe: 'Fisch mit Limette',
          descriptionEs: 'Pescado con limón',
          descriptionEn: null,
          price: 12.9,
          diet: null,
          allergens: ['D', 'G'],
          image: null,
        },
        {
          id: 11,
          nameDe: 'Causa',
          nameEs: 'Causa limeña',
          nameEn: null,
          descriptionDe: null,
          descriptionEs: null,
          descriptionEn: null,
          price: 8.5,
          diet: 'vegan',
          allergens: [],
          image: {
            url: {
              w400: '/uploads/a-400.webp',
              w800: '/uploads/a-800.webp',
              w1600: '/uploads/a-1600.webp',
            },
            altDe: 'Causa',
            altEs: 'Causa',
            altEn: null,
          },
        },
      ],
    },
    {
      id: 2,
      nameDe: 'Desserts',
      nameEs: 'Postres',
      nameEn: null,
      descriptionDe: null,
      descriptionEs: null,
      descriptionEn: null,
      dishes: [],
    },
  ],
};

function respond(body: unknown, status = 200) {
  return Promise.resolve(new Response(JSON.stringify(body), { status }));
}

function renderPage() {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={queryClient}>
      <MenuPage />
    </QueryClientProvider>,
  );
}

beforeEach(async () => {
  await i18n.changeLanguage('de');
});
afterEach(() => {
  vi.unstubAllGlobals();
});

describe('public menu page', () => {
  it('filters by search text and diet, counts entries and resets', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(() => respond({ data: menu })),
    );
    renderPage();
    await screen.findByRole('heading', { level: 2, name: 'Vorspeisen' });

    await userEvent.click(screen.getByRole('button', { name: 'Vegan' }));
    expect(screen.queryByRole('heading', { name: 'Ceviche klassisch' })).not.toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Causa' })).toBeInTheDocument();
    expect(screen.getByText('1 Eintrag')).toBeInTheDocument();

    await userEvent.type(screen.getByRole('searchbox'), 'zzz');
    expect(screen.getByText('Keine passenden Gerichte.')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Filter zurücksetzen' }));
    expect(screen.getByRole('heading', { name: 'Ceviche klassisch' })).toBeInTheDocument();
    expect(screen.getByText('2 Einträge')).toBeInTheDocument();
  });

  it('shows a loading skeleton first', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(() => new Promise(() => {})),
    );
    renderPage();

    expect(screen.getAllByTestId('skeleton').length).toBeGreaterThan(0);
    expect(screen.getByRole('status')).toHaveTextContent('Speisekarte wird geladen');
    expect(document.querySelector('[aria-busy="true"]')).not.toBeNull();
  });

  it('renders categories, German prices and allergen names', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(() => respond({ data: menu })),
    );
    renderPage();

    expect(
      await screen.findByRole('heading', { level: 2, name: 'Vorspeisen' }),
    ).toBeInTheDocument();
    // Empty categories are not shown.
    expect(screen.queryByRole('heading', { name: 'Desserts' })).not.toBeInTheDocument();
    expect(screen.getByText(/12,90/)).toBeInTheDocument();
    const dish = screen.getByRole('heading', { name: 'Ceviche klassisch' }).closest('li')!;
    const allergens = within(dish).getByRole('list', { name: 'Allergene' });
    expect(within(allergens).getByText('Fisch')).toBeInTheDocument();
    expect(within(allergens).getByText('Milch und Laktose')).toBeInTheDocument();
    expect(
      within(screen.getByRole('heading', { name: 'Causa' }).closest('li')!).getByText('Vegan'),
    ).toBeInTheDocument();
    expect(screen.getByText(/Fragen zu Allergenen/)).toBeInTheDocument();
    // Figma opening, numbered section with its dish count and description.
    expect(
      screen.getByRole('heading', { level: 1, name: 'Peru, Bissen für Bissen.' }),
    ).toBeInTheDocument();
    const band = screen.getByRole('region', { name: 'Vorspeisen' });
    expect(within(band).getByText('01')).toBeInTheDocument();
    expect(within(band).getByText('2 Gerichte')).toBeInTheDocument();
    expect(within(band).getByText('Zum Teilen')).toBeInTheDocument();
    // The side menu (and the phone bar) link to the section with its dish count and mark the one in view.
    const navs = screen.getAllByRole('navigation', { name: 'Kategorien der Speisekarte' });
    expect(navs).toHaveLength(2);
    for (const nav of navs) {
      const link = within(nav).getByRole('link', { name: /^Vorspeisen/ });
      expect(link).toHaveAttribute('href', '#category-1');
      // One entry is marked as the one in view (jsdom has no layout, so which one is not checked).
      expect(nav.querySelectorAll('[aria-current="location"]')).toHaveLength(1);
    }
    expect(screen.getAllByText('AUS DER KÜCHE').length).toBeGreaterThan(0);
    expect(screen.getByText('DIE SPEISEKARTE')).toBeInTheDocument();
    // A dish with a photo shows it inside its own row.
    const causa = screen.getByRole('heading', { name: 'Causa' }).closest('li')!;
    expect(causa.querySelector('img')).toHaveAttribute('src', '/uploads/a-400.webp');
    // A single PDF download, in the page's language.
    expect(screen.getByRole('link', { name: /Speisekarte als PDF/ })).toHaveAttribute(
      'href',
      '/api/v1/menu/pdf?lang=de',
    );
    expect(
      screen
        .getAllByRole('link')
        .filter((link) => link.getAttribute('href')?.includes('/menu/pdf')),
    ).toHaveLength(1);
  });

  it('renders Spanish text and prices', async () => {
    await i18n.changeLanguage('es');
    vi.stubGlobal(
      'fetch',
      vi.fn(() => respond({ data: menu })),
    );
    renderPage();

    expect(await screen.findByRole('heading', { level: 2, name: 'Entradas' })).toBeInTheDocument();
    expect(screen.getByText(/12,90/)).toBeInTheDocument();
    const dish = screen.getByRole('heading', { name: 'Ceviche clásico' }).closest('li')!;
    expect(within(dish).getByText('Pescado')).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { level: 1, name: 'Perú, bocado a bocado.' }),
    ).toBeInTheDocument();
    expect(screen.getByText('2 platos')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Carta en PDF/ })).toHaveAttribute(
      'href',
      '/api/v1/menu/pdf?lang=es',
    );
    expect(
      screen
        .getAllByRole('link')
        .filter((link) => link.getAttribute('href')?.includes('/menu/pdf')),
    ).toHaveLength(1);
  });

  it('shows a friendly empty state with the PDF link', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(() => respond({ data: { categories: [] } })),
    );
    renderPage();

    expect(await screen.findByText(/wird gerade aktualisiert/)).toBeInTheDocument();
    expect(screen.getAllByRole('link', { name: /Speisekarte als PDF/ })).toHaveLength(2);
  });

  it('shows an error and recovers with retry', async () => {
    const fetchMock = vi
      .fn()
      .mockImplementationOnce(() => respond({ error: { code: 'INTERNAL' } }, 500))
      .mockImplementation(() => respond({ data: menu }));
    vi.stubGlobal('fetch', fetchMock);
    renderPage();

    expect(await screen.findByRole('alert')).toHaveTextContent('konnte nicht geladen werden');
    await userEvent.click(screen.getByRole('button', { name: 'Erneut versuchen' }));

    expect(await screen.findByRole('heading', { name: 'Vorspeisen' })).toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('treats an invalid payload as an error', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(() => respond({ data: { categories: [{ id: 'x' }] } })),
    );
    renderPage();

    expect(await screen.findByRole('alert')).toHaveTextContent('konnte nicht geladen werden');
  });

  it('renders English, with German (marked as such) where the translation is missing', async () => {
    await i18n.changeLanguage('en');
    const [starters, desserts] = menu.categories;
    const [ceviche, causa] = starters!.dishes;
    const translated = {
      categories: [
        {
          ...starters,
          nameEn: 'Starters',
          dishes: [
            { ...ceviche, nameEn: 'Classic ceviche', descriptionEn: 'Fish with lime' },
            causa,
          ],
        },
        desserts,
      ],
    };
    vi.stubGlobal(
      'fetch',
      vi.fn(() => respond({ data: translated })),
    );
    renderPage();

    expect(await screen.findByRole('heading', { level: 2, name: 'Starters' })).toBeInTheDocument();
    const dish = screen.getByRole('heading', { name: 'Classic ceviche' }).closest('li')!;
    expect(within(dish).getByText('€12.90')).toBeInTheDocument();
    expect(within(dish).getByText('Fish with lime')).not.toHaveAttribute('lang', 'de');
    // Only the texts without translation are marked as German for screen readers.
    expect(screen.getByText('Zum Teilen').closest('[lang="de"]')).not.toBeNull();
    const fallback = screen.getByRole('heading', { name: 'Causa' });
    expect(fallback.closest('[lang="de"]') ?? fallback.querySelector('[lang="de"]')).not.toBeNull();
    expect(screen.getByRole('link', { name: /Menu as PDF/ })).toHaveAttribute(
      'href',
      '/api/v1/menu/pdf?lang=en',
    );
  });
});
