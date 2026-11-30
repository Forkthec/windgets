import { expect, test, type Locator } from '@playwright/test';

// CF-06 · Windi superpuesto en Configuración (docs/implementacion/SPEC_Configuracion.md CF-06): a 960 × 600 el botón
// flotante queda abajo a la derecha, dentro de la ventana, y no tapa la tarjeta de preferencias.

const caja = async (parte: Locator) => {
  const c = await parte.boundingBox();
  if (!c) throw new Error('sin caja');
  return c;
};

test('CF-06 · el botón de Windi no tapa la tarjeta de Configuración a 960 × 600', async ({ page }) => {
  await page.setViewportSize({ width: 960, height: 600 });
  await page.goto('/');
  await page.getByLabel('Correo electrónico').fill('usuario.prueba@example.com');
  await page.getByLabel('Contraseña', { exact: true }).fill('Clave123');
  await page.getByRole('button', { name: 'Iniciar sesión' }).click();
  await page
    .getByRole('navigation', { name: 'Menú principal' })
    .getByRole('button', { name: 'Configuración' })
    .click();
  await expect(page.getByRole('heading', { level: 1, name: 'Configuración' })).toBeVisible();
  const boton = await caja(page.getByRole('button', { name: 'Windi', exact: true }));
  const tarjeta = await caja(page.getByTestId('marco-tarjeta'));
  expect(boton.x + boton.width).toBeLessThanOrEqual(960);
  expect(boton.y + boton.height).toBeLessThanOrEqual(600);
  const solapa =
    boton.x < tarjeta.x + tarjeta.width &&
    tarjeta.x < boton.x + boton.width &&
    boton.y < tarjeta.y + tarjeta.height &&
    tarjeta.y < boton.y + boton.height;
  expect(solapa, JSON.stringify({ boton, tarjeta })).toBe(false);
});
