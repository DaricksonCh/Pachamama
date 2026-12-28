import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, cleanup, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import i18n from '@/i18n';
import { makeEvent, respondWith } from '@/test/event-fixture';
import { arrival } from './event-arrival';
import { EventModal } from './event-modal';

let fetchMock: ReturnType<typeof vi.spyOn>;

function renderAt(path: string) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const router = createMemoryRouter([{ path: '*', element: <EventModal /> }], {
    initialEntries: [path],
  });
  render(
    <QueryClientProvider client={client}>
      <RouterProvider router={router} />
    </QueryClientProvider>,
  );
  return { router, client };
}

beforeEach(async () => {
  arrival.handled = false;
  await i18n.changeLanguage('de');
  fetchMock = vi
    .spyOn(globalThis, 'fetch')
    .mockImplementation(respondWith([makeEvent(), makeEvent({ id: 2, titleDe: 'Später' })]));
});

describe('event modal', () => {
  it('shows the closest event on arrival and closes with the button', async () => {
    const { router } = renderAt('/de');
    const dialog = await screen.findByRole('dialog', { name: 'Noche Criolla' });
    expect(dialog).toHaveAccessibleDescription(/Samstag, 16. Januar 2027/);
    expect(screen.getByRole('link', { name: 'Tisch reservieren' })).toBeVisible();
    await userEvent.click(screen.getByRole('button', { name: 'Schließen' }));
    expect(screen.queryByRole('dialog')).toBeNull();
    await act(() => router.navigate('/de/speisekarte'));
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('waits until the page has loaded', async () => {
    const state = vi.spyOn(document, 'readyState', 'get').mockReturnValue('interactive');
    renderAt('/de');
    await waitFor(() => expect(fetchMock).toHaveBeenCalled());
    await act(() => new Promise((resolve) => setTimeout(resolve, 20)));
    expect(screen.queryByRole('dialog')).toBeNull();
    state.mockReturnValue('complete');
    act(() => void window.dispatchEvent(new Event('load')));
    expect(await screen.findByRole('dialog')).toBeVisible();
  });

  it('does not come back when the public layout mounts again (from the panel)', () => {
    arrival.handled = true;
    renderAt('/de');
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it.each(['/de/reservieren', '/es/aviso-legal', '/en/privacy'])(
    'stays quiet on %s, also after moving on',
    async (path) => {
      const { router } = renderAt(path);
      await act(() => router.navigate('/de'));
      expect(fetchMock).not.toHaveBeenCalled();
      expect(screen.queryByRole('dialog')).toBeNull();
    },
  );

  it('closes when the visitor goes on to book', async () => {
    const { router } = renderAt('/de');
    await userEvent.click(await screen.findByRole('link', { name: 'Tisch reservieren' }));
    expect(router.state.location.pathname).toBe('/de/reservieren');
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('does not pop up later when the first answer brings no event', async () => {
    fetchMock.mockImplementation(respondWith([]));
    const { client } = renderAt('/de');
    await waitFor(() => expect(client.isFetching()).toBe(0));
    act(() => client.setQueriesData({}, [makeEvent()]));
    await act(() => new Promise((resolve) => setTimeout(resolve, 20)));
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('gives up if the visitor changes view before it opens, but not on a redirect', async () => {
    const state = vi.spyOn(document, 'readyState', 'get').mockReturnValue('interactive');
    const { router } = renderAt('/de/events');
    await act(() => router.navigate('/de', { replace: true }));
    state.mockReturnValue('complete');
    act(() => void window.dispatchEvent(new Event('load')));
    expect(await screen.findByRole('dialog')).toBeVisible();

    cleanup();
    arrival.handled = false;
    state.mockReturnValue('interactive');
    const second = renderAt('/de');
    await act(() => second.router.navigate('/de/speisekarte'));
    state.mockReturnValue('complete');
    act(() => void window.dispatchEvent(new Event('load')));
    await act(() => new Promise((resolve) => setTimeout(resolve, 20)));
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('gives the focus back when it closes', async () => {
    const link = document.body.appendChild(document.createElement('button'));
    link.focus();
    renderAt('/de');
    await screen.findByRole('dialog');
    expect(link).not.toHaveFocus();
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(link).toHaveFocus());
    link.remove();
  });

  it('has an accessible name when the event has no title', async () => {
    fetchMock.mockImplementation(respondWith([makeEvent({ titleDe: null, descriptionDe: null })]));
    renderAt('/de');
    expect(await screen.findByRole('dialog', { name: 'Event im Pachamama' })).toBeVisible();
  });
});
