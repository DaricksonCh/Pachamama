import { type Dashboard, dashboardSchema, toUtc } from '@pachamama/shared';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../../app';
import { db } from '../../db/database';
import type { ReservationStatus } from '../../db/types';
import { ADMIN, loginCookie, seedStaffUsers, STAFF } from '../../test/auth-helpers';
import {
  resetEventTables,
  resetMenuTables,
  resetReservationConfig,
  resetReservationTables,
  resetShopTables,
} from '../../test/db-helpers';
import { createEventsRepository } from '../events/events.repository';
import { createMenuRepository } from '../menu/menu.repository';
import { createSettingsRepository } from '../reservations/settings.repository';
import { createShopRepository } from '../shop/shop.repository';
import { createDashboardRepository } from './dashboard.repository';
import { createDashboardService } from './dashboard.service';

const app = createApp();
const URL = '/api/v1/admin/dashboard';
const menuRepo = createMenuRepository(db);
const shopRepo = createShopRepository(db);
const service = createDashboardService({
  dashboard: createDashboardRepository(db),
  settings: createSettingsRepository(db),
  events: createEventsRepository(db),
  menu: menuRepo,
  shop: shopRepo,
});

/** Tuesday (open 13:00–22:00). */
const TODAY = '2027-03-23';
const NOW = toUtc(TODAY, '17:40');
const at = (time: string, date = TODAY) => toUtc(date, time);
const overview = (now = NOW) => service.overview(now);
const ids = (items: { id: number }[]) => items.map((i) => i.id);

async function seed(startsAt: Date, status: ReservationStatus = 'confirmed', extra: object = {}) {
  const { insertId } = await db
    .insertInto('reservations')
    .values({
      publicId: crypto.randomUUID(),
      startsAt,
      partySize: 2,
      name: 'Ana Pérez',
      email: 'ana@example.com',
      phone: '+49 30 1',
      lang: 'es',
      status,
      ...extra,
    })
    .executeTakeFirstOrThrow();
  return Number(insertId);
}
const emailEvent = (reservationId: number, emailStatus: 'sent' | 'failed' | null) =>
  db
    .insertInto('reservationEvents')
    .values({ reservationId, fromStatus: 'pending', toStatus: 'confirmed', emailStatus })
    .execute();

async function resetAll() {
  await resetReservationTables();
  await resetReservationConfig();
  await resetEventTables();
  await resetMenuTables();
  await resetShopTables();
}
beforeEach(resetAll);
afterAll(resetAll);

describe('GET /admin/dashboard', () => {
  let cookies: Record<'admin' | 'staff', string>;
  beforeAll(async () => {
    await seedStaffUsers();
    cookies = {
      admin: await loginCookie(app, ADMIN.email, ADMIN.password),
      staff: await loginCookie(app, STAFF.email, STAFF.password),
    };
  });

  it('sin sesión → 401', async () => {
    expect((await request(app).get(URL)).status).toBe(401);
  });

  it.each(['admin', 'staff'] as const)('%s lo lee, con el formato del schema', async (role) => {
    await seed(new Date(Date.now() + 3_600_000), 'pending', { comment: 'Alergia' });
    const res = await request(app).get(URL).set('Cookie', cookies[role]);
    expect(res.status).toBe(200);
    expect(res.headers['cache-control']).toBe('no-store');
    expect(dashboardSchema.parse(res.body.data)).toEqual(res.body.data);
    expect(res.body.data.pending.total).toBe(1);
  });

  it('no envía el email ni el teléfono del cliente', async () => {
    await seed(new Date(Date.now() + 3_600_000), 'pending');
    const res = await request(app).get(URL).set('Cookie', cookies.admin);
    expect(res.text).toContain('Ana Pérez');
    expect(res.text).not.toContain('ana@example.com');
    expect(res.text).not.toContain('+49 30 1');
  });
});

describe('reservas', () => {
  it('sin datos: todo vacío', async () => {
    const data = await overview();
    const none = { total: 0, items: [] };
    expect(data.pending).toEqual({ total: 0, next: [] });
    expect(data.issues).toEqual({ emailFailed: none, unclosed: none, unanswered: none });
    expect(data.today).toEqual({ arrivals: [], peak: null, capacity: 30 });
    expect(data.gaps).toEqual({
      menu: { withoutAllergens: 0, provisional: 0, withoutImage: 0, withoutEnglish: 0 },
      shop: { provisional: 0, withoutImage: 0, soldOut: 0 },
    });
  });

  it('pendientes: las cuatro más próximas y el total; las pasadas van aparte', async () => {
    const past = await seed(at('13:00'), 'pending');
    const later = await seed(at('19:00', '2027-03-28'), 'pending');
    const next = [];
    for (const time of ['18:00', '18:30', '19:00', '19:30']) {
      next.push(await seed(at(time), 'pending'));
    }
    const { pending, issues } = await overview();
    expect(pending.total).toBe(5);
    expect(ids(pending.next)).toEqual(next);
    expect(ids(pending.next)).not.toContain(later);
    expect(ids(issues.unanswered.items)).toEqual([past]);
  });

  it('sin cerrar: solo confirmadas de hace más de dos horas y sin anonimizar', async () => {
    const old = await seed(at('14:00'));
    await seed(at('16:00')); // aún pueden estar en la mesa
    await seed(at('13:00'), 'completed');
    await seed(at('13:00', '2026-10-01'), 'confirmed', { anonymizedAt: NOW });
    expect((await overview()).issues.unclosed).toMatchObject({ total: 1, items: [{ id: old }] });
  });

  it('avisos: cuenta todos pero solo envía los cinco más recientes', async () => {
    for (let day = 10; day <= 16; day++) await seed(at('19:00', `2027-03-${day}`));
    const { unclosed } = (await overview()).issues;
    expect(unclosed.total).toBe(7);
    expect(unclosed.items).toHaveLength(5);
    expect(unclosed.items[0]?.startsAt).toBe(at('19:00', '2027-03-16').toISOString());
  });

  it('correo fallido: cuenta el último intento y desde hoy', async () => {
    const failed = await seed(at('19:00'));
    await emailEvent(failed, 'sent');
    await emailEvent(failed, 'failed');
    await emailEvent(failed, null); // un cambio sin correo no lo arregla
    const resent = await seed(at('19:00'));
    await emailEvent(resent, 'failed');
    await emailEvent(resent, 'sent');
    await emailEvent(await seed(at('19:00', '2027-03-22'), 'completed'), 'failed');
    expect(ids((await overview()).issues.emailFailed.items)).toEqual([failed]);
  });

  it('hoy: llegadas desde hace media hora, sin canceladas, y la franja más llena', async () => {
    await seed(at('17:00'));
    const late = await seed(at('17:30'));
    const a = await seed(at('19:30'), 'confirmed', { partySize: 6 });
    const b = await seed(at('19:30'), 'pending', { partySize: 8, comment: 'Cumpleaños' });
    const c = await seed(at('20:00'), 'confirmed', { partySize: 10 });
    await seed(at('20:00'), 'cancelled', { partySize: 9 });
    await seed(at('13:00', '2027-03-24'));
    const { today } = await overview();
    expect(ids(today.arrivals)).toEqual([late, a, b, c]);
    expect(today.arrivals[2]).toMatchObject({ comment: 'Cumpleaños', status: 'pending' });
    expect(today.peak).toEqual({ startsAt: at('19:30').toISOString(), booked: 14 });
  });
});

describe('próximos siete días', () => {
  const day = (data: Dashboard, date: string) => data.week.find((d) => d.date === date);

  it('suma personas por día de Berlín, también al cambiar la hora', async () => {
    await seed(at('13:00'), 'completed', { partySize: 3 });
    await seed(at('19:00'), 'pending', { partySize: 4 });
    await seed(at('19:00'), 'no_show', { partySize: 9 });
    // Domingo del cambio de hora (28.03.2027), casi a medianoche.
    await seed(at('23:30', '2027-03-28'), 'confirmed', { partySize: 5 });
    await seed(at('00:00', '2027-03-30'), 'confirmed', { partySize: 7 });
    const data = await overview();
    expect(data.week.map((d) => d.date)).toEqual(
      [23, 24, 25, 26, 27, 28, 29].map((d) => `2027-03-${d}`),
    );
    expect(day(data, TODAY)).toMatchObject({
      confirmedPeople: 3,
      pendingPeople: 4,
      pendingCount: 1,
    });
    expect(day(data, '2027-03-28')?.confirmedPeople).toBe(5);
    expect(day(data, '2027-03-29')?.confirmedPeople).toBe(0);
  });

  it('justo después de medianoche en Berlín ya es el día nuevo', async () => {
    expect((await overview(at('00:10'))).week[0]?.date).toBe(TODAY);
    expect((await overview(at('23:50', '2027-03-22'))).week[0]?.date).toBe('2027-03-22');
  });

  it('marca el día de descanso, los cierres con su motivo y los eventos visibles', async () => {
    await db
      .insertInto('closures')
      .values({
        fromDate: new Date('2027-03-26T00:00:00Z'),
        toDate: new Date('2027-03-27T00:00:00Z'),
        reasonEs: 'Viernes Santo',
      })
      .execute();
    const event = {
      startsOn: new Date('2027-03-24T00:00:00Z'),
      endsOn: new Date('2027-03-25T00:00:00Z'),
      imageKey: 'x',
      imageWidth: 1,
      imageHeight: 1,
    };
    await db
      .insertInto('events')
      .values([
        { ...event, titleEs: 'Noche criolla', status: 'visible' },
        { ...event, titleEs: 'Oculto', status: 'hidden' },
      ])
      .execute();
    const data = await overview();
    expect(data.week.map((d) => d.closed)).toEqual([false, false, false, true, true, false, true]);
    expect(day(data, '2027-03-27')?.closureReason).toEqual({
      de: null,
      es: 'Viernes Santo',
      en: null,
    });
    expect(day(data, '2027-03-29')?.closureReason).toBeNull();
    expect(data.week.map((d) => d.events.length)).toEqual([0, 1, 1, 0, 0, 0, 0]);
    expect(day(data, '2027-03-24')?.events[0]?.titleEs).toBe('Noche criolla');
  });
});

describe('por completar', () => {
  it('cada cifra coincide con el listado que abre', async () => {
    const names = { nameDe: 'X', nameEs: 'X' };
    const category = await db.insertInto('menuCategories').values(names).executeTakeFirstOrThrow();
    const dish = { ...names, categoryId: Number(category.insertId), price: '9.00' };
    await db
      .insertInto('dishes')
      .values([
        { ...dish, allergens: 'A', nameEn: 'X', imageKey: 'k' },
        { ...dish, isProvisional: true, nameEn: 'X' },
        { ...dish, status: 'hidden', allergens: 'A,G', imageKey: 'k' },
        { ...dish, status: 'archived', isProvisional: true },
      ])
      .execute();
    const shopCategory = await db
      .insertInto('shopCategories')
      .values(names)
      .executeTakeFirstOrThrow();
    const product = { ...names, categoryId: Number(shopCategory.insertId), price: '9.00' };
    await db
      .insertInto('shopProducts')
      .values([
        { ...product, imageKey: 'k', isProvisional: false, isAvailable: true },
        { ...product, isProvisional: true, isAvailable: true },
        { ...product, isProvisional: true, isAvailable: false, status: 'hidden' },
      ])
      .execute();

    const { menu, shop } = (await overview()).gaps;
    expect(menu).toEqual({
      withoutAllergens: 1,
      provisional: 1,
      withoutImage: 1,
      withoutEnglish: 1,
    });
    expect(shop).toEqual({ provisional: 2, withoutImage: 2, soldOut: 1 });
    for (const [key, total] of Object.entries(menu)) {
      expect((await menuRepo.listDishes({ [key]: true })).total).toBe(total);
    }
    for (const state of ['provisional', 'withoutImage', 'soldOut'] as const) {
      expect((await shopRepo.listProducts({ state })).total).toBe(shop[state]);
    }
  });
});
