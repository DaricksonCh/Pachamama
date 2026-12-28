import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { expect, type Page, test } from '@playwright/test';
import { axeViolations, row, signIn, uniqueName, useOwnIp } from './admin-helpers';

const PHOTO = path.join(path.dirname(fileURLToPath(import.meta.url)), 'fixtures', 'dish.jpg');
const image = { w400: '/uploads/shop/a-400.webp', w800: '/a-800.webp', w1600: '/a-1600.webp' };
const product = (id: number, nameDe: string, extra: object = {}) => ({
  id,
  nameDe,
  nameEs: nameDe,
  nameEn: nameDe,
  descriptionDe: 'Aus Peru.',
  descriptionEs: 'Del Perú.',
  descriptionEn: 'From Peru.',
  price: 12.5,
  content: { amount: 750, unit: 'ml' },
  allergens: ['L'],
  containsAlcohol: false,
  isAvailable: true,
  image,
  ...extra,
});

/** Catálogo simulado; el del panel usa la API de verdad. */
async function mockShop(page: Page) {
  await page.route('**/uploads/shop/**', (route) => route.fulfill({ path: PHOTO }));
  await page.route('**/api/v1/shop', (route) =>
    route.fulfill({
      json: {
        data: {
          categories: [
            [product(1, 'Wein', { containsAlcohol: true }), product(2, 'Sirup', { image: null })],
            [product(3, 'Casino'), product(4, 'Ají', { isAvailable: false })],
            [product(5, 'Alfajores')],
          ].map((products, i) => ({
            id: i + 1,
            nameDe: `Band ${i + 1}`,
            nameEs: `Band ${i + 1}`,
            nameEn: `Band ${i + 1}`,
            products,
          })),
        },
      },
    }),
  );
}

async function openPad(page: Page, name: RegExp) {
  const wide = (page.viewportSize()?.width ?? 0) >= 1024;
  if (wide) return page.getByRole('region', { name });
  await page.getByRole('button', { name }).click();
  const sheet = page.getByRole('dialog', { name });
  await sheet.evaluate((el) => Promise.all(el.getAnimations().map((a) => a.finished)));
  return sheet;
}

for (const [url, add, cart, order] of [
  ['/de/shop', 'Hinzufügen: Wein', /Meine Bestellung/, /Per WhatsApp bestellen/],
  ['/es/tienda', 'Añadir: Wein', /Mi pedido/, /Pedir por WhatsApp/],
  ['/en/shop', 'Add: Wein', /My order/, /Order over WhatsApp/],
] as const) {
  test(`${url}: accesible con el carrito cerrado y abierto`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await mockShop(page);
    await page.goto(url);
    await page.getByRole('button', { name: add }).click();
    expect(await axeViolations(page)).toEqual([]);
    // Escritorio: la libreta está al lado de la lista. Móvil: sube desde abajo.
    const pad = await openPad(page, cart);
    await expect(pad.getByRole('link', { name: order })).toBeVisible();
    expect(await axeViolations(page)).toEqual([]);
  });
}

test('el carrito sobrevive a la recarga y termina en WhatsApp', async ({ page, context }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await mockShop(page);
  // Nada sale hacia WhatsApp de verdad.
  const opened: string[] = [];
  await context.route('https://wa.me/**', (route) => {
    opened.push(route.request().url());
    return route.fulfill({ body: 'ok' });
  });
  await page.goto('/de/shop');
  await expect(page.getByRole('heading', { name: 'Wein' })).toBeVisible();
  expect(await page.evaluate(() => localStorage.getItem('pachamama.cart'))).toBeNull();
  await page.getByRole('button', { name: 'Hinzufügen: Wein' }).click();
  // El foco pasa al botón que sustituye al pulsado: se sigue con el teclado.
  await page.keyboard.press('Enter');
  await page.reload();
  expect(opened).toEqual([]);

  const pad = await openPad(page, /Meine Bestellung/);
  await expect(pad).toContainText('25,00');
  const popup = page.waitForEvent('popup');
  await pad.getByRole('link', { name: /Per WhatsApp bestellen/ }).click();
  await (await popup).waitForLoadState();
  expect(opened).toHaveLength(1);
  const target = new URL(opened[0]!);
  expect(target.pathname).toBe('/4915214982818');
  expect(target.searchParams.get('text')).toContain('2 × Wein');

  await pad.getByRole('button', { name: 'Alles entfernen' }).click();
  expect(await page.evaluate(() => localStorage.getItem('pachamama.cart'))).toBeNull();
});

test('panel: categoría y producto nuevos salen en la tienda; agotado y borrado', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await useOwnIp(page, 150);
  await signIn(page);
  const category = uniqueName('Kategorie');
  const name = uniqueName('Produkt');

  await page.goto('/admin/shop/categories/new');
  await page.getByLabel(/^Name \(Deutsch\)/).fill(category);
  await page.getByLabel(/^Name \(Spanisch\)/).fill(category);
  await page.getByRole('button', { name: 'Speichern' }).click();
  await page.getByRole('link', { name: `Produkt hinzufügen: ${category}` }).click();
  await page.getByLabel(/^Name \(Deutsch\)/).fill(name);
  await page.getByLabel(/^Name \(Spanisch\)/).fill(name);
  await page.getByLabel(/^Preis/).fill('6,50');
  await page.getByLabel(/^Inhalt/).fill('500');
  await page.getByLabel('Foto auswählen').setInputFiles(PHOTO);
  expect(await axeViolations(page)).toEqual([]);
  await page.getByRole('button', { name: 'Speichern' }).click();
  await expect(row(page, name)).toContainText('6,50');
  expect(await axeViolations(page)).toEqual([]);

  await page.goto('/de/shop');
  await expect(page.getByRole('button', { name: `Hinzufügen: ${name}` })).toBeVisible();

  await page.goto('/admin/shop');
  await page.getByRole('button', { name: `${name} als ausverkauft markieren` }).click();
  await expect(page.getByRole('button', { name: `${name} als verfügbar markieren` })).toBeVisible();
  await page.goto('/de/shop');
  await expect(page.getByRole('heading', { name })).toBeVisible();
  await expect(page.getByRole('button', { name: `Hinzufügen: ${name}` })).toHaveCount(0);

  await page.goto('/admin/shop');
  for (const item of [name, category]) {
    await page.getByRole('button', { name: `${item} löschen` }).click();
    await page.getByRole('alertdialog').getByRole('button', { name: 'Löschen' }).click();
    await expect(page.getByRole('button', { name: `${item} löschen` })).toHaveCount(0);
  }
});
