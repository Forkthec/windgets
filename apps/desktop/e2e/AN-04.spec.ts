import { expect, test } from '@playwright/test';

// AN-04 · A-10 y A-11 (ANIMACIONES.md): el panel de Windi entra y sale con una transición y, cerrado, no se ve.

test('AN-04 · el panel de Windi anima su entrada y su salida y queda oculto al cerrar', async ({ page }) => {
  await page.goto('/');
  await page.getByLabel('Correo electrónico').fill('usuario.prueba@example.com');
  await page.getByLabel('Contraseña', { exact: true }).fill('Clave123');
  await page.getByRole('button', { name: 'Iniciar sesión' }).click();
  await page.getByRole('button', { name: 'Windi', exact: true }).click();
  const panel = page.getByTestId('windi-panel');
  await expect(panel).toBeVisible();
  const transicion = await panel.evaluate((e) => getComputedStyle(e).transitionProperty);
  expect(transicion).toContain('opacity');
  expect(transicion).toContain('transform');
  await expect(panel).toHaveCSS('opacity', '1');
  await page.keyboard.press('Escape');
  await expect(panel).toBeHidden();
});
