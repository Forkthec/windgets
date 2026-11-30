import { expect, test, type Locator, type Page } from '@playwright/test';

// PL-15 y PW-15 · Windi superpuesto (SPEC_Planificador.md y SPEC_Personalizacion_y_widgets.md): el mismo panel de
// MB-05, de 351 × 551 en (737, 4) del marco de 1093 × 560, sobre el Planificador y sobre Personalización, sin
// cambiar la pantalla de debajo. Sus estados y errores los prueban WI-01 a WI-09 en Vitest.

const caja = async (parte: Locator) => {
  const c = await parte.boundingBox();
  if (!c) throw new Error('sin caja');
  return c;
};
const cerca = (valor: number, esperado: number) => expect(Math.abs(valor - esperado)).toBeLessThanOrEqual(2);

async function entrar(page: Page) {
  await page.setViewportSize({ width: 1093, height: 560 });
  await page.goto('/');
  await page.getByLabel('Correo electrónico').fill('usuario.prueba@example.com');
  await page.getByLabel('Contraseña', { exact: true }).fill('Clave123');
  await page.getByRole('button', { name: 'Iniciar sesión' }).click();
  await expect(page.getByRole('navigation', { name: 'Menú principal' })).toBeVisible();
}

async function comprobarPanel(page: Page) {
  await page.getByRole('button', { name: 'Windi', exact: true }).click();
  const panel = page.getByTestId('windi-panel');
  await expect(panel).toBeVisible();
  // A-10: se mide cuando termina la entrada.
  await expect(panel).toHaveCSS('transform', 'none');
  const p = await caja(panel);
  cerca(p.x, 737);
  cerca(p.y, 4);
  cerca(p.width, 351);
  cerca(p.height, 551);
  await expect(panel.getByLabel('Escribe un mensaje')).toBeVisible();
}

test('PL-15 · el panel de Windi se superpone al Planificador diario', async ({ page }) => {
  await entrar(page);
  await comprobarPanel(page);
  await expect(page.getByTestId('planificador')).toBeVisible();
});

test('PW-15 · el panel de Windi se abre desde el paso 4 de Personalización', async ({ page }) => {
  await entrar(page);
  await page
    .getByRole('navigation', { name: 'Menú principal' })
    .getByRole('button', { name: 'Personalización', exact: true })
    .click();
  await page.getByTestId('personalizacion-paso-4').click();
  await comprobarPanel(page);
  await expect(page.getByTestId('personalizacion-pasos')).toBeVisible();
});
