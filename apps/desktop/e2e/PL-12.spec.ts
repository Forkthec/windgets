import { expect, test, type Locator } from '@playwright/test';

// PL-12 · Detalle de tarjeta (docs/implementacion/SPEC_Planificador.md PL-12; huellas 204-1849 y 2148-26896):
// ventana de 560, «Eliminar» de 44 × 44 y los textos sin datos.

const caja = async (parte: Locator) => {
  const c = await parte.boundingBox();
  if (!c) throw new Error('sin caja');
  return c;
};

test('PL-12 · medidas, textos sin datos y destinos de «Editar» y «Eliminar»', async ({ page }) => {
  await page.setViewportSize({ width: 1093, height: 800 });
  await page.goto('/');
  await page.getByLabel('Correo electrónico').fill('usuario.prueba@example.com');
  await page.getByLabel('Contraseña', { exact: true }).fill('Clave123');
  await page.getByRole('button', { name: 'Iniciar sesión' }).click();
  await page
    .getByRole('navigation', { name: 'Menú principal' })
    .getByRole('button', { name: 'Tablero Kanban' })
    .click();
  await page.getByRole('button', { name: 'Nueva tarjeta' }).click();
  await page.getByLabel('Título').fill('Entregar ensayo');
  await page.getByRole('textbox', { name: 'Fecha límite' }).fill('31/12/2099');
  await page.getByRole('button', { name: 'Guardar' }).click();
  await expect(page.getByRole('dialog')).toHaveCount(0);

  await page.locator('.wg-tarjeta__titulo', { hasText: 'Entregar ensayo' }).click();
  const detalle = page.getByRole('dialog', { name: 'Detalle de tarjeta' });
  await expect(detalle).toHaveCSS('transform', 'none');
  expect(Math.abs((await caja(detalle)).width - 560)).toBeLessThanOrEqual(2);
  const eliminar = detalle.getByTestId('detalle-eliminar');
  const c = await caja(eliminar);
  expect(Math.abs(c.width - 44)).toBeLessThanOrEqual(2);
  expect(Math.abs(c.height - 44)).toBeLessThanOrEqual(2);
  for (const texto of ['Sin prioridad', 'Sin etiquetas', 'Sin descripción'])
    await expect(detalle.getByText(texto)).toBeVisible();

  await detalle.getByTestId('detalle-editar').click();
  const formulario = page.getByRole('dialog', { name: /^(Nueva|Editar) tarjeta$/ });
  await expect(formulario.getByLabel('Título')).toHaveValue('Entregar ensayo');
  // Cancelar la edición vuelve al Detalle.
  await page.keyboard.press('Escape');
  await eliminar.click();
  await expect(page.getByText('¿Deseas eliminar la tarjeta')).toBeVisible();
});
