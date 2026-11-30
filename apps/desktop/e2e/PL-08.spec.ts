import { expect, test, type Locator, type Page } from '@playwright/test';

// PL-08 · «Más reportes» (docs/implementacion/SPEC_Planificador.md PL-08; huella 204-1581): cifras de 208 × 64 y
// tarjetas de 281 × 152 con ±2 px al ancho del marco (1093), y que a 960 × 600 todo quepa sin desplazar la pantalla.

const TOLERANCIA = 2;
const cerca = (medido: number, esperado: number, que: string) =>
  expect(Math.abs(medido - esperado), `${que}: ${medido} ≠ ${esperado}`).toBeLessThanOrEqual(TOLERANCIA);

const TEMAS = ['etiqueta', 'tipo', 'prioridad', 'columna', 'proximos', 'tiempo'];

async function entrar(page: Page, tamano: { width: number; height: number }) {
  await page.setViewportSize(tamano);
  await page.clock.setFixedTime(new Date(2026, 10, 24, 14, 25, 0));
  await page.goto('/');
  await page.getByLabel('Correo electrónico').fill('usuario.prueba@example.com');
  await page.getByLabel('Contraseña', { exact: true }).fill('Clave123');
  await page.getByRole('button', { name: 'Iniciar sesión' }).click();
  const menu = page.getByRole('navigation', { name: 'Menú principal' });
  await menu.getByRole('button', { name: 'Tablero Kanban' }).click();
  await page.getByRole('button', { name: 'Nueva tarjeta' }).click();
  await page.getByLabel('Título').fill('Entregar informe');
  await page.getByRole('textbox', { name: 'Fecha límite' }).fill('24/11/2026');
  await page.getByRole('button', { name: 'Guardar' }).click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await menu.getByRole('button', { name: 'Reportes' }).click();
  await page.getByRole('button', { name: 'Ver más reportes' }).click();
  await expect(page.getByRole('region', { name: 'Próximos 7 días' }).getByRole('listitem')).toHaveCount(7);
}

const caja = async (parte: Locator) => {
  const c = await parte.boundingBox();
  if (!c) throw new Error('sin caja');
  return c;
};

const sinDesplazamiento = (page: Page) =>
  page.evaluate(() => {
    const pantalla = document.querySelector('.wg-ventana-principal__pantalla');
    return (
      document.documentElement.scrollWidth <= window.innerWidth &&
      document.documentElement.scrollHeight <= window.innerHeight &&
      !!pantalla &&
      pantalla.scrollHeight <= pantalla.clientHeight + 1
    );
  });

test('PL-08 · cifras y tarjetas de la huella 204-1581 (1093 de ancho)', async ({ page }) => {
  await entrar(page, { width: 1093, height: 800 });
  const cifras = page.getByTestId('reportes-mas-cifras').getByRole('listitem');
  for (const [i, cifra] of (await cifras.all()).entries()) {
    const c = await caja(cifra);
    cerca(c.width, 208, `ancho de la cifra ${i + 1}`);
    cerca(c.height, 64, `alto de la cifra ${i + 1}`);
    cerca(c.x, 200 + 220 * i, `x de la cifra ${i + 1}`);
  }
  for (const [i, tema] of TEMAS.entries()) {
    const c = await caja(page.getByTestId(`reportes-mas-tarjeta-${tema}`));
    cerca(c.width, 281, `ancho de «${tema}»`);
    cerca(c.height, 152, `alto de «${tema}»`);
    cerca(c.x, 200 + 294 * (i % 3), `x de «${tema}»`);
  }
  expect(await sinDesplazamiento(page)).toBe(true);
});

test('PL-08 · a 960 × 600 caben las 6 tarjetas y «Regresar a Reportes» vuelve', async ({ page }) => {
  await entrar(page, { width: 960, height: 600 });
  for (const tema of TEMAS) {
    const c = await caja(page.getByTestId(`reportes-mas-tarjeta-${tema}`));
    expect(c.y + c.height).toBeLessThanOrEqual(600);
  }
  expect(await sinDesplazamiento(page)).toBe(true);
  await page.getByRole('button', { name: 'Regresar a Reportes' }).click();
  await expect(page.getByTestId('reportes-anillo')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Ver más reportes' })).toBeFocused();
});
