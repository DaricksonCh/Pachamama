import { switchLanguage } from './language-helpers';
import { type Dashboard, dashboardSchema } from '@pachamama/shared';
import { expect, type Page, test } from '@playwright/test';
import { axeViolations, signIn, useOwnIp } from './admin-helpers';
import { E2E_ADMIN } from './fixtures';

/** Inicio con todos los bloques llenos: lo que hay en la BD depende de los demás tests. */
async function mockDashboard(page: Page) {
  const at = (hours: number) => new Date(Date.now() + hours * 3_600_000).toISOString();
  const guest = (id: number, name: string, extra: object = {}) => ({
    id,
    name,
    startsAt: at(id),
    partySize: 8,
    comment: 'Cumpleaños, llevamos tarta y dos tronas para los pequeños',
    status: 'pending',
    lang: 'es',
    ...extra,
  });
  const issue = { total: 7, items: [{ id: 9, name: 'Rosa Medina', startsAt: at(-5) }] };
  const day = (offset: number, extra: object = {}) => ({
    date: at(offset * 24).slice(0, 10),
    confirmedPeople: 30,
    pendingPeople: 12,
    pendingCount: 3,
    closed: false,
    closureReason: null,
    events: [],
    ...extra,
  });
  const closed = { confirmedPeople: 0, pendingPeople: 0, pendingCount: 0, closed: true };
  const dashboard: Dashboard = dashboardSchema.parse({
    pending: {
      total: 6,
      next: [guest(1, 'Carlos Quispe'), guest(2, 'Maximiliane-Charlotte Wolf')],
    },
    issues: { emailFailed: issue, unclosed: issue, unanswered: issue },
    today: {
      arrivals: [guest(1, 'Carlos Quispe'), guest(2, 'Lena', { status: 'confirmed' })],
      peak: { startsAt: at(1), booked: 8 },
      capacity: 30,
    },
    week: [
      day(0),
      day(1, { events: [{ id: 1, titleDe: 'Kreolischer Abend', titleEs: null, titleEn: null }] }),
      day(2, { ...closed, closureReason: { de: 'Betriebsurlaub', es: null, en: null } }),
      day(3, closed),
    ],
    gaps: {
      menu: { withoutAllergens: 17, provisional: 11, withoutImage: 2, withoutEnglish: 4 },
      shop: { provisional: 6, withoutImage: 3, soldOut: 2 },
    },
  });
  await page.route('**/api/v1/admin/dashboard', (route) =>
    route.fulfill({ json: { data: dashboard } }),
  );
}

test.describe('panel /admin: navegación lateral e inicio', () => {
  test.beforeEach(async ({ page }) => {
    await useOwnIp(page, 200);
  });

  test('el admin ve la navegación con "Speisekarte" y llega a Gerichte', async ({
    page,
  }, testInfo) => {
    await signIn(page);

    if (testInfo.project.name === 'mobile') {
      // En móvil el lateral es un menú desplegable que se abre con el botón.
      await page.getByRole('button', { name: 'Menü öffnen' }).click();
    }
    const nav = page.getByRole('navigation', { name: 'Hauptnavigation' });
    await expect(nav.getByText('Speisekarte')).toBeVisible();
    await expect(nav.getByRole('link', { name: 'Kategorien' })).toBeVisible();

    await nav.getByRole('link', { name: 'Gerichte' }).click();

    await expect(page).toHaveURL(/\/admin\/menu\/dishes$/);
    await expect(page.getByRole('heading', { name: 'Gerichte' })).toBeVisible();
  });

  test('el enlace PDF abre una pestaña nueva en el idioma actual', async ({ page }, testInfo) => {
    await signIn(page);
    if (testInfo.project.name === 'mobile') {
      await page.getByRole('button', { name: 'Menü öffnen' }).click();
    }

    const pdf = page
      .getByRole('navigation', { name: 'Hauptnavigation' })
      .getByRole('link', { name: /PDF/ });

    await expect(pdf).toHaveAttribute('href', '/api/v1/menu/pdf?lang=de');
    await expect(pdf).toHaveAttribute('target', '_blank');
  });

  test('el inicio carga y sus enlaces abren el listado ya filtrado', async ({ page }) => {
    await signIn(page);
    await expect(page.getByRole('region', { name: 'Die nächsten 7 Tage' })).toBeVisible();
    // La carta de prueba depende de otros tests en paralelo: se fija solo la cifra.
    await mockDashboard(page);
    await page.reload();

    await page.getByRole('link', { name: 'Gerichte ohne Allergenangabe' }).click();

    await expect(page).toHaveURL(/\/admin\/menu\/dishes\?withoutAllergens=true$/);
    await expect(page.getByLabel('Nur ohne Allergene')).toBeChecked();
  });

  test('«Schließzeit eintragen» abre la pestaña de cierres', async ({ page }) => {
    await signIn(page);
    await page.getByRole('link', { name: 'Schließzeit eintragen' }).click();
    await expect(page.getByRole('heading', { name: 'Geplante Schließzeiten' })).toBeVisible();
  });

  test('el inicio con todos los bloques cumple WCAG 2.2 AA y cabe a lo ancho (de, es y en)', async ({
    page,
  }) => {
    await mockDashboard(page);
    await signIn(page);

    for (const [language, heading] of [
      [null, '6 Reservierungen warten auf Antwort'],
      ['Español', '6 reservas esperan respuesta'],
      ['English', '6 reservations are waiting for an answer'],
    ] as const) {
      if (language) await switchLanguage(page, language);
      await expect(page.getByRole('region', { name: heading })).toBeVisible();
      expect(await axeViolations(page)).toEqual([]);
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      expect(overflow).toBeLessThanOrEqual(0);
    }
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  });

  test('el login vuelve a la sección pedida', async ({ page }) => {
    await page.goto('/admin/menu/dishes?status=visible');
    await expect(page).toHaveURL(/[/]admin[/]login[?]next=/);
    await page.getByLabel('E-Mail').fill(E2E_ADMIN.email);
    await page.getByLabel('Passwort').fill(E2E_ADMIN.password);
    await page.getByRole('button', { name: 'Anmelden' }).click();

    await expect(page).toHaveURL(/[/]admin[/]menu[/]dishes[?]status=visible$/);
    await expect(page.getByRole('heading', { name: 'Gerichte' })).toBeVisible();
    await expect(page.locator('main')).toHaveCount(1);
  });

  test('con la sesión borrada, entrar en una sección lleva al login', async ({
    page,
    context,
  }, testInfo) => {
    await signIn(page);
    // Esperar al inicio: si su petición aún vuela al borrar la sesión, el 401 redirige antes del clic.
    await expect(page.getByRole('region', { name: 'Die nächsten 7 Tage' })).toBeVisible();
    await context.clearCookies();

    if (testInfo.project.name === 'mobile') {
      await page.getByRole('button', { name: 'Menü öffnen' }).click();
    }
    await page
      .getByRole('navigation', { name: 'Hauptnavigation' })
      .getByRole('link', { name: 'Gerichte' })
      .click();

    await expect(page).toHaveURL(/\/admin\/login\?next=%2Fadmin%2Fmenu%2Fdishes$/);
    await expect(page.getByRole('heading', { name: 'Anmelden' })).toBeVisible();
  });
});
