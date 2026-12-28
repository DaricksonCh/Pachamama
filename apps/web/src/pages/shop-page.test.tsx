import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { beforeEach, describe, expect, it } from 'vitest';
import i18n from '@/i18n';
import { ShopPage } from './shop-page';

beforeEach(async () => {
  await i18n.changeLanguage('de');
});

describe('shop coming-soon page', () => {
  it('shows the title, the coming-soon notice and links to menu and reservations', () => {
    render(<ShopPage />, { wrapper: MemoryRouter });
    expect(screen.getByRole('heading', { level: 1, name: 'Shop' })).toBeVisible();
    expect(
      screen.getByRole('heading', { level: 2, name: 'Unser Shop öffnet bald.' }),
    ).toBeVisible();
    expect(screen.getByRole('link', { name: 'Zur Speisekarte' })).toHaveAttribute(
      'href',
      '/de/speisekarte',
    );
    expect(screen.getByRole('link', { name: /reservieren/i })).toHaveAttribute(
      'href',
      '/de/reservieren',
    );
    expect(document.title).toContain('Shop');
  });

  it('renders in Spanish', async () => {
    await i18n.changeLanguage('es');
    render(<ShopPage />, { wrapper: MemoryRouter });
    expect(screen.getByRole('link', { name: 'Ver la carta' })).toBeVisible();
  });
});
