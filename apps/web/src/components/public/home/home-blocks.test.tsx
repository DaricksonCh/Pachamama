import { render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { beforeEach, describe, expect, it } from 'vitest';
import i18n from '@/i18n';
import { HomeEvents } from './home-events';
import { HomeFamily } from './home-family';
import { HomeHero } from './home-hero';
import { HomeRibbon } from './home-ribbon';
import { HomeShop } from './home-shop';

function renderAt(ui: React.ReactElement, path = '/de') {
  return render(<MemoryRouter initialEntries={[path]}>{ui}</MemoryRouter>);
}

beforeEach(async () => {
  await i18n.changeLanguage('de');
});

describe('home blocks copied from Figma', () => {
  it('hero: headline, both calls to action and the address', () => {
    renderAt(<HomeHero />);
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(
      'Von der Erde.Auf deinen Tisch.',
    );
    expect(screen.getByRole('link', { name: 'Speisekarte ansehen' })).toHaveAttribute(
      'href',
      '/de/speisekarte',
    );
    expect(screen.getByRole('link', { name: /Tisch reservieren/ })).toBeVisible();
    expect(screen.getByText(/Am Gaswerk 1 · Bremen/)).toBeVisible();
    // The first-screen photo is the only eager image.
    expect(document.querySelector('img')).toHaveAttribute('loading', 'eager');
  });

  it('hero in Spanish', async () => {
    await i18n.changeLanguage('es');
    renderAt(<HomeHero />, '/es');
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('De la tierra.A tu mesa.');
    expect(screen.getByRole('link', { name: 'Ver la carta' })).toHaveAttribute('href', '/es/carta');
  });

  it('ribbon: the four words', () => {
    renderAt(<HomeRibbon />);
    for (const word of ['TIERRA', 'FAMILIA', 'TRADICIÓN', 'PACHAMAMA']) {
      expect(screen.getByText(word)).toBeInTheDocument();
    }
  });

  it('family: placeholder line for the names', () => {
    renderAt(<HomeFamily />);
    expect(
      screen.getByRole('heading', { level: 2, name: 'Jeder bringt etwas mit.' }),
    ).toBeVisible();
    expect(screen.getByText(/NAMEN · ROLLEN · BEITRÄGE/)).toBeVisible();
  });

  it('events: link to the events page in each language', async () => {
    const { unmount } = renderAt(<HomeEvents />);
    expect(screen.getByRole('link', { name: 'Events' })).toHaveAttribute('href', '/de/events');
    unmount();
    await i18n.changeLanguage('es');
    renderAt(<HomeEvents />, '/es');
    expect(screen.getByRole('link', { name: 'Eventos' })).toHaveAttribute('href', '/es/eventos');
  });

  it('shop: three preview products linking to the shop page', async () => {
    renderAt(<HomeShop />);
    expect(screen.getAllByRole('heading', { level: 3 }).map((h) => h.textContent)).toEqual([
      'Unser Wein',
      'Casino lúcuma',
      'Tres leches',
    ]);
    const first = screen.getByTestId('shop-product-wine');
    expect(within(first).getByRole('link', { name: 'Details' })).toHaveAttribute(
      'href',
      '/de/shop',
    );
    expect(within(first).getByText('Preis folgt')).toBeVisible();
    expect(screen.getByRole('link', { name: 'Zum Shop' })).toHaveAttribute('href', '/de/shop');
    for (const img of document.querySelectorAll('img')) {
      expect(img).toHaveAttribute('loading', 'lazy');
    }
  });
});
