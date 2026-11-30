import { expect, test, type Locator } from '@playwright/test';

// PL-10 · Formularios de etiqueta y de columna (docs/implementacion/SPEC_Planificador.md PL-10; huellas 204-2047 y
// 204-2143): ventana de 420 centrada y campo de 372 × 34, con ±2 px al ancho del marco (1093).

const TOLERANCIA = 2;
const cerca = (medido: number, esperado: number, que: string) =>
  expect(Math.abs(medido - esperado), `${que}: ${medido} ≠ ${esperado}`).toBeLessThanOrEqual(TOLERANCIA);

const caja = async (parte: Locator) => {
  const c = await parte.boundingBox();
  if (!c) throw new Error('sin caja');
  return c;
};

for (const [pantalla, boton] of [
  ['Etiquetas', 'Nueva etiqueta'],
  ['Tablero Kanban', 'Nueva columna'],
] as const)
  test(`PL-10 · «${boton}» mide como su huella`, async ({ page }) => {
    await page.setViewportSize({ width: 1093, height: 800 });
    await page.goto('/');
    await page.getByLabel('Correo electrónico').fill('usuario.prueba@example.com');
    await page.getByLabel('Contraseña', { exact: true }).fill('Clave123');
    await page.getByRole('button', { name: 'Iniciar sesión' }).click();
    await page
      .getByRole('navigation', { name: 'Menú principal' })
      .getByRole('button', { name: pantalla })
      .click();
    await page.getByRole('button', { name: boton, exact: true }).click();
    const ventana = page.getByRole('dialog', { name: boton });
    await expect(ventana).toHaveCSS('transform', 'none');
    const v = await caja(ventana);
    cerca(v.width, 420, 'ancho de la ventana');
    cerca(v.x, 337, 'x de la ventana');
    const campo = await caja(ventana.getByLabel('Nombre'));
    cerca(campo.width, 372, 'ancho del campo');
    cerca(campo.height, 34, 'alto del campo');
    // Con el nombre vacío, el error sale bajo el campo y la ventana crece.
    await ventana.getByRole('button', { name: 'Guardar' }).click();
    await expect(ventana.getByText('Este campo es obligatorio.').first()).toBeVisible();
    expect((await caja(ventana)).height).toBeGreaterThan(v.height);
  });

test('PL-10 · ningún color queda cortado en «Nueva columna»', async ({ page }) => {
  await page.setViewportSize({ width: 960, height: 600 });
  await page.goto('/');
  await page.getByLabel('Correo electrónico').fill('usuario.prueba@example.com');
  await page.getByLabel('Contraseña', { exact: true }).fill('Clave123');
  await page.getByRole('button', { name: 'Iniciar sesión' }).click();
  await page
    .getByRole('navigation', { name: 'Menú principal' })
    .getByRole('button', { name: 'Tablero Kanban' })
    .click();
  await page.getByRole('button', { name: 'Nueva columna', exact: true }).first().click();
  const ventana = page.getByRole('dialog', { name: 'Nueva columna' });
  await expect(ventana).toHaveCSS('transform', 'none');
  const v = await caja(ventana);
  const opciones = ventana.getByRole('radio');
  await expect(opciones.first()).toBeVisible();
  for (const opcion of await opciones.all()) {
    const c = await caja(opcion);
    expect(c.x + c.width).toBeLessThanOrEqual(v.x + v.width);
  }
});
