import { QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import i18n from '@/i18n';
import { formatDateLabel, localIsoDate } from '@/features/reservations/dates';
import { createQueryClient } from '@/lib/query-client';
import { routes } from '@/router';
import { pageResponse } from '@/test/page-response';

const { toastError, toastSuccess, toastWarning } = vi.hoisted(() => ({
  toastError: vi.fn(),
  toastSuccess: vi.fn(),
  toastWarning: vi.fn(),
}));
vi.mock('sonner', () => ({
  toast: { error: toastError, success: toastSuccess, warning: toastWarning },
  Toaster: () => null,
}));

const USER = { id: 'u', name: 'U', email: 'u@x.test', role: 'staff' };

const reservation = (id: number, extra: Record<string, unknown> = {}) => ({
  id,
  publicId: `pub-${id}`,
  startsAt: '2026-11-25T17:30:00.000Z', // 18:30 en Berlín
  partySize: 4,
  name: 'Anna Beispiel',
  phone: '+49 30 123456',
  email: 'anna@example.test',
  comment: 'Cumpleaños',
  lang: 'de',
  status: 'pending',
  decidedAt: null,
  lastEmailFailed: false,
  ...extra,
});

const SETTINGS = {
  slotMinutes: 30,
  lastSlotBeforeCloseMinutes: 60,
  partyMin: 1,
  partyMax: 10,
  capacityPerSlot: 10,
  minLeadMinutes: 120,
  maxAdvanceDays: 60,
  sameDayOnline: false,
};
// Abierto de martes a domingo, de 18:00 a 20:00: franjas 18:00, 18:30 y 19:00.
const HOURS = [2, 3, 4, 5, 6, 0].map((weekday) => ({ weekday, opens: '18:00', closes: '20:00' }));

const event = (id: number, extra: Record<string, unknown> = {}) => ({
  id,
  fromStatus: null,
  toStatus: 'pending',
  actorName: null,
  message: null,
  subject: null,
  emailStatus: null,
  createdAt: '2026-11-20T10:00:00.000Z',
  ...extra,
});

interface Options {
  path: string;
  list?: unknown[];
  detail?: Record<string, unknown>;
  pending?: number;
  settingsFail?: boolean;
  /** Runs when a decision is sent and makes it answer 409, as if somebody else had decided. */
  onConflict?: () => void;
}

function setup({ path, list = [], detail, pending = 0, settingsFail, onConflict }: Options) {
  const requests: string[] = [];
  const writes: { method: string; path: string; body?: unknown }[] = [];
  vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
    const url = new URL(String(input), 'http://localhost');
    requests.push(url.pathname + url.search);
    if (url.pathname === '/api/v1/me') return Response.json({ data: USER });
    if (init?.method) {
      writes.push({
        method: init.method,
        path: url.pathname,
        body: init.body ? JSON.parse(String(init.body)) : undefined,
      });
      if (onConflict) {
        onConflict();
        return Response.json({ error: { code: 'CONFLICT', message: 'x' } }, { status: 409 });
      }
      return Response.json({ data: { reservation: {}, emailStatus: 'sent' } });
    }
    if (url.pathname === '/api/v1/admin/reservations/pending-count') {
      return Response.json({ data: { count: pending } });
    }
    if (url.pathname === '/api/v1/admin/reservation-settings/hours') {
      return Response.json({ data: { hours: HOURS, hoursConfirmed: true } });
    }
    if (url.pathname === '/api/v1/admin/reservation-settings/closures') {
      return Response.json({ data: [{ id: 1, from: '2026-11-27', to: '2026-11-27' }] });
    }
    if (url.pathname === '/api/v1/admin/reservation-settings/settings') {
      return settingsFail ? new Response(null, { status: 500 }) : Response.json({ data: SETTINGS });
    }
    if (url.pathname === '/api/v1/admin/reservations') return pageResponse(url, list);
    if (url.pathname === '/api/v1/admin/reservations/1' && detail) {
      return Response.json({ data: detail });
    }
    if (url.pathname.endsWith('/message-preview')) {
      return Response.json({ data: { subject: 'Betreff', body: 'Text', lang: 'de' } });
    }
    return new Response(null, { status: 404 });
  });
  const router = createMemoryRouter(routes, { initialEntries: [path] });
  render(
    <QueryClientProvider client={createQueryClient()}>
      <RouterProvider router={router} />
    </QueryClientProvider>,
  );
  return { requests, writes, router };
}

const detailOf = (status: string, events: unknown[] = [event(1)]) => ({
  ...reservation(1, { status }),
  events,
});

beforeEach(async () => {
  await i18n.changeLanguage('es');
});
afterEach(async () => {
  await i18n.changeLanguage('de');
  vi.clearAllMocks();
});

describe('ReservationCalendar', () => {
  // 25 de noviembre de 2026: miércoles. Las reservas de prueba son a las 18:30.
  const PATH = '/admin/reservations?day=2026-11-25';
  const slot = async (time: string) => {
    const item = (await screen.findByText(time)).closest('li');
    if (!item) throw new Error('slot not found');
    return within(item);
  };

  it('is the default view, on today', async () => {
    const { requests, router } = setup({ path: '/admin/reservations' });
    const today = formatDateLabel(localIsoDate(new Date()), 'es');
    // Margen amplio: el primer test del archivo también carga la página (import diferido).
    expect(
      await screen.findByRole('heading', { name: today }, { timeout: 10_000 }),
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Calendario' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    expect(screen.getByRole('button', { name: new RegExp(`^Hoy, ${today}`) })).toBeInTheDocument();
    expect(requests.some((r) => /reservations\?from=[\d-]+&to=[\d-]+$/.test(r))).toBe(true);
    expect(router.state.location.search).toBe('');
  }, 15_000);

  it('asks for whole weeks and sums up each day', async () => {
    const { requests } = setup({
      path: PATH,
      list: [
        reservation(1),
        reservation(2, { name: 'Ben', status: 'confirmed', partySize: 5 }),
        reservation(3, { name: 'Eva', status: 'cancelled', partySize: 8 }),
      ],
    });
    expect(
      await screen.findByRole('button', {
        name: /25 de noviembre de 2026, 2 reservas, 9 personas, 1 pendiente, franja más llena: 9 de 10 plazas$/,
      }),
    ).toBeInTheDocument();
    expect(requests).toContain('/api/v1/admin/reservations?from=2026-10-26&to=2026-12-06');
    expect(screen.getByText('2 reservas en noviembre de 2026')).toBeInTheDocument();
    // Lunes de descanso y cierre programado.
    expect(screen.getByRole('button', { name: /23 de noviembre.*Cerrado$/ })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /27 de noviembre.*Cerrado$/ })).toBeInTheDocument();
  });

  it('shows the chosen day slot by slot with its occupancy', async () => {
    const { router } = setup({
      path: '/admin/reservations?day=2026-11-24',
      list: [reservation(1)],
    });
    await userEvent.click(
      await screen.findByRole('button', { name: /25 de noviembre.*1 reserva/ }),
    );
    expect(router.state.location.search).toBe('?day=2026-11-25');
    expect((await slot('18:00')).getByText('Libre')).toBeInTheDocument();
    const busy = await slot('18:30');
    expect(busy.getByText('4 de 10 plazas ocupadas')).toBeInTheDocument();
    expect(busy.getByRole('link', { name: 'Ver reserva de Anna Beispiel' })).toBeInTheDocument();
  });

  it('keeps the real occupancy when a filter hides reservations', async () => {
    setup({ path: `${PATH}&status=confirmed`, list: [reservation(1, { partySize: 10 })] });
    const full = await slot('18:30');
    expect(full.getByText('Sin coincidencias')).toBeInTheDocument();
    expect(full.getByText('Completo')).toBeInTheDocument();
    expect(screen.queryByText('Anna Beispiel')).not.toBeInTheDocument();
  });

  it('shows reservations left on a closed day', async () => {
    setup({
      path: '/admin/reservations?day=2026-11-27',
      list: [reservation(1, { startsAt: '2026-11-27T17:30:00.000Z' })],
    });
    expect(await screen.findByText('El restaurante está cerrado este día.')).toBeInTheDocument();
    expect(screen.getByText('Anna Beispiel')).toBeInTheDocument();
  });

  it('confirms from the day and leaves the focus on it', async () => {
    const list = [reservation(1)];
    const { writes } = setup({ path: PATH, list });
    await userEvent.click(
      await screen.findByRole('button', { name: 'Confirmar la reserva de Anna Beispiel' }),
    );
    const dialog = await screen.findByRole('dialog');
    await within(dialog).findByLabelText('Mensaje al cliente');
    list[0] = reservation(1, { status: 'confirmed' });
    await userEvent.click(within(dialog).getByRole('button', { name: 'Enviar y confirmar' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(writes[0]).toMatchObject({
      method: 'PATCH',
      path: '/api/v1/admin/reservations/1/status',
      body: { status: 'confirmed' },
    });
    expect(screen.queryByRole('button', { name: /^Confirmar la reserva/ })).not.toBeInTheDocument();
    await waitFor(() =>
      expect(screen.getByRole('heading', { name: /25 de noviembre/ })).toHaveFocus(),
    );
  });

  it('moves the focus to the day when somebody else already decided', async () => {
    const list = [reservation(1)];
    setup({
      path: PATH,
      list,
      onConflict: () => (list[0] = reservation(1, { status: 'confirmed' })),
    });
    await userEvent.click(
      await screen.findByRole('button', { name: 'Confirmar la reserva de Anna Beispiel' }),
    );
    const dialog = await screen.findByRole('dialog');
    await within(dialog).findByLabelText('Mensaje al cliente');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Enviar y confirmar' }));
    await waitFor(() =>
      expect(
        screen.queryByRole('button', { name: /^Confirmar la reserva/ }),
      ).not.toBeInTheDocument(),
    );
    await waitFor(() =>
      expect(screen.getByRole('heading', { name: /25 de noviembre/ })).toHaveFocus(),
    );
  });

  it('shows the comment next to the WhatsApp icon', async () => {
    setup({ path: PATH, list: [reservation(1, { comment: 'Bitte kein WhatsApp' })] });
    expect((await slot('18:30')).getByText('Bitte kein WhatsApp')).toBeInTheDocument();
  });

  it('moves by month, week and keyboard, keeping the focus', async () => {
    const { router } = setup({ path: PATH });
    await userEvent.click(await screen.findByRole('button', { name: 'Semana siguiente' }));
    expect(router.state.location.search).toBe('?day=2026-12-02');
    await userEvent.click(screen.getByRole('button', { name: 'Mes anterior' }));
    expect(router.state.location.search).toBe('?day=2026-11-01');

    const day = await screen.findByRole('button', { name: /25 de noviembre/ });
    await userEvent.click(day);
    expect(screen.getByRole('button', { name: /25 de noviembre/ })).toHaveFocus();
    await userEvent.keyboard('{ArrowRight}{Enter}');
    expect(router.state.location.search).toBe('?day=2026-11-26');
    expect(screen.getByRole('button', { name: /26 de noviembre/ })).toHaveFocus();
  });

  it('keeps status and search when switching to the list', async () => {
    const { router } = setup({
      path: `${PATH}&status=pending`,
      list: [reservation(1), reservation(2, { name: 'Ben', email: 'b@example.test' })],
    });
    await userEvent.type(await screen.findByLabelText('Buscar'), 'ben');
    expect(screen.queryByLabelText('Desde')).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Lista' }));
    expect(await screen.findByRole('row', { name: /Ben/ })).toBeInTheDocument();
    expect(screen.queryByRole('row', { name: /Anna/ })).not.toBeInTheDocument();
    expect(router.state.location.search).toBe('?day=2026-11-25&status=pending&view=list');
  });

  it('offers a retry when the opening hours or limits cannot be loaded', async () => {
    setup({ path: PATH, settingsFail: true });
    expect(await screen.findByRole('alert', {}, { timeout: 8000 })).toBeInTheDocument();
  }, 10_000);
});

describe('ReservationsPage', () => {
  it('lists from today on by default, with date and time in Berlin', async () => {
    const { requests } = setup({
      path: '/admin/reservations?view=list',
      list: [reservation(1), reservation(2, { name: 'Ben', lastEmailFailed: true })],
    });

    const today = localIsoDate(new Date());
    expect(
      await screen.findByRole('link', { name: 'Ver reserva de Anna Beispiel' }),
    ).toHaveAttribute('href', '/admin/reservations/1');
    expect(requests).toContain(`/api/v1/admin/reservations?from=${today}&page=1&limit=10`);
    const rowAnna = screen.getByRole('row', { name: /Anna Beispiel/ });
    expect(within(rowAnna).getByText(/25 nov/)).toBeInTheDocument();
    expect(within(rowAnna).getByText('+49 30 123456')).toBeInTheDocument();
    expect(within(rowAnna).getByRole('link', { name: /WhatsApp/ })).toHaveAttribute(
      'href',
      'https://wa.me/4930123456',
    );
    expect(within(rowAnna).getByText('Cumpleaños')).toBeInTheDocument();
    expect(within(rowAnna).getByText('18:30')).toBeInTheDocument();
    expect(within(rowAnna).getByText('Pendiente')).toBeInTheDocument();
    expect(
      within(screen.getByRole('row', { name: /Ben/ })).getByText('Error al enviar el correo'),
    ).toBeInTheDocument();
  });

  it('keeps the table visible when there is nothing to show', async () => {
    setup({ path: '/admin/reservations?view=list' });
    expect(await screen.findByText('No hay reservas en este periodo.')).toBeInTheDocument();
    expect(screen.getByRole('columnheader', { name: 'Fecha' })).toBeInTheDocument();
  });

  it('keeps the period and the status in the URL and clears them', async () => {
    const { requests, router } = setup({
      path: '/admin/reservations?view=list&from=2026-11-25&to=2026-11-26',
    });
    await screen.findByRole('table');
    await userEvent.selectOptions(screen.getByLabelText('Estado'), 'confirmed');
    await waitFor(() =>
      expect(requests).toContain(
        '/api/v1/admin/reservations?from=2026-11-25&to=2026-11-26&status=confirmed&page=1&limit=10',
      ),
    );

    await userEvent.click(screen.getByRole('button', { name: 'Hoy' }));
    const today = localIsoDate(new Date());
    await waitFor(() =>
      expect(router.state.location.search).toBe(
        `?view=list&from=${today}&to=${today}&status=confirmed`,
      ),
    );
    expect(screen.getByRole('button', { name: 'Hoy' })).toHaveAttribute('aria-pressed', 'true');

    await userEvent.click(screen.getByRole('button', { name: 'Quitar filtros' }));
    await waitFor(() => expect(router.state.location.search).toBe('?view=list'));
  });

  it('searches by name (without accents) and phone, never sending the text', async () => {
    const { requests, router } = setup({
      path: '/admin/reservations?view=list',
      list: [
        reservation(1),
        reservation(2, { name: 'José Pérez', phone: '+49 421 999', email: 'jp@example.test' }),
      ],
    });
    const search = await screen.findByLabelText('Buscar');
    await screen.findByText('2 reservas');

    await userEvent.type(search, 'perez');
    expect(await screen.findByText('1 reserva')).toBeInTheDocument();
    expect(screen.getByRole('row', { name: /José Pérez/ })).toBeInTheDocument();
    expect(screen.queryByRole('row', { name: /Anna Beispiel/ })).not.toBeInTheDocument();

    await userEvent.clear(search);
    await userEvent.type(search, '30 1234');
    expect(screen.getByRole('row', { name: /Anna Beispiel/ })).toBeInTheDocument();
    expect(screen.getByText('1 reserva')).toBeInTheDocument();

    await userEvent.type(search, 'x');
    expect(screen.getByText('Ninguna reserva coincide con los filtros.')).toBeInTheDocument();
    expect(router.state.location.search).toBe('?view=list');
    expect(requests.join()).not.toMatch(/perez|1234/);
  });

  it('keeps a year that is still being typed, without asking for it', async () => {
    const { requests } = setup({ path: '/admin/reservations?view=list' });
    const to = await screen.findByLabelText('Hasta');
    fireEvent.change(to, { target: { value: '0002-11-25' } });
    expect(to).toHaveValue('0002-11-25');
    fireEvent.change(to, { target: { value: '2099-11-25' } });
    expect(to).toHaveValue('2099-11-25');
    expect(requests.join()).not.toContain('0002');
  });

  it('shows no phone link once a reservation is anonymised', async () => {
    setup({
      path: '/admin/reservations?view=list',
      list: [reservation(1, { phone: '', comment: null })],
    });
    const row = await screen.findByRole('row', { name: /Anna Beispiel/ });
    expect(within(row).getByText('—')).toBeInTheDocument();
    expect(within(row).getAllByRole('link')).toHaveLength(1);
  });

  it('explains an invalid period instead of asking the API', async () => {
    const { requests } = setup({
      path: '/admin/reservations?view=list&from=2026-11-25&to=2026-11-20',
    });
    expect(await screen.findByRole('alert')).toHaveTextContent('no puede ser anterior');
    expect(requests.filter((r) => r.startsWith('/api/v1/admin/reservations?'))).toEqual([]);
  });

  it('loads one page at a time, but searches the whole period', async () => {
    const list = Array.from({ length: 11 }, (_, i) =>
      reservation(i + 1, { name: `Gast ${i + 1}` }),
    );
    const { requests, router } = setup({ path: '/admin/reservations?view=list', list });
    await screen.findByText('11 reservas');
    expect(screen.queryByText('Gast 11')).not.toBeInTheDocument();
    await userEvent.type(screen.getByLabelText('Buscar'), 'gast 11');
    expect(await screen.findByText('Gast 11')).toBeInTheDocument();
    expect(requests.at(-1)).toMatch(/reservations\?from=[\d-]+$/);

    await userEvent.clear(screen.getByLabelText('Buscar'));
    await userEvent.click(await screen.findByRole('button', { name: 'Siguiente' }));
    expect(await screen.findByText('Gast 11')).toBeInTheDocument();
    expect(requests.at(-1)).toMatch(/&page=2&limit=10$/);
    expect(router.state.location.search).toBe('?view=list&page=2');
  });

  it('comes back from a reservation with the same filters', async () => {
    const { router } = setup({
      path: '/admin/reservations?view=list&status=pending',
      list: [reservation(1)],
      detail: detailOf('pending'),
    });
    await userEvent.click(await screen.findByRole('link', { name: /^Ver reserva/ }));
    await userEvent.click(await screen.findByRole('link', { name: 'Volver a las reservas' }));
    await screen.findByRole('table');
    expect(router.state.location.search).toBe('?view=list&status=pending');
  });

  it('shows the pending count in the sidebar with an accessible label', async () => {
    setup({ path: '/admin/reservations?view=list', pending: 3 });
    expect(await screen.findByText('3 pendientes')).toBeInTheDocument();
  });

  it('hides the badge when nothing is pending', async () => {
    const { requests } = setup({ path: '/admin/reservations?view=list', pending: 0 });
    await screen.findByText('No hay reservas en este periodo.');
    await waitFor(() => expect(requests).toContain('/api/v1/admin/reservations/pending-count'));
    expect(screen.queryByText(/pendientes$/)).not.toBeInTheDocument();
  });
});

describe('ReservationDetailPage', () => {
  it('shows contact links, comment, language and history', async () => {
    setup({
      path: '/admin/reservations/1',
      detail: detailOf('confirmed', [
        event(1),
        event(2, {
          fromStatus: 'pending',
          toStatus: 'confirmed',
          actorName: 'Ana Admin',
          message: 'Hasta pronto',
          subject: 'Asunto enviado',
          emailStatus: 'sent',
        }),
      ]),
    });

    expect(await screen.findByRole('link', { name: 'anna@example.test' })).toHaveAttribute(
      'href',
      'mailto:anna@example.test',
    );
    expect(screen.getByRole('link', { name: '+49 30 123456' })).toHaveAttribute(
      'href',
      'tel:+4930123456',
    );
    expect(
      screen.getByRole('link', { name: /^Escribir a Anna Beispiel por WhatsApp/ }),
    ).toHaveAttribute('href', 'https://wa.me/4930123456');
    expect(screen.getByText('Cumpleaños')).toBeInTheDocument();
    expect(screen.getByText('Ana Admin')).toBeInTheDocument();
    expect(screen.getByText('Hasta pronto')).toBeInTheDocument();
    expect(screen.getByText(/Asunto enviado/)).toBeInTheDocument();
    expect(screen.getByText('Correo enviado')).toBeInTheDocument();
  });

  it('only offers the transitions allowed from the current status', async () => {
    setup({ path: '/admin/reservations/1', detail: detailOf('confirmed') });
    await screen.findByRole('heading', { name: /Anna Beispiel/ });

    expect(screen.getByRole('button', { name: 'Marcar como completada' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Marcar como no presentada' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Cancelar reserva' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Confirmar' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Rechazar' })).not.toBeInTheDocument();
  });

  it('offers no actions for a final status', async () => {
    setup({ path: '/admin/reservations/1', detail: detailOf('rejected') });
    await screen.findByRole('heading', { name: /Anna Beispiel/ });
    expect(screen.queryByRole('button', { name: /Confirmar|Rechazar|Cancelar|Marcar/ })).toBeNull();
  });

  it('marks a no-show after a simple confirmation, without an email', async () => {
    const { writes } = setup({ path: '/admin/reservations/1', detail: detailOf('confirmed') });
    await userEvent.click(await screen.findByRole('button', { name: 'Marcar como no presentada' }));
    const dialog = await screen.findByRole('alertdialog');
    await userEvent.click(
      within(dialog).getByRole('button', { name: 'Marcar como no presentada' }),
    );

    await waitFor(() => expect(writes).toHaveLength(1));
    expect(writes[0]).toMatchObject({
      method: 'PATCH',
      path: '/api/v1/admin/reservations/1/status',
      body: { status: 'no_show' },
    });
  });

  it('opens the editable message dialog to confirm', async () => {
    setup({ path: '/admin/reservations/1', detail: detailOf('pending') });
    await userEvent.click(await screen.findByRole('button', { name: 'Confirmar' }));
    expect(await screen.findByLabelText('Mensaje al cliente')).toHaveValue('Text');
  });

  it('warns about a failed email and resends it', async () => {
    const { writes } = setup({
      path: '/admin/reservations/1',
      detail: detailOf('confirmed', [
        event(1),
        event(2, { fromStatus: 'pending', toStatus: 'confirmed', emailStatus: 'failed' }),
      ]),
    });

    expect(await screen.findByRole('alert')).toHaveTextContent('No se pudo enviar el correo');
    await userEvent.click(screen.getByRole('button', { name: 'Reenviar correo' }));

    await waitFor(() => expect(writes).toHaveLength(1));
    expect(writes[0]).toMatchObject({
      method: 'POST',
      path: '/api/v1/admin/reservations/1/resend-email',
    });
  });

  it('shows no banner when the last decision email was sent', async () => {
    setup({
      path: '/admin/reservations/1',
      detail: detailOf('confirmed', [
        event(1),
        event(2, { fromStatus: 'pending', toStatus: 'confirmed', emailStatus: 'sent' }),
      ]),
    });
    await screen.findByRole('heading', { name: /Anna Beispiel/ });
    expect(screen.queryByText('No se pudo enviar el correo')).not.toBeInTheDocument();
  });

  it('shows a not-found message for an unknown reservation', async () => {
    setup({ path: '/admin/reservations/99' });
    expect(await screen.findByText('No se encontró la reserva.')).toBeInTheDocument();
  });
});
