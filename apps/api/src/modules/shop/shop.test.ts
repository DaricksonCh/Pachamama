import { existsSync } from 'node:fs';
import { join } from 'node:path';
import sharp from 'sharp';
import request from 'supertest';
import { beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../../app';
import { env } from '../../config/env';
import { ADMIN, loginCookie, ORIGIN, seedStaffUsers, STAFF } from '../../test/auth-helpers';
import { resetShopTables } from '../../test/db-helpers';

const app = createApp();
const BASE = '/api/v1/admin/shop';
let adminCookie = '';
let staffCookie = '';

function call(
  method: 'get' | 'post' | 'put' | 'patch' | 'delete',
  path: string,
  body?: object,
  { cookie = adminCookie, origin = ORIGIN } = {},
) {
  const req = request(app)[method](`${BASE}${path}`).set('Origin', origin).set('Cookie', cookie);
  return body ? req.send(body) : req;
}
const asStaff = () => ({ cookie: staffCookie });

async function category(nameDe = 'Getränke', extra: object = {}): Promise<number> {
  const res = await call('post', '/categories', {
    nameDe,
    nameEs: 'Bebidas',
    status: 'visible',
    ...extra,
  });
  return res.body.data.id;
}
const productBody = (categoryId: number, extra: object = {}) => ({
  categoryId,
  nameDe: 'Wein',
  nameEs: 'Vino',
  price: 12.5,
  content: { amount: 750, unit: 'ml' },
  allergens: ['L'],
  containsAlcohol: true,
  isAvailable: true,
  status: 'visible',
  isProvisional: true,
  ...extra,
});
async function product(categoryId: number, extra: object = {}) {
  return (await call('post', '/products', productBody(categoryId, extra))).body.data;
}
const publicShop = async () => (await request(app).get('/api/v1/shop')).body.data.categories;

beforeAll(async () => {
  await seedStaffUsers();
  adminCookie = await loginCookie(app, ADMIN.email, ADMIN.password);
  staffCookie = await loginCookie(app, STAFF.email, STAFF.password);
});
beforeEach(resetShopTables);

describe('GET /shop (público)', () => {
  it('solo lo visible, con los agotados y sin campos internos', async () => {
    const drinks = await category();
    await category('Leer');
    const hidden = await category('Versteckt', { status: 'hidden' });
    await product(drinks);
    await product(drinks, { nameDe: 'Sirup', isAvailable: false });
    await product(drinks, { nameDe: 'Geheim', status: 'hidden' });
    await product(hidden);

    const categories = await publicShop();
    expect(categories).toHaveLength(1);
    const [wine, syrup] = categories[0].products;
    expect(categories[0].products).toHaveLength(2);
    expect(wine).toMatchObject({
      price: 12.5,
      content: { amount: 750, unit: 'ml' },
      allergens: ['L'],
      containsAlcohol: true,
      isAvailable: true,
      image: null,
    });
    expect(wine).not.toHaveProperty('isProvisional');
    expect(wine).not.toHaveProperty('status');
    expect(syrup.isAvailable).toBe(false);
  });
});

describe('productos', () => {
  it('guarda HTML como texto y cambia solo lo enviado', async () => {
    const id = await category();
    const nameDe = '<img src=x onerror=alert(1)>';
    const created = await product(id, { nameDe });
    expect(created.nameDe).toBe(nameDe);
    const res = await call('patch', `/products/${created.id}`, { price: '9,90' });
    expect(res.body.data).toMatchObject({ nameDe, price: 9.9, content: created.content });
    const cleared = await call('patch', `/products/${created.id}`, { content: null });
    expect(cleared.body.data.content).toBeNull();
  });

  it.each([
    ['precio negativo', { price: -1 }, 'price'],
    ['sin nombre', { nameDe: ' ' }, 'nameDe'],
    ['alérgeno desconocido', { allergens: ['Z'] }, 'allergens'],
  ])('%s → 400', async (_name, extra, field) => {
    const id = await category();
    const res = await call('post', '/products', productBody(id, extra));
    expect(res.status).toBe(400);
    expect(Object.keys(res.body.error.details).join()).toContain(field);
  });

  it('categoría inexistente → 400 en su campo; producto inexistente → 404', async () => {
    const res = await call('post', '/products', productBody(999_999));
    expect(res.status).toBe(400);
    expect(res.body.error.details).toEqual({ categoryId: ['validation.invalidCategory'] });
    expect((await call('patch', '/products/999999', { price: 1 })).status).toBe(404);
  });

  it('foto: se guarda, se sustituye y se borra con el producto', async () => {
    const { id } = await product(await category());
    const photo = await sharp({
      create: { width: 500, height: 500, channels: 3, background: '#6b2d5c' },
    })
      .png()
      .toBuffer();
    const upload = () =>
      call('put', `/products/${id}/image`).attach('image', photo, {
        filename: '../../x.png',
        contentType: 'image/png',
      });
    const file = (url: string) => join(env.UPLOADS_DIR, url.replace('/uploads/', ''));

    const first = (await upload()).body.data.image;
    expect((await request(app).get(first.w800)).status).toBe(200);
    const second = (await upload()).body.data.image;
    expect(existsSync(file(first.w400))).toBe(false);
    expect((await call('delete', `/products/${id}`)).status).toBe(204);
    expect(existsSync(file(second.w400))).toBe(false);
    expect((await call('get', `/products/${id}`)).status).toBe(404);
  });

  it('sin archivo → 400; un archivo que no es imagen → 415', async () => {
    const { id } = await product(await category());
    expect((await call('put', `/products/${id}/image`)).status).toBe(400);
    const res = await call('put', `/products/${id}/image`).attach(
      'image',
      Buffer.from('x'),
      'x.png',
    );
    expect(res.status).toBe(415);
  });
});

describe('orden y categorías', () => {
  it('ordena productos de una categoría y rechaza mezclarlas', async () => {
    const one = await category();
    const a = await product(one, { nameDe: 'A' });
    const b = await product(one, { nameDe: 'B' });
    const other = await product(await category('Zwei'));
    expect((await call('put', '/products/order', { ids: [b.id, a.id] })).status).toBe(204);
    expect((await publicShop())[0].products.map((p: { nameDe: string }) => p.nameDe)).toEqual([
      'B',
      'A',
    ]);
    expect((await call('put', '/products/order', { ids: [a.id, other.id] })).status).toBe(400);
    // Lista antigua: falta un producto de la categoría.
    expect((await call('put', '/products/order', { ids: [a.id] })).status).toBe(400);
  });

  it('una categoría con productos no se borra; vacía, sí', async () => {
    const id = await category();
    const { id: productId } = await product(id);
    const res = await call('delete', `/categories/${id}`);
    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('CATEGORY_HAS_PRODUCTS');
    await call('delete', `/products/${productId}`);
    expect((await call('delete', `/categories/${id}`)).status).toBe(204);
  });
});

describe('permisos', () => {
  it('sin sesión 401; origen ajeno 403', async () => {
    expect((await request(app).get(`${BASE}/products`)).status).toBe(401);
    const id = await category();
    const res = await call('delete', `/categories/${id}`, undefined, {
      cookie: adminCookie,
      origin: 'https://evil.example',
    });
    expect(res.status).toBe(403);
  });

  it('el personal marca agotado y oculto, y nada más', async () => {
    const categoryId = await category();
    const { id } = await product(categoryId);
    const path = `/products/${id}`;
    expect((await call('get', '/products', undefined, asStaff())).status).toBe(200);
    const sold = await call('patch', path, { isAvailable: false }, asStaff());
    expect(sold.body.data.isAvailable).toBe(false);
    expect((await call('patch', path, { status: 'hidden' }, asStaff())).status).toBe(200);
    expect((await call('patch', path, { isAvailable: true, price: 1 }, asStaff())).status).toBe(
      403,
    );
    expect((await call('delete', path, undefined, asStaff())).status).toBe(403);
    expect((await call('post', '/products', productBody(categoryId), asStaff())).status).toBe(403);
    expect((await call('patch', `/categories/${categoryId}`, {}, asStaff())).status).toBe(403);
  });
});

describe('GET /admin/shop/products', () => {
  it('pagina dentro de una categoría y filtra por estado y nombre', async () => {
    const drinks = await category();
    const sweets = await category('Süßes');
    const wine = await product(drinks);
    await product(drinks, { nameDe: 'Bier', nameEs: 'Cerveza', isAvailable: false });
    await product(sweets, { nameDe: 'Alfajor', nameEs: 'Alfajor', status: 'hidden' });
    const list = async (query: string) =>
      (await call('get', `/products?${query}`)).body as {
        data: { id: number; nameDe: string }[];
        total: number;
      };

    const page = await list(`categoryId=${drinks}&page=1&limit=1`);
    expect(page.data.map((p) => p.id)).toEqual([wine.id]);
    expect(page.total).toBe(2);
    expect((await list('state=soldOut')).data.map((p) => p.nameDe)).toEqual(['Bier']);
    expect((await list('state=hidden')).data.map((p) => p.nameDe)).toEqual(['Alfajor']);
    expect((await list('q=cerv')).data.map((p) => p.nameDe)).toEqual(['Bier']);
    expect((await list('')).total).toBe(3);
  });
});
