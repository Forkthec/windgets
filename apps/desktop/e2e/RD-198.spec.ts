import { expect, test } from '@playwright/test';

// RD-198 · El marco se amplía en proporción al prototipo (1093 × 560). El servidor de pruebas arranca sin escala; esta
// prueba la activa a propósito.

test('RD-198 · a 2186 × 1120 el marco se escala al doble y la barra llega al fondo', async ({ page }) => {
  await page.addInitScript(() => {
    (window as unknown as Record<string, boolean>).__WG_CON_ESCALA__ = true;
  });
  await page.setViewportSize({ width: 2186, height: 1120 });
  await page.goto('/');
  await page.getByLabel('Correo electrónico').fill('usuario.prueba@example.com');
  await page.getByLabel('Contraseña', { exact: true }).fill('Clave123');
  await page.getByRole('button', { name: 'Iniciar sesión' }).click();
  await expect(page.locator('body')).toHaveAttribute('data-sesion', '');
  await expect(page.locator('body')).toHaveCSS('--wgm-escala', '2');
  const barra = await page.getByTestId('marco-barra').boundingBox();
  expect(Math.round(barra?.width ?? 0)).toBe(352); // 176 × 2
  const salir = await page.getByTestId('barra-cerrar-sesion').boundingBox();
  expect(Math.abs((salir?.y ?? 0) + (salir?.height ?? 0) - (1120 - 40))).toBeLessThanOrEqual(2);
});
