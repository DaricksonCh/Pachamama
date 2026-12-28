import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { expect, type Page, test } from '@playwright/test';
import { axeViolations, row, signIn, uniqueName, useOwnIp } from './admin-helpers';

const PHOTO = path.join(path.dirname(fileURLToPath(import.meta.url)), 'fixtures', 'dish.jpg');

/**
 * Los tests públicos simulan la respuesta de la API: un evento visible de verdad abriría el
 * modal encima de los demás specs, que comparten la BD. Por eso el del panel lo crea oculto.
 */
async function mockEvents(page: Page, texts: object = {}) {
  await page.route('**/uploads/events/**', (route) => route.fulfill({ path: PHOTO }));
  await page.route('**/api/v1/events', (route) =>
    route.fulfill({
      json: {
        data: [
          {
            id: 1,
            titleDe: 'Noche Criolla',
            titleEs: null,
            titleEn: null,
            descriptionDe: 'Live-Musik und Pisco Sour.',
            descriptionEs: null,
            descriptionEn: null,
            startsAt: '2099-01-16T18:00:00.000Z',
            endsAt: '2099-01-16T22:00:00.000Z',
            image: {
              url: {
                w400: '/uploads/events/a-400.webp',
                w800: '/uploads/events/a-800.webp',
                w1600: '/uploads/events/a-1600.webp',
              },
              width: 800,
              height: 1000,
            },
            ...texts,
          },
        ],
      },
    }),
  );
}

test.describe('eventos en la web', () => {
  test('el modal sale al entrar, se cierra y no vuelve al cambiar de vista', async ({
    page,
    isMobile,
  }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await mockEvents(page);
    await page.goto('/de');
    const dialog = page.getByRole('dialog', { name: 'Noche Criolla' });
    await expect(dialog).toBeVisible();
    await expect(dialog.getByRole('link', { name: 'Tisch reservieren' })).toBeInViewport();
    expect(await axeViolations(page)).toEqual([]);

    await dialog.getByRole('button', { name: 'Schließen' }).click();
    await expect(dialog).toBeHidden();
    if (isMobile) await page.getByRole('button', { name: 'Menü öffnen' }).click();
    await page
      .getByRole('link', { name: 'Speisekarte', exact: true })
      .filter({ visible: true })
      .click();
    await expect(page).toHaveURL(/speisekarte$/);
    await expect(dialog).toBeHidden();

    await page.reload();
    await expect(dialog).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
  });

  test('Inicio muestra el evento y es accesible', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await mockEvents(page);
    await page.goto('/de');
    await expect(page.getByRole('dialog')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog')).toBeHidden();
    const block = page.getByRole('region', { name: 'Events' });
    // Los bloques de Inicio se montan al acercarse: se baja poco a poco hasta verlo.
    await expect(async () => {
      await page.mouse.wheel(0, 900);
      await expect(block).toBeVisible({ timeout: 200 });
    }).toPass();
    await block.scrollIntoViewIfNeeded();
    await expect(block.getByRole('img', { name: 'Plakat: Noche Criolla' })).toBeVisible();
    await expect(block.getByRole('link', { name: 'Tisch reservieren' })).toBeVisible();
    expect(await axeViolations(page)).toEqual([]);
  });

  test('no interrumpe a quien entra a reservar', async ({ page }) => {
    await mockEvents(page);
    await page.goto('/de/reservieren');
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await page.waitForLoadState('networkidle');
    await expect(page.getByRole('dialog')).toHaveCount(0);
  });

  test('la antigua página de eventos lleva al inicio', async ({ page }) => {
    await page.goto('/de/events');
    await expect(page).toHaveURL(/\/de$/);
  });
});

test('panel: crear un evento solo con imagen y fechas, ponerle título y borrarlo', async ({
  page,
}) => {
  // Sin animaciones: axe mediría el contraste del aviso a medio aparecer.
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await useOwnIp(page, 200);
  await signIn(page);
  await page.goto('/admin/events/new');
  await page.getByLabel('Foto auswählen').setInputFiles(PHOTO);
  await page.getByLabel(/^Beginnt am/).fill('2099-03-01');
  await page.getByLabel(/^Beginn \(Uhrzeit\)/).fill('19:00');
  await page.getByLabel(/^Ende \(Uhrzeit\)/).fill('23:00');
  await page.getByLabel('Auf der Website sichtbar').click();
  expect(await axeViolations(page)).toEqual([]);
  const response = page.waitForResponse(
    (res) => res.url().endsWith('/api/v1/admin/events') && res.request().method() === 'POST',
  );
  await page.getByRole('button', { name: 'Speichern' }).click();
  const { data } = (await (await response).json()) as { data: { id: number } };
  await expect(page).toHaveURL(/\/admin\/events$/);

  const title = uniqueName('Fiesta');
  await page.goto(`/admin/events/${data.id}`);
  await expect(page.getByLabel(/^Beginn \(Uhrzeit\)/)).toHaveValue('19:00');
  await page.getByLabel('Titel (Deutsch)').fill(title);
  await page.getByRole('button', { name: 'Speichern' }).click();
  await expect(row(page, title)).toContainText('Versteckt');
  expect(await axeViolations(page)).toEqual([]);

  await page.getByRole('button', { name: `${title} löschen` }).click();
  await page.getByRole('alertdialog').getByRole('button', { name: 'Löschen' }).click();
  await expect(row(page, title)).toHaveCount(0);
});
