import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import i18n from '@/i18n';
import { makeEvent, respondWith } from '@/test/event-fixture';
import { HomeEvents } from './home-events';

function renderBlock() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={client}>
      <MemoryRouter>
        <HomeEvents />
      </MemoryRouter>
    </QueryClientProvider>,
  );
  return client;
}

beforeEach(async () => {
  await i18n.changeLanguage('de');
});

describe('home events', () => {
  it('without events: announces new dates and has no link', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation(respondWith([]));
    renderBlock();
    expect(screen.getByRole('status')).toHaveAttribute('aria-busy', 'true');
    expect(
      await screen.findByRole('heading', { name: 'Neue Termine geben wir bald bekannt.' }),
    ).toBeVisible();
    expect(screen.queryByRole('link')).toBeNull();
  });

  it('shows image, texts, restaurant time and the reserve button', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation(respondWith([makeEvent()]));
    renderBlock();
    expect(await screen.findByRole('heading', { name: 'Noche Criolla' })).toBeVisible();
    expect(screen.getByRole('img', { name: 'Plakat: Noche Criolla' })).toHaveAttribute(
      'width',
      '800',
    );
    expect(screen.getByText('Musik und Pisco.')).toBeVisible();
    expect(screen.getByText('Samstag, 16. Januar 2027')).toBeVisible();
    expect(screen.getByText('19:00 bis 23:00 Uhr')).toBeVisible();
    expect(screen.getByRole('link', { name: 'Tisch reservieren' })).toHaveAttribute(
      'href',
      '/de/reservieren',
    );
  });

  it('only the image: names it by its date', async () => {
    const event = makeEvent({ titleDe: null, descriptionDe: null });
    vi.spyOn(globalThis, 'fetch').mockImplementation(respondWith([event]));
    renderBlock();
    expect(
      await screen.findByRole('img', { name: 'Eventplakat, Samstag, 16. Januar 2027' }),
    ).toBeVisible();
    expect(screen.queryByRole('heading', { level: 3 })).toBeNull();
  });

  it('marks the language of a text that is not translated', async () => {
    await i18n.changeLanguage('es');
    vi.spyOn(globalThis, 'fetch').mockImplementation(respondWith([makeEvent()]));
    renderBlock();
    expect(await screen.findByRole('heading', { name: 'Noche Criolla' })).toHaveAttribute(
      'lang',
      'de',
    );
  });

  it('keeps the events when a refresh fails', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockImplementation(respondWith([makeEvent()]));
    const client = renderBlock();
    await screen.findByRole('heading', { name: 'Noche Criolla' });
    fetchMock.mockImplementation(respondWith(null, 500));
    await act(() => client.refetchQueries());
    expect(screen.getByRole('heading', { name: 'Noche Criolla' })).toBeVisible();
  });

  it('error: explains it and can retry', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockImplementation(respondWith(null, 500));
    renderBlock();
    expect(
      await screen.findByRole('heading', { name: 'Die Events konnten nicht geladen werden.' }),
    ).toBeVisible();
    fetchMock.mockImplementation(respondWith([makeEvent()]));
    await userEvent.click(screen.getByRole('button', { name: 'Erneut versuchen' }));
    expect(await screen.findByRole('heading', { name: 'Noche Criolla' })).toBeVisible();
  });
});
