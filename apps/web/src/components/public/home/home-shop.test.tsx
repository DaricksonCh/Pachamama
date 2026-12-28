import { QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { beforeEach, expect, it, vi } from 'vitest';
import i18n from '@/i18n';
import { createQueryClient } from '@/lib/query-client';
import { respondWith } from '@/test/event-fixture';
import { alfajores, makeProduct, makeShop } from '@/test/shop-fixture';
import { HomeShop } from './home-shop';

function renderBlock(data: unknown) {
  vi.spyOn(globalThis, 'fetch').mockImplementation(respondWith(data));
  render(
    <QueryClientProvider client={createQueryClient()}>
      <MemoryRouter initialEntries={['/de']}>
        <HomeShop />
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

beforeEach(async () => {
  await i18n.changeLanguage('de');
});

it('shows up to three available products, one per category first, and links to the shop', async () => {
  const sweets = { ...makeShop([alfajores]).categories[0]!, id: 10 };
  const [drinks] = makeShop([
    makeProduct({ id: 4, nameDe: 'Weg', isAvailable: false }),
    makeProduct(),
    makeProduct({ id: 5, nameDe: 'Chicha' }),
    makeProduct({ id: 6, nameDe: 'Sirup' }),
  ]).categories;
  renderBlock({ categories: [drinks, sweets] });
  await screen.findAllByTestId('home-shop-product');
  expect(screen.getAllByRole('heading', { level: 3 }).map((h) => h.textContent)).toEqual([
    'Unser Wein',
    'Alfajores',
    'Chicha',
  ]);
  // Contents and price per litre next to every price (PAngV).
  expect(screen.getAllByText(/750 ml \(16,67/)).toHaveLength(2);
  expect(screen.getByText(/inkl. MwSt/)).toBeVisible();
  expect(screen.getByRole('link', { name: 'Zum Shop' })).toHaveAttribute('href', '/de/shop');
});

it('disappears when the shop has nothing to offer', async () => {
  renderBlock({ categories: [] });
  await waitFor(() => expect(screen.queryByRole('region')).not.toBeInTheDocument());
});
