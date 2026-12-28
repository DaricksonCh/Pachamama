import { QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import i18n from '@/i18n';
import { createQueryClient } from '@/lib/query-client';
import { routes } from '@/router';
import { makeEvent } from '@/test/event-fixture';

const HOUR = 3_600_000;
const adminEvent = (extra: object = {}) => ({
  ...makeEvent(),
  startsAt: new Date(Date.now() + 48 * HOUR).toISOString(),
  endsAt: new Date(Date.now() + 52 * HOUR).toISOString(),
  status: 'visible',
  createdAt: '2026-12-01T10:00:00.000Z',
  updatedAt: '2026-12-01T10:00:00.000Z',
  ...extra,
});

interface Options {
  role?: 'admin' | 'staff';
  events?: ReturnType<typeof adminEvent>[];
  write?: () => Response;
}

function setup(path: string, { role = 'admin', events = [adminEvent()], write }: Options = {}) {
  const writes: { method: string; path: string; body: unknown }[] = [];
  vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
    const url = new URL(String(input), 'http://localhost');
    if (url.pathname === '/api/v1/me') {
      return Response.json({ data: { id: 'u', name: 'U', email: 'u@x.test', role } });
    }
    if (init?.method) {
      const body: unknown =
        init.body instanceof FormData
          ? Object.fromEntries(init.body)
          : init.body && JSON.parse(String(init.body));
      writes.push({ method: init.method, path: url.pathname, body });
      if (write) return write();
      if (init.method === 'DELETE') return new Response(null, { status: 204 });
      return Response.json({ data: events[0] ?? adminEvent() });
    }
    if (url.pathname === '/api/v1/admin/events') return Response.json({ data: events });
    const one = events.find((e) => url.pathname === `/api/v1/admin/events/${e.id}`);
    return one ? Response.json({ data: one }) : new Response(null, { status: 404 });
  });
  const router = createMemoryRouter(routes, { initialEntries: [path] });
  render(
    <QueryClientProvider client={createQueryClient()}>
      <RouterProvider router={router} />
    </QueryClientProvider>,
  );
  return { writes, router };
}

const file = (type = 'image/png') => new File(['x'], 'cartel', { type });
const fill = (label: RegExp, value: string) =>
  fireEvent.change(screen.getByLabelText(label), { target: { value } });

beforeEach(async () => {
  await i18n.changeLanguage('es');
  // jsdom no implementa las URL de vista previa.
  URL.createObjectURL = () => 'blob:preview';
  URL.revokeObjectURL = () => {};
});
afterEach(async () => {
  await i18n.changeLanguage('de');
});

describe('events list', () => {
  it('names untitled events by date and marks the ended ones', async () => {
    setup('/admin/events', {
      events: [
        adminEvent(),
        adminEvent({
          id: 2,
          titleDe: null,
          startsAt: '2026-01-16T18:00:00.000Z',
          endsAt: '2026-01-16T22:00:00.000Z',
        }),
      ],
    });
    const link = await screen.findByRole('link', {
      name: 'Editar Evento del viernes, 16 de enero de 2026',
    });
    const row = link.closest('tr')!;
    expect(within(row).getByText('Terminado')).toBeVisible();
    expect(within(row).queryByRole('button', { name: /^Ocultar/ })).toBeNull();
    expect(screen.getByRole('button', { name: 'Ocultar Noche Criolla' })).toBeVisible();
  });

  it('hides an event, and deletes only after confirming', async () => {
    const user = userEvent.setup();
    const { writes } = setup('/admin/events');
    await user.click(await screen.findByRole('button', { name: 'Ocultar Noche Criolla' }));
    expect(writes).toEqual([
      { method: 'PATCH', path: '/api/v1/admin/events/1', body: { status: 'hidden' } },
    ]);
    await user.click(screen.getByRole('button', { name: 'Borrar Noche Criolla' }));
    expect(writes).toHaveLength(1);
    const dialog = await screen.findByRole('alertdialog');
    await user.click(within(dialog).getByRole('button', { name: 'Borrar' }));
    expect(writes[1]).toMatchObject({ method: 'DELETE', path: '/api/v1/admin/events/1' });
  });

  it('empty state, and staff can only look', async () => {
    setup('/admin/events', { role: 'staff', events: [] });
    expect(await screen.findByText('Todavía no hay eventos.')).toBeVisible();
    expect(screen.queryByRole('link', { name: 'Nuevo evento' })).toBeNull();
  });
});

describe('event form', () => {
  it('asks for the image and the dates, nothing else', async () => {
    const { writes } = setup('/admin/events/new');
    await userEvent.click(await screen.findByRole('button', { name: 'Guardar' }));
    const summary = await screen.findByRole('alert');
    expect(
      within(summary)
        .getAllByRole('link')
        .map((l) => l.textContent),
    ).toEqual(['Imagen', 'Empieza el día', 'Hora de inicio', 'Termina el día', 'Hora de fin']);
    expect(writes).toEqual([]);
  });

  it('creates an event without texts, in restaurant time, and returns to the list', async () => {
    const { writes, router } = setup('/admin/events/new');
    await userEvent.upload(await screen.findByLabelText('Elegir foto'), file());
    // Al teclear, el navegador emite el año a medias.
    for (const year of ['0002', '0020', '0209', '2099']) {
      fill(/^Empieza el día/, `${year}-07-10`);
    }
    fireEvent.blur(screen.getByLabelText(/^Empieza el día/));
    expect(screen.getByLabelText(/^Termina el día/)).toHaveValue('2099-07-10');
    fill(/^Hora de inicio/, '19:15');
    fill(/^Hora de fin/, '23:00');
    await userEvent.click(screen.getByRole('button', { name: 'Guardar' }));
    await screen.findByRole('heading', { name: 'Eventos' });
    expect(router.state.location.pathname).toBe('/admin/events');
    expect(writes).toHaveLength(1);
    expect(writes[0]).toMatchObject({ method: 'POST', path: '/api/v1/admin/events' });
    expect(writes[0]?.body).toEqual({
      image: expect.any(File) as File,
      startsAt: '2099-07-10T17:15:00.000Z',
      endsAt: '2099-07-10T21:00:00.000Z',
      status: 'visible',
    });
  });

  it('rejects an end before the start and a file that is not an image', async () => {
    const { writes } = setup('/admin/events/1');
    fireEvent.change(await screen.findByLabelText('Cambiar foto'), {
      target: { files: [file('text/plain')] },
    });
    expect(await screen.findByText('Solo fotos en formato JPEG, PNG o WebP.')).toBeVisible();
    expect(screen.queryByRole('button', { name: 'Quitar foto' })).toBeNull();
    fill(/^Termina el día/, '2020-01-01');
    await userEvent.click(screen.getByRole('button', { name: 'Guardar' }));
    expect(
      (await screen.findAllByText(/El final debe ser posterior al inicio\./)).length,
    ).toBeGreaterThan(0);
    expect(writes).toEqual([]);
  });

  it('shows a server error on the field', async () => {
    setup('/admin/events/1', {
      write: () =>
        Response.json(
          { error: { code: 'VALIDATION_ERROR', details: { endsAt: ['validation.eventPast'] } } },
          { status: 400 },
        ),
    });
    await userEvent.click(await screen.findByRole('button', { name: 'Guardar' }));
    expect(await screen.findByLabelText(/^Termina el día/)).toHaveAccessibleDescription(
      'Esa fecha ya ha pasado.',
    );
  });

  it('unknown event', async () => {
    setup('/admin/events/99');
    expect(await screen.findByText('El evento no existe.')).toBeVisible();
  });
});
