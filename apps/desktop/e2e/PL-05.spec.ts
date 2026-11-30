import { expect, test, type Locator, type Page } from '@playwright/test';
import { TAMANOS } from './geometria/arnes';

// PL-05 · «Mes y año» y «Escribir año» (docs/implementacion/SPEC_Planificador.md PL-05; huellas 204-1442 y 219-14757):
// cajas relativas a cada marco con ±2 px.

const TOLERANCIA = 2;
const cerca = (medido: number, esperado: number, que: string) =>
  expect(Math.abs(medido - esperado), `${que}: ${medido} ≠ ${esperado}`).toBeLessThanOrEqual(TOLERANCIA);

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

/** La caja de `parte` medida desde la esquina de `marco`, sin las transformaciones de la entrada (A-03). */
async function comparar(marco: Locator, partes: [Locator, number, number, number, number, string][]) {
  await expect
    .poll(async () => (await marco.boundingBox())?.width)
    .toBeCloseTo(await marco.evaluate((m) => (m as HTMLElement).offsetWidth), 0);
  const m = await marco.boundingBox();
  if (!m) throw new Error('sin marco');
  for (const [parte, x, y, w, h, que] of partes) {
    const c = await parte.boundingBox();
    if (!c) throw new Error(`${que} no está`);
    cerca(c.x - m.x, x, `x de ${que}`);
    cerca(c.y - m.y, y, `y de ${que}`);
    cerca(c.width, w, `ancho de ${que}`);
    cerca(c.height, h, `alto de ${que}`);
  }
  return m;
}

for (const tamano of TAMANOS)
  test(`PL-05 · huellas 204-1442 y 219-14757 (${tamano.width}×${tamano.height})`, async ({ page }) => {
    await entrar(page, tamano);
    await page.getByRole('button', { name: 'Noviembre 2026' }).click();
    const selector = page.getByRole('dialog', { name: 'Mes y año' });
    const b = (nombre: string) => selector.getByRole('button', { name: nombre, exact: true });
    const s = await comparar(selector, [
      [b('Año anterior'), 75, 7, 36, 36, '«Año anterior»'],
      [b('Año 2026'), 115, 7, 110, 36, 'el año'],
      [b('Año siguiente'), 229, 7, 36, 36, '«Año siguiente»'],
      [b('Enero'), 12, 60, 83, 32, 'enero'],
      [b('Abril'), 288, 60, 83, 32, 'abril'],
      [b('Mayo'), 12, 112, 83, 32, 'mayo'],
      [b('Diciembre'), 288, 164, 83, 32, 'diciembre'],
    ]);
    cerca(s.width, 392, 'ancho del selector');
    cerca(s.height, 260, 'alto del selector');
    expect(s.x + s.width).toBeLessThanOrEqual(tamano.width);

    await b('Año 2026').click();
    const marco = page.getByRole('dialog', { name: 'Elegir año' });
    const t = (nombre: string) => marco.getByRole('button', { name: nombre, exact: true });
    const e = await comparar(marco, [
      [marco.getByRole('textbox', { name: 'Año' }), 16, 52, 328, 36, 'el campo'],
      [t('1'), 16, 132, 105, 32, 'la tecla 1'],
      [t('3'), 238, 132, 105, 32, 'la tecla 3'],
      [t('5'), 127, 176, 105, 32, 'la tecla 5'],
      [t('7'), 16, 220, 105, 32, 'la tecla 7'],
      [t('Borrar'), 16, 264, 105, 32, '«Borrar»'],
      [t('0'), 127, 264, 105, 32, 'la tecla 0'],
      [t('Listo'), 277, 262, 66, 36, '«Listo»'],
      [t('Cancelar'), 252, 314, 91, 36, '«Cancelar»'],
    ]);
    cerca(e.width, 360, 'ancho de «Escribir año»');
    cerca(e.height, 364, 'alto de «Escribir año»');
    expect(e.y + e.height).toBeLessThanOrEqual(tamano.height);

    // Con el teclado físico: escribir reemplaza el año y Enter lo entrega.
    await page.keyboard.type('2027');
    await page.keyboard.press('Enter');
    await expect(b('Año 2027')).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Noviembre 2026' })).toBeFocused();
  });
