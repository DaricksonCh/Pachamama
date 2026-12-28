import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { toRestaurantLocal } from '@pachamama/shared';
import sharp from 'sharp';
import request from 'supertest';
import { beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../../app';
import { env } from '../../config/env';
import { db } from '../../db/database';
import { ADMIN, loginCookie, ORIGIN, seedStaffUsers, STAFF } from '../../test/auth-helpers';
import { resetEventTables } from '../../test/db-helpers';

const app = createApp();
const ADMIN_URL = '/api/v1/admin/events';
const at = (days: number) => {
  const d = new Date(`${toRestaurantLocal(new Date()).date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
};

let adminCookie = '';
let staffCookie = '';
let poster: Buffer;

type Fields = Record<string, string>;
const dates = (days = 10): Fields => ({ startsOn: at(days), endsOn: at(days) });

function create(fields: Fields, image: Buffer | null = poster, cookie = adminCookie) {
  let req = request(app).post(ADMIN_URL).set('Origin', ORIGIN).set('Cookie', cookie);
  for (const [k, v] of Object.entries({ status: 'visible', ...fields })) req = req.field(k, v);
  if (image) req = req.attach('image', image, { filename: 'a.png', contentType: 'image/png' });
  return req;
}
const patch = (id: number, body: object, cookie = adminCookie) =>
  request(app).patch(`${ADMIN_URL}/${id}`).set('Origin', ORIGIN).set('Cookie', cookie).send(body);
const listPublic = async () => (await request(app).get('/api/v1/events')).body.data;
const fileOf = (url: string) => join(env.UPLOADS_DIR, url.replace('/uploads/', ''));

beforeAll(async () => {
  await seedStaffUsers();
  adminCookie = await loginCookie(app, ADMIN.email, ADMIN.password);
  staffCookie = await loginCookie(app, STAFF.email, STAFF.password);
  poster = await sharp({ create: { width: 800, height: 1000, channels: 3, background: '#6b2d5c' } })
    .png()
    .toBuffer();
});
beforeEach(resetEventTables);

describe('POST /admin/events', () => {
  it('crea un evento solo con imagen y fechas, sin recortarla', async () => {
    const res = await create(dates());
    expect(res.status).toBe(201);
    expect(res.body.data).toMatchObject({
      titleDe: null,
      descriptionEn: null,
      status: 'visible',
      image: { width: 800, height: 1000 },
    });
    for (const url of Object.values<string>(res.body.data.image.url)) {
      expect(existsSync(fileOf(url))).toBe(true);
    }
    expect((await request(app).get(res.body.data.image.url.w800)).status).toBe(200);
  });

  it('guarda los textos opcionales tal cual (HTML como texto) y vacíos como null', async () => {
    const titleDe = '<script>alert(1)</script>';
    const res = await create({ ...dates(), titleDe, titleEs: '  ' });
    expect(res.body.data).toMatchObject({ titleDe, titleEs: null });
  });

  it('sin imagen → 400 en el campo image', async () => {
    const res = await create(dates(), null);
    expect(res.status).toBe(400);
    expect(res.body.error.details).toEqual({ image: ['validation.required'] });
  });

  it('archivo que no es imagen → 415 y no crea nada', async () => {
    expect((await create(dates(), Buffer.from('no soy una imagen'))).status).toBe(415);
    expect(await db.selectFrom('events').selectAll().execute()).toEqual([]);
  });

  it.each([
    ['sin fecha de fin', { startsOn: at(3) }, 'validation.date'],
    ['fin antes del inicio', { startsOn: at(3), endsOn: at(2) }, 'validation.eventEnd'],
    ['ya terminado', { startsOn: at(-3), endsOn: at(-1) }, 'validation.eventPast'],
  ])('%s → 400', async (_name, fields, message) => {
    const res = await create(fields as Fields);
    expect(res.status).toBe(400);
    expect(res.body.error.details.endsOn).toEqual([message]);
  });
});

describe('permisos', () => {
  it('sin sesión 401; el personal consulta pero no escribe', async () => {
    const { id } = (await create(dates())).body.data;
    expect((await request(app).get(ADMIN_URL)).status).toBe(401);
    expect((await request(app).get(ADMIN_URL).set('Cookie', staffCookie)).status).toBe(200);
    expect((await create(dates(), poster, staffCookie)).status).toBe(403);
    expect((await patch(id, { status: 'hidden' }, staffCookie)).status).toBe(403);
    const del = await request(app)
      .delete(`${ADMIN_URL}/${id}`)
      .set('Origin', ORIGIN)
      .set('Cookie', staffCookie);
    expect(del.status).toBe(403);
  });

  it('un origen ajeno no puede borrar (CSRF)', async () => {
    const { id } = (await create(dates())).body.data;
    const res = await request(app)
      .delete(`${ADMIN_URL}/${id}`)
      .set('Origin', 'https://evil.example')
      .set('Cookie', adminCookie);
    expect(res.status).toBe(403);
  });
});

describe('PATCH, imagen y DELETE', () => {
  it('cambia solo lo enviado y compara con la fecha guardada', async () => {
    const created = (await create({ ...dates(10), titleDe: 'Alt' })).body.data;
    const res = await patch(created.id, { titleDe: 'Neu' });
    expect(res.body.data).toMatchObject({ titleDe: 'Neu', startsOn: created.startsOn });
    const bad = await patch(created.id, { endsOn: at(9) });
    expect(bad.status).toBe(400);
    expect(bad.body.error.details.endsOn).toEqual(['validation.eventEnd']);
  });

  it('cambiar la imagen borra los archivos anteriores', async () => {
    const before = (await create(dates())).body.data;
    const wide = await sharp(poster).resize(900, 300).png().toBuffer();
    const res = await request(app)
      .put(`${ADMIN_URL}/${before.id}/image`)
      .set('Origin', ORIGIN)
      .set('Cookie', adminCookie)
      .attach('image', wide, 'b.png');
    expect(res.status).toBe(200);
    expect(res.body.data.image).toMatchObject({ width: 900, height: 300 });
    expect(existsSync(fileOf(before.image.url.w400))).toBe(false);
    expect(existsSync(fileOf(res.body.data.image.url.w400))).toBe(true);
  });

  it('borra el evento y sus archivos; después 404', async () => {
    const event = (await create(dates())).body.data;
    const url = `${ADMIN_URL}/${event.id}`;
    const del = () => request(app).delete(url).set('Origin', ORIGIN).set('Cookie', adminCookie);
    expect((await del()).status).toBe(204);
    expect(existsSync(fileOf(event.image.url.w800))).toBe(false);
    expect((await del()).status).toBe(404);
    expect((await patch(event.id, { status: 'hidden' })).status).toBe(404);
  });
});

describe('GET /events (público)', () => {
  it('solo visibles y sin terminar, el más próximo primero y sin campos internos', async () => {
    await create({ ...dates(20), titleDe: 'Später' });
    await create({ ...dates(5), titleDe: 'Bald' });
    await create({ startsOn: at(-1), endsOn: at(0), titleDe: 'Läuft' });
    await create({ ...dates(3), titleDe: 'Versteckt', status: 'hidden' });
    const ended = (await create({ ...dates(4), titleDe: 'Vorbei' })).body.data;
    await patch(ended.id, { startsOn: at(-4), endsOn: at(-1) });

    const events = await listPublic();
    expect(events.map((e: { titleDe: string }) => e.titleDe)).toEqual(['Läuft', 'Bald', 'Später']);
    expect(events[0]).not.toHaveProperty('status');
    expect(events[0]).not.toHaveProperty('createdAt');
  });
});

describe('GET /admin/events', () => {
  const list = async (query: string) =>
    (await request(app).get(`${ADMIN_URL}?${query}`).set('Cookie', staffCookie)).body as {
      data: { titleDe: string }[];
      total: number;
    };

  it('pagina y filtra por estado (terminado según la fecha) y título', async () => {
    await create({ ...dates(10), titleDe: 'Eins' });
    await create({ ...dates(20), titleDe: 'Zwei', status: 'hidden' });
    const past = (await create({ ...dates(30), titleDe: 'Drei' })).body.data.id as number;
    await db
      .updateTable('events')
      .set({ startsOn: new Date(at(-3)), endsOn: new Date(at(-1)) })
      .where('id', '=', past)
      .execute();

    const page = await list('page=2&limit=2');
    expect(page.data.map((e) => e.titleDe)).toEqual(['Drei']);
    expect(page.total).toBe(3);
    for (const [query, title] of [
      ['state=visible', 'Eins'],
      ['state=hidden', 'Zwei'],
      ['state=ended', 'Drei'],
      ['q=zwe', 'Zwei'],
    ] as const) {
      const res = await list(query);
      expect(res.data.map((e) => e.titleDe)).toEqual([title]);
      expect(res.total).toBe(1);
    }
  });
});
