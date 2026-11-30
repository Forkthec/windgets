import { expect, test } from '@playwright/test';

// PL-10 · En «Nueva columna», los nueve colores del catálogo caben dentro de la ventana.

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
  await page.getByRole('button', { name: 'Nueva columna' }).first().click();
  const ventana = await page.getByRole('dialog').boundingBox();
  if (!ventana) throw new Error('sin ventana');
  const opciones = page.getByRole('dialog').getByRole('radio');
  await expect(opciones.first()).toBeVisible();
  for (const opcion of await opciones.all()) {
    const c = await opcion.boundingBox();
    if (!c) throw new Error('sin caja');
    expect(c.x + c.width).toBeLessThanOrEqual(ventana.x + ventana.width);
  }
});
