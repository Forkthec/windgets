import { expect, test, type Page } from '@playwright/test';
import { TAMANOS } from './geometria/arnes';

// PL-03 · Calendario (docs/implementacion/SPEC_Planificador.md PL-03, parte 6, S7): la rejilla del mes se recorre solo
// con el teclado, que necesita un navegador real.

async function entrar(page: Page, tamano: { width: number; height: number }) {
  await page.setViewportSize(tamano);
  await page.clock.setFixedTime(new Date(2026, 10, 14, 14, 25, 0));
  await page.goto('/');
  await page.getByLabel('Correo electrónico').fill('usuario.prueba@example.com');
  await page.getByLabel('Contraseña', { exact: true }).fill('Clave123');
  await page.getByRole('button', { name: 'Iniciar sesión' }).click();
  await page
    .getByRole('navigation', { name: 'Menú principal' })
    .getByRole('button', { name: 'Calendario' })
    .click();
  await expect(page.getByRole('grid', { name: 'Noviembre 2026' })).toBeVisible();
}

const dia = (page: Page, fecha: string) => page.getByTestId(`calendario-dia-${fecha}`).getByRole('button');

for (const tamano of TAMANOS)
  test(`PL-03 (S7) · flechas, cambio de mes, Enter y Escape (${tamano.width}×${tamano.height})`, async ({
    page,
  }) => {
    await entrar(page, tamano);
    // Tab entra a la rejilla por un solo día y sale de ella.
    await dia(page, '2026-11-14').focus();
    await page.keyboard.press('Shift+Tab');
    await expect(page.locator('[data-fecha]:focus')).toHaveCount(0);
    await page.keyboard.press('Tab');
    await expect(dia(page, '2026-11-14')).toBeFocused();

    await page.keyboard.press('End');
    await expect(dia(page, '2026-11-15')).toBeFocused();
    await page.keyboard.press('PageDown');
    await expect(page.getByRole('grid', { name: 'Diciembre 2026' })).toBeVisible();
    await expect(dia(page, '2026-12-15')).toBeFocused();
    await expect(page.getByTestId('calendario-anuncio')).toHaveText('Diciembre 2026');

    await page.keyboard.press('Enter');
    const panel = page.getByRole('region', { name: 'Panel del día' });
    await expect(panel).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(panel).toHaveCount(0);
    await expect(dia(page, '2026-12-15')).toBeFocused();
    // La página no se desplaza.
    expect(
      await page.evaluate(
        () =>
          document.documentElement.scrollWidth <= window.innerWidth &&
          document.documentElement.scrollHeight <= window.innerHeight,
      ),
    ).toBe(true);
  });
