import type { Dashboard } from '@pachamama/shared';
import { QueryClientProvider } from '@tanstack/react-query';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import i18n from '@/i18n';
import { createQueryClient } from '@/lib/query-client';
import { routes } from '@/router';

vi.mock('@/lib/auth-client', () => ({ authClient: { signOut: vi.fn(), signIn: {} } }));

const TODAY = '2027-03-23';
const reservation = (id: number, name: string, time = '19:30:00') => ({
  id,
  name,
  startsAt: `${TODAY}T${time}.000Z`,
  partySize: 4,
  comment: null as string | null,
  status: 'pending' as const,
  lang: 'es' as const,
});
const day = (date: string, extra: Partial<Dashboard['week'][number]> = {}) => ({
  date,
  confirmedPeople: 0,
  pendingPeople: 0,
  pendingCount: 0,
  closed: false,
  closureReason: null,
  events: [],
  ...extra,
});
const NONE = { total: 0, items: [] };
const EMPTY: Dashboard = {
  pending: { total: 0, next: [] },
  issues: { emailFailed: NONE, unclosed: NONE, unanswered: NONE },
  today: { arrivals: [], peak: null, capacity: 30 },
  week: [day(TODAY)],
  gaps: {
    menu: { withoutAllergens: 0, provisional: 0, withoutImage: 0, withoutEnglish: 0 },
    shop: { provisional: 0, withoutImage: 0, soldOut: 0 },
  },
};

type Reply = () => Response | Promise<Response>;
const ok =
  (data: unknown): Reply =>
  () =>
    Response.json({ data });

function setup(dashboard: Reply, { role = 'admin', more = {} as Record<string, Reply> } = {}) {
  const handlers: Record<string, Reply> = {
    '/api/v1/me': ok({ id: 'u1', name: 'Ana', email: 'ana@pachamama.test', role }),
    '/api/v1/admin/reservations/pending-count': ok({ count: 0 }),
    '/api/v1/opening-hours': ok({
      hours: [{ weekday: 2, opens: '13:00', closes: '22:00' }],
      closures: [],
    }),
    '/api/v1/admin/dashboard': dashboard,
    ...more,
  };
  vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
    const url = new URL(String(input), 'http://localhost');
    return handlers[url.pathname]?.() ?? new Response(null, { status: 404 });
  });
  const router = createMemoryRouter(routes, { initialEntries: ['/admin'] });
  const client = createQueryClient();
  render(
    <QueryClientProvider client={client}>
      <RouterProvider router={router} />
    </QueryClientProvider>,
  );
  return client;
}
const region = (name: string) => screen.findByRole('region', { name });

beforeEach(async () => {
  // Martes a las 17:40 en Berlín; solo se congela la fecha, los temporizadores siguen siendo reales.
  vi.useFakeTimers({ toFake: ['Date'], now: new Date(`${TODAY}T16:40:00Z`) });
  await i18n.changeLanguage('es');
});
afterEach(async () => {
  vi.useRealTimers();
  await i18n.changeLanguage('de');
});

describe('inicio del panel', () => {
  it('muestra un esqueleto mientras carga', async () => {
    setup(() => new Promise<Response>(() => {}));
    await screen.findByRole('heading', { name: 'Hola, Ana' });
    expect(
      screen.getAllByRole('status').some((el) => el.getAttribute('aria-busy') === 'true'),
    ).toBe(true);
  });

  it('si falla, avisa y permite reintentar', async () => {
    let fail = true;
    setup(() => (fail ? new Response(null, { status: 500 }) : ok(EMPTY)()));
    // La consulta reintenta una vez (con espera) antes de mostrar el error.
    await screen.findByRole('alert', {}, { timeout: 5000 });
    fail = false;
    await userEvent.click(screen.getByRole('button', { name: 'Reintentar' }));
    expect(await region('Todo al día')).toBeInTheDocument();
  });

  it('sin nada pendiente: todo al día, nadie por llegar y nada por completar', async () => {
    setup(ok(EMPTY));
    expect(await region('Todo al día')).toBeInTheDocument();
    expect(screen.getByText('Hoy no se espera a nadie más.')).toBeInTheDocument();
    expect(screen.getByText('La carta y la tienda están completas.')).toBeInTheDocument();
    expect(await screen.findByText('Abierto ahora · hasta las 22:00')).toBeInTheDocument();
    expect(screen.getByText('martes, 23 de marzo de 2027')).toBeInTheDocument();
  });

  it('lista las pendientes con su comentario, la ficha y el enlace a todas', async () => {
    const next = [{ ...reservation(7, 'Carlos Quispe'), comment: 'Cumpleaños' }];
    setup(ok({ ...EMPTY, pending: { total: 6, next } }));
    const queue = await region('6 reservas esperan respuesta');
    expect(within(queue).getByText('Hoy')).toBeInTheDocument();
    expect(within(queue).getByText('20:30')).toBeInTheDocument();
    expect(within(queue).getByText('Cumpleaños')).toBeInTheDocument();
    expect(within(queue).getByRole('link', { name: /Carlos Quispe/ })).toHaveAttribute(
      'href',
      '/admin/reservations/7',
    );
    expect(within(queue).getByRole('link', { name: 'Ver las 6 pendientes' })).toHaveAttribute(
      'href',
      '/admin/reservations?view=list&status=pending',
    );
  });

  it('al confirmar: diálogo con el mensaje, recarga el inicio y el foco va al título', async () => {
    let decided = false;
    const patch = vi.fn(() => {
      decided = true;
      return ok({ emailStatus: 'sent' })();
    });
    setup(
      () =>
        ok(
          decided ? EMPTY : { ...EMPTY, pending: { total: 1, next: [reservation(7, 'Carlos')] } },
        )(),
      {
        more: {
          '/api/v1/admin/reservations/7/message-preview': ok({
            subject: 'Su reserva',
            body: 'Hola Carlos',
            lang: 'es',
          }),
          '/api/v1/admin/reservations/7/status': patch,
        },
      },
    );
    await userEvent.click(
      await screen.findByRole('button', { name: 'Confirmar la reserva de Carlos' }),
    );
    const dialog = await screen.findByRole('dialog');
    expect(await within(dialog).findByDisplayValue('Hola Carlos')).toBeInTheDocument();
    expect(patch).not.toHaveBeenCalled();
    await userEvent.click(within(dialog).getByRole('button', { name: 'Enviar y confirmar' }));
    const heading = await screen.findByRole('heading', { name: 'Todo al día' });
    expect(patch).toHaveBeenCalledTimes(1);
    await vi.waitFor(() => expect(heading).toHaveFocus());
  });

  it('si otra persona ya la decidió (409), el foco va al título y no a la fila que desaparece', async () => {
    let decided = false;
    setup(
      () =>
        ok(
          decided ? EMPTY : { ...EMPTY, pending: { total: 1, next: [reservation(7, 'Carlos')] } },
        )(),
      {
        more: {
          '/api/v1/admin/reservations/7/message-preview': ok({
            subject: 'Su reserva',
            body: 'Hola Carlos',
            lang: 'es',
          }),
          '/api/v1/admin/reservations/7/status': () => {
            decided = true;
            return Response.json(
              { error: { code: 'INVALID_TRANSITION', message: 'x' } },
              { status: 409 },
            );
          },
        },
      },
    );
    await userEvent.click(
      await screen.findByRole('button', { name: 'Confirmar la reserva de Carlos' }),
    );
    const dialog = await screen.findByRole('dialog');
    await within(dialog).findByDisplayValue('Hola Carlos');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Enviar y confirmar' }));
    const heading = await screen.findByRole('heading', { name: 'Todo al día' });
    await vi.waitFor(() => expect(heading).toHaveFocus());
  });

  it('si deja de actualizarse, conserva los datos y avisa de su hora', async () => {
    let fail = false;
    const client = setup(() => (fail ? new Response(null, { status: 500 }) : ok(EMPTY)()));
    await region('Todo al día');
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    fail = true;
    vi.setSystemTime(new Date(`${TODAY}T16:50:00Z`));
    // Lo mismo que hace el sondeo cada minuto.
    void client.refetchQueries({ queryKey: ['admin', 'reservations', 'dashboard'] });
    expect(await screen.findByRole('alert', {}, { timeout: 5000 })).toHaveTextContent(
      'No se pudo actualizar. Estos datos son de las 17:40.',
    );
    expect(screen.getByRole('heading', { name: 'Todo al día' })).toBeInTheDocument();
    fail = false;
    await userEvent.click(screen.getByRole('button', { name: 'Reintentar' }));
    await vi.waitFor(() => expect(screen.queryByRole('alert')).not.toBeInTheDocument());
  });

  it('muestra solo los avisos que hay, con enlace a cada ficha y cuántos faltan', async () => {
    const unclosed = {
      total: 7,
      items: [{ id: 3, name: 'Rosa Medina', startsAt: '2027-03-22T13:00:00.000Z' }],
    };
    setup(ok({ ...EMPTY, issues: { ...EMPTY.issues, unclosed } }));
    const queue = await region('No hay reservas por responder');
    expect(
      within(queue).getByRole('heading', { name: '7 reservas pasadas sin cerrar' }),
    ).toBeInTheDocument();
    expect(within(queue).getByRole('link', { name: /14:00, Rosa Medina$/ })).toHaveAttribute(
      'href',
      '/admin/reservations/3',
    );
    expect(within(queue).getByText('y 6 más')).toBeInTheDocument();
    expect(within(queue).queryByText(/correo/)).not.toBeInTheDocument();
  });

  it('hoy: suma las llegadas y dice cuál es la hora más llena', async () => {
    const arrivals = [
      { ...reservation(1, 'Lena', '18:00:00'), status: 'confirmed' as const },
      { ...reservation(2, 'Jan'), partySize: 8 },
    ];
    const peak = { startsAt: `${TODAY}T19:30:00.000Z`, booked: 8 };
    setup(ok({ ...EMPTY, today: { arrivals, peak, capacity: 30 } }));
    const today = await region('Hoy, desde ahora');
    expect(within(today).getByText('2 reservas, 12 personas')).toBeInTheDocument();
    expect(within(today).getByText('Lo más lleno: 20:30, con 8 de 30 plazas.')).toBeInTheDocument();
    expect(within(today).getAllByText('Pendiente')).toHaveLength(1);
    expect(within(today).getByRole('link', { name: 'Ver el día' })).toHaveAttribute(
      'href',
      `/admin/reservations?day=${TODAY}`,
    );
  });

  it('semana: personas, pendientes, cierres con motivo y eventos', async () => {
    const week = [
      day(TODAY, { confirmedPeople: 10, pendingPeople: 4, pendingCount: 2 }),
      day('2027-03-24', {
        events: [{ id: 1, titleDe: 'Kreolischer Abend', titleEs: null, titleEn: null }],
      }),
      day('2027-03-25', {
        closed: true,
        closureReason: { de: 'Urlaub', es: 'Vacaciones', en: null },
      }),
    ];
    setup(ok({ ...EMPTY, week }));
    const rows = within(await region('Próximos 7 días')).getAllByRole('listitem');
    expect(rows[0]).toHaveTextContent('14 personas, 2 pendientes');
    expect(within(rows[1]!).getByText('Kreolischer Abend')).toHaveAttribute('lang', 'de');
    expect(rows[2]).toHaveTextContent('Cerrado: Vacaciones');
    expect(rows[2]).not.toHaveTextContent('personas');
  });

  it('por completar: solo lo que falta, enlazado a su listado filtrado', async () => {
    const gaps = {
      menu: { withoutAllergens: 17, provisional: 0, withoutImage: 0, withoutEnglish: 4 },
      shop: { provisional: 0, withoutImage: 3, soldOut: 0 },
    };
    setup(ok({ ...EMPTY, gaps }));
    const items = within(await region('Por completar en la web')).getAllByRole('listitem');
    expect(items.map((li) => within(li).getByRole('link').getAttribute('href'))).toEqual([
      '/admin/menu/dishes?withoutAllergens=true',
      '/admin/menu/dishes?withoutEnglish=true',
      '/admin/shop?state=withoutImage',
    ]);
    expect(items[0]).toHaveTextContent('Platos sin alérgenos indicados17');
  });

  it('el personal no ve los accesos que son solo de admin', async () => {
    setup(ok(EMPTY), { role: 'staff' });
    await region('Todo al día');
    expect(screen.queryByRole('link', { name: 'Nuevo plato' })).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Añadir cierre' })).not.toBeInTheDocument();
    expect(screen.getAllByRole('link', { name: /Carta en PDF/ })[0]).toHaveAttribute(
      'href',
      '/api/v1/menu/pdf?lang=es',
    );
  });

  it('el admin tiene accesos a plato, evento y cierre', async () => {
    setup(ok(EMPTY));
    expect(await screen.findByRole('link', { name: 'Nuevo plato' })).toHaveAttribute(
      'href',
      '/admin/menu/dishes/new',
    );
    expect(screen.getByRole('link', { name: 'Nuevo evento' })).toHaveAttribute(
      'href',
      '/admin/events/new',
    );
    expect(screen.getByRole('link', { name: 'Añadir cierre' })).toHaveAttribute(
      'href',
      '/admin/reservations/settings?tab=closures',
    );
  });
});
