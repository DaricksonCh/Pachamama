import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { beforeEach, describe, expect, it } from 'vitest';
import i18n from '@/i18n';
import { EventsPage } from './events-page';
import { ShopPage } from './shop-page';

beforeEach(async () => {
  await i18n.changeLanguage('de');
});

describe.each([
  ['events', EventsPage, 'Events', 'Neue Termine geben wir bald bekannt.', '/de/speisekarte'],
  ['shop', ShopPage, 'Shop', 'Unser Shop öffnet bald.', '/de/speisekarte'],
] as const)('%s coming-soon page', (_name, Page, title, soon, menuHref) => {
  it('shows the title, the coming-soon notice and links to menu and reservations', () => {
    render(<Page />, { wrapper: MemoryRouter });
    expect(screen.getByRole('heading', { level: 1, name: title })).toBeVisible();
    expect(screen.getByRole('heading', { level: 2, name: soon })).toBeVisible();
    expect(screen.getByRole('link', { name: 'Zur Speisekarte' })).toHaveAttribute('href', menuHref);
    expect(screen.getByRole('link', { name: /reservieren/i })).toHaveAttribute(
      'href',
      '/de/reservieren',
    );
    expect(document.title).toContain(title);
  });

  it('renders in Spanish', async () => {
    await i18n.changeLanguage('es');
    render(<Page />, { wrapper: MemoryRouter });
    expect(screen.getByRole('link', { name: 'Ver la carta' })).toBeVisible();
  });
});
