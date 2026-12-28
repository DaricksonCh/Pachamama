import { QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { clearCart, setCartQuantity } from '@/features/shop/cart';
import i18n from '@/i18n';
import { createQueryClient } from '@/lib/query-client';
import { respondWith } from '@/test/event-fixture';
import { alfajores, makeProduct, makeShop } from '@/test/shop-fixture';
import { ShopPage } from './shop-page';

function renderShop(data: unknown = makeShop(), status = 200) {
  vi.spyOn(globalThis, 'fetch').mockImplementation(respondWith(data, status));
  render(
    <QueryClientProvider client={createQueryClient()}>
      <MemoryRouter initialEntries={['/de/shop']}>
        <ShopPage />
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

/** The list; the same steppers are also on the order pad. */
const products = () => screen.getByRole('region', { name: 'Getränke' });

beforeEach(async () => {
  await i18n.changeLanguage('de');
});
afterEach(() => clearCart());

describe('ShopPage', () => {
  it('shows a loading state and then the products with their food data', async () => {
    renderShop();
    expect(screen.getByTestId('shop-loading')).toHaveAttribute('aria-busy', 'true');
    const wine = (await screen.findByRole('heading', { name: 'Unser Wein' })).closest('li')!;
    expect(wine).toHaveTextContent(/750 ml \(16,67\s€\/l\)/);
    expect(wine).toHaveTextContent('Allergene: Schwefeldioxid und Sulfite');
    expect(wine).toHaveTextContent('Wein und Bier ab 16, Spirituosen ab 18 Jahren');
    expect(screen.getByText('6 Stück')).toBeVisible();
    expect(screen.getByText(/Noch ist nichts drin/)).toBeVisible();
    expect(screen.queryByRole('button', { name: /Meine Bestellung/ })).not.toBeInTheDocument();
  });

  it('adds products, keeps the focus and offers the order as a WhatsApp link', async () => {
    renderShop();
    await userEvent.click(await screen.findByRole('button', { name: 'Hinzufügen: Unser Wein' }));
    const more = within(products()).getByRole('button', { name: 'Eins mehr: Unser Wein' });
    expect(more).toHaveFocus();
    await userEvent.click(more);
    await userEvent.click(screen.getByRole('button', { name: /Meine Bestellung.*2 · 25,00/ }));

    const cart = await screen.findByRole('dialog', { name: 'Meine Bestellung' });
    const link = within(cart).getByRole('link', { name: /Per WhatsApp bestellen/ });
    expect(link).toHaveAttribute('target', '_blank');
    expect(link).toHaveAttribute('rel', 'noopener noreferrer');
    expect(decodeURIComponent(link.getAttribute('href')!)).toContain('2 × Unser Wein');
    expect(within(cart).getByText(/Bring bitte einen Ausweis mit/)).toBeVisible();

    expect(within(cart).getByText(/inkl. MwSt/)).toBeVisible();
    // Changes made inside the sheet are still announced: the live region is not hidden with the page.
    const live = screen.getByText(/2 Artikel in deiner Bestellung/);
    expect(live.closest('[aria-hidden="true"]')).toBeNull();

    await userEvent.click(within(cart).getByRole('button', { name: 'Alles entfernen' }));
    expect(within(cart).getByText(/Noch ist nichts drin/)).toBeVisible();
    expect(within(cart).queryByRole('link', { name: /WhatsApp/ })).not.toBeInTheDocument();
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(screen.getByRole('heading', { level: 1 })).toHaveFocus());
  });

  it('the pad next to the list writes the order and keeps the focus when a line goes away', async () => {
    renderShop();
    const pad = await screen.findByRole('region', { name: 'Meine Bestellung' });
    await userEvent.click(screen.getByRole('button', { name: 'Hinzufügen: Alfajores' }));
    expect(within(pad).getByRole('listitem')).toHaveTextContent(/^Alfajores0,10/);
    await userEvent.click(within(pad).getByRole('button', { name: 'Eins mehr: Alfajores' }));
    expect(within(products()).getByRole('group', { name: 'Menge: Alfajores' })).toHaveTextContent(
      '2',
    );
    await userEvent.click(within(pad).getByRole('button', { name: 'Eins weniger: Alfajores' }));
    await userEvent.click(within(pad).getByRole('button', { name: 'Entfernen: Alfajores' }));
    expect(within(pad).queryByRole('listitem')).not.toBeInTheDocument();
    expect(within(pad).getByRole('heading')).toHaveFocus();
  });

  it('a sold-out product cannot be added and leaves an existing cart with a notice', async () => {
    setCartQuantity(1, 1);
    setCartQuantity(2, 1);
    renderShop(makeShop([makeProduct({ isAvailable: false }), alfajores]));
    expect(await screen.findByText('Ausverkauft')).toBeVisible();
    expect(screen.queryByRole('button', { name: /: Unser Wein/ })).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: /Meine Bestellung/ }));
    const cart = await screen.findByRole('dialog');
    expect(within(cart).getByText(/nicht in der Bestellung: Unser Wein/)).toBeVisible();
    const href = within(cart)
      .getByRole('link', { name: /WhatsApp/ })
      .getAttribute('href')!;
    expect(decodeURIComponent(href)).not.toContain('Unser Wein');
    await userEvent.click(within(cart).getByRole('button', { name: 'Aus der Bestellung nehmen' }));
    expect(within(cart).queryByText(/nicht in der Bestellung/)).not.toBeInTheDocument();
  });

  it('says so when there is nothing in the shop', async () => {
    renderShop({ categories: [] });
    expect(await screen.findByText(/keine Produkte im Shop/)).toBeVisible();
    expect(screen.getByRole('link', { name: 'Zur Speisekarte' })).toHaveAttribute(
      'href',
      '/de/speisekarte',
    );
  });

  it('shows an error with retry when the answer is not valid', async () => {
    renderShop({ categories: 'x' });
    expect(await screen.findByRole('alert', {}, { timeout: 4000 })).toHaveTextContent(
      'konnten nicht geladen werden',
    );
    vi.spyOn(globalThis, 'fetch').mockImplementation(respondWith(makeShop()));
    await userEvent.click(screen.getByRole('button', { name: 'Erneut versuchen' }));
    expect(await screen.findByRole('heading', { name: 'Unser Wein' })).toBeVisible();
  });
});
