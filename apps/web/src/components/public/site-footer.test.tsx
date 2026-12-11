import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import i18n from '@/i18n';
import { SiteFooter } from './site-footer';

// Tue–Thu 15–22, Fri–Sun 09–12 + 15–22, Monday closed.
const HOURS = [
  ...[2, 3, 4].map((weekday) => ({ weekday, opens: '15:00', closes: '22:00' })),
  ...[5, 6, 0].flatMap((weekday) => [
    { weekday, opens: '09:00', closes: '12:00' },
    { weekday, opens: '15:00', closes: '22:00' },
  ]),
];

function renderFooter(path: string) {
  vi.spyOn(globalThis, 'fetch').mockImplementation(async () =>
    Response.json({ data: { hours: HOURS, closures: [] } }),
  );
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={[path]}>
        <SiteFooter />
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

beforeEach(async () => {
  await i18n.changeLanguage('de');
});
afterEach(() => {
  vi.restoreAllMocks();
});

describe('footer opening hours', () => {
  it('groups days with the same hours and puts the rest day last', async () => {
    renderFooter('/de');
    const list = await screen.findByTestId('footer-hours');
    const terms = within(list)
      .getAllByRole('term')
      .map((dt) => dt.querySelector('[aria-hidden]')?.textContent);
    expect(terms).toEqual(['Di–Do', 'Fr–So', 'Mo']);

    const defs = within(list).getAllByRole('definition');
    expect(defs[0]).toHaveTextContent('15:00–22:00');
    expect(defs[2]).toHaveTextContent('Ruhetag');
  });

  it('keeps every time range on its own line, never split', async () => {
    renderFooter('/de');
    const defs = within(await screen.findByTestId('footer-hours')).getAllByRole('definition');
    const ranges = Array.from(defs[1]!.querySelectorAll('span'));
    expect(ranges.map((r) => r.textContent)).toEqual(['09:00–12:00', '15:00–22:00']);
    for (const r of ranges) {
      expect(r).toHaveClass('block', 'whitespace-nowrap');
    }
  });

  it('gives screen readers the full day names', async () => {
    renderFooter('/de');
    const terms = within(await screen.findByTestId('footer-hours')).getAllByRole('term');
    expect(terms[0]).toHaveTextContent('Dienstag bis Donnerstag');
    expect(terms[1]).toHaveTextContent('Freitag bis Sonntag');
    expect(terms[2]).toHaveTextContent('Montag');
    expect(terms[2]!.querySelector('.sr-only')).toHaveTextContent(/^Montag$/);
  });

  it('renders in Spanish', async () => {
    await i18n.changeLanguage('es');
    renderFooter('/es');
    const list = await screen.findByTestId('footer-hours');
    const terms = within(list).getAllByRole('term');
    expect(terms[0]).toHaveTextContent('martes a jueves');
    expect(terms[0]!.querySelector('[aria-hidden]')?.textContent).toMatch(/^Mar–Jue$/);
    expect(terms[1]!.querySelector('[aria-hidden]')?.textContent).toMatch(/^Vie–Dom$/);
    expect(within(list).getAllByRole('definition')[2]).toHaveTextContent(/cerrado|descanso/i);
  });
});
