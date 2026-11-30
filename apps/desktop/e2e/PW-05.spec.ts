import { expect, test, type Locator } from '@playwright/test';

// PW-05 · El botón flotante de Windi no tapa las acciones del tema en Personalización.

const caja = async (parte: Locator) => {
  const c = await parte.boundingBox();
  if (!c) throw new Error('sin caja');
  return c;
};

for (const [ancho, alto] of [
  [1093, 640],
  [960, 600],
] as const) {
  test(`PW-05 · Windi no tapa «Aplicar» a ${ancho} × ${alto}`, async ({ page }) => {
    await page.setViewportSize({ width: ancho, height: alto });
    await page.goto('/');
    await page.getByLabel('Correo electrónico').fill('usuario.prueba@example.com');
    await page.getByLabel('Contraseña', { exact: true }).fill('Clave123');
    await page.getByRole('button', { name: 'Iniciar sesión' }).click();
    await page
      .getByRole('navigation', { name: 'Menú principal' })
      .getByRole('button', { name: 'Personalización', exact: true })
      .click();
    const aplicar = page.getByRole('button', { name: 'Aplicar', exact: true });
    await aplicar.scrollIntoViewIfNeeded();
    const a = await caja(aplicar);
    const w = await caja(page.getByTestId('windi-flotante'));
    const solapa = a.x < w.x + w.width && w.x < a.x + a.width && a.y < w.y + w.height && w.y < a.y + a.height;
    expect(solapa, JSON.stringify({ a, w })).toBe(false);
  });
}
