import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import i18n from '@/i18n';
import { HomeKitchen } from './home-kitchen';

const dish = (id: number, nameDe: string, nameEs: string, price: number) => ({
  id,
  nameDe,
  nameEs,
  nameEn: null,
  descriptionDe: `Beschreibung ${nameDe}`,
  descriptionEs: `Descripción ${nameEs}`,
  descriptionEn: null,
  price,
  diet: null,
  allergens: [],
  image: null,
});

const menu = {
  categories: [
    {
      id: 1,
      nameDe: 'Hauptgerichte',
      nameEs: 'Platos principales',
      nameEn: null,
      descriptionDe: null,
      descriptionEs: null,
      descriptionEn: null,
      dishes: [
        dish(1, 'Ceviche Clásico', 'Ceviche clásico', 19.9),
        // Case differs from the featured name on purpose: matching ignores case.
        dish(2, 'Lomo saltado de carne o pollo', 'Lomo saltado de carne o pollo', 21),
      ],
    },
  ],
};

function renderSection(path = '/de') {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={[path]}>
        <HomeKitchen />
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

const card = (key: string) => screen.getByTestId(`kitchen-dish-${key}`);

beforeEach(async () => {
  await i18n.changeLanguage('de');
});
afterEach(() => {
  vi.unstubAllGlobals();
});

describe('home kitchen section', () => {
  it('shows skeletons while the menu loads, then prices and descriptions from the live menu', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(() => Promise.resolve(new Response(JSON.stringify({ data: menu })))),
    );
    renderSection();

    expect(screen.getByRole('heading', { level: 2, name: 'Peru auf dem Teller.' })).toBeVisible();
    expect(screen.getAllByTestId('skeleton').length).toBeGreaterThan(0);
    const names = screen.getAllByRole('heading', { level: 3 }).map((h) => h.textContent);
    expect(names).toEqual(['Seco a la Norteña', 'Ceviche Clásico', 'Lomo Saltado']);

    expect(await within(card('ceviche')).findByText('19,90 €')).toBeInTheDocument();
    expect(within(card('ceviche')).getByText('Beschreibung Ceviche Clásico')).toBeVisible();
    expect(within(card('lomo')).getByText('21,00 €')).toBeInTheDocument();
    // Seco is not in this menu: the card stays with its own description and no price.
    expect(within(card('seco')).queryByText(/€/)).not.toBeInTheDocument();
    expect(within(card('seco')).getByText(/Lamm/)).toBeVisible();
    expect(screen.queryAllByTestId('skeleton')).toHaveLength(0);
    // The wide first card carries the house-special seal.
    expect(within(card('seco')).getByText('Spezialität des Hauses')).toBeVisible();
    for (const name of ['Seco a la Norteña', 'Ceviche Clásico', 'Lomo Saltado']) {
      expect(screen.getByRole('link', { name })).toHaveAttribute('href', '/de/speisekarte');
    }
    expect(screen.getByRole('link', { name: 'Zur ganzen Speisekarte' })).toHaveAttribute(
      'href',
      '/de/speisekarte',
    );
  });

  it('uses the Spanish description from the menu in Spanish', async () => {
    await i18n.changeLanguage('es');
    vi.stubGlobal(
      'fetch',
      vi.fn(() => Promise.resolve(new Response(JSON.stringify({ data: menu })))),
    );
    renderSection('/es');

    expect(await screen.findByText('Descripción Ceviche clásico')).toBeVisible();
    expect(screen.getByRole('link', { name: 'Ver toda la carta' })).toHaveAttribute(
      'href',
      '/es/carta',
    );
  });

  it('still shows the dishes when the menu cannot be loaded', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(() => Promise.resolve(new Response('{}', { status: 500 }))),
    );
    renderSection();

    expect(screen.getAllByRole('heading', { level: 3 })).toHaveLength(3);
    expect(await screen.findByText(/Lamm/)).toBeVisible();
    expect(screen.queryByText(/€/)).not.toBeInTheDocument();
  });
});
