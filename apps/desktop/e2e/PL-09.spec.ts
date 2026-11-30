import { expect, test, type Locator } from '@playwright/test';

// PL-09 · Etiquetas (docs/implementacion/SPEC_Planificador.md PL-09; huella 204-1078): filas de 869 × 44 con paso 48
// y botones de 32, con ±2 px al ancho del marco (1093).

const TOLERANCIA = 2;
const cerca = (medido: number, esperado: number, que: string) =>
  expect(Math.abs(medido - esperado), `${que}: ${medido} ≠ ${esperado}`).toBeLessThanOrEqual(TOLERANCIA);

const caja = async (parte: Locator) => {
  const c = await parte.boundingBox();
  if (!c) throw new Error('sin caja');
  return c;
};

test('PL-09 · filas y botones de la huella 204-1078', async ({ page }) => {
  await page.setViewportSize({ width: 1093, height: 800 });
  await page.goto('/');
  await page.getByLabel('Correo electrónico').fill('usuario.prueba@example.com');
  await page.getByLabel('Contraseña', { exact: true }).fill('Clave123');
  await page.getByRole('button', { name: 'Iniciar sesión' }).click();
  await page
    .getByRole('navigation', { name: 'Menú principal' })
    .getByRole('button', { name: 'Etiquetas' })
    .click();
  for (const nombre of ['Proyecto', 'Universidad']) {
    await page.getByRole('button', { name: 'Nueva etiqueta', exact: true }).click();
    const ventana = page.getByRole('dialog', { name: 'Nueva etiqueta' });
    await ventana.getByLabel('Nombre').fill(nombre);
    await ventana.getByRole('radio', { name: 'Azul' }).check();
    await ventana.getByRole('button', { name: 'Guardar' }).click();
    await expect(ventana).toHaveCount(0);
  }
  const filas = page.getByTestId('etiquetas-lista').getByRole('listitem');
  await expect(filas).toHaveCount(2);
  const [a, b] = [await caja(filas.nth(0)), await caja(filas.nth(1))];
  cerca(a.x, 200, 'x de la fila');
  cerca(a.width, 869, 'ancho de la fila');
  cerca(a.height, 44, 'alto de la fila');
  cerca(b.y - a.y, 48, 'paso de las filas');
  cerca((await caja(filas.nth(0).locator('.wg-muestra-color'))).width, 15, 'muestra de color');
  for (const [nombre, x] of [
    ['Editar', 981],
    ['Eliminar', 1021],
  ] as const) {
    const c = await caja(filas.nth(0).getByRole('button', { name: nombre }));
    cerca(c.x, x, `x de «${nombre}»`);
    cerca(c.width, 32, `ancho de «${nombre}»`);
    cerca(c.height, 32, `alto de «${nombre}»`);
  }
  // Tab recorre por fila: editar y eliminar (parte 6).
  await filas.nth(0).getByRole('button', { name: 'Editar' }).focus();
  await page.keyboard.press('Tab');
  await expect(filas.nth(0).getByRole('button', { name: 'Eliminar' })).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(filas.nth(1).getByRole('button', { name: 'Editar' })).toBeFocused();
});
