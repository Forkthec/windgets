import { expect, test, type Page } from '@playwright/test';

// AC-ESC (docs/implementacion/SPEC_Cuenta_y_Acceso.md AC-01, tabla 3; huellas 66-4, 66-162 y 84-22): las pantallas de
// cuenta a la escala del Figma vigente, con ±2 px en el ancho del marco (1093).

const TOLERANCIA = 2;
async function medir(page: Page, selector: string) {
  const parte = page.locator(selector).first();
  await expect(parte).toBeVisible();
  await page.evaluate(async () => {
    await document.fonts.ready;
  });
  const c = await parte.boundingBox();
  if (!c) throw new Error(`${selector} no se ve`);
  return c;
}
async function comparar(page: Page, partes: [string, number, number, number, number?][]) {
  for (const [selector, x, y, w, h] of partes) {
    const c = await medir(page, selector);
    for (const [medido, esperado, que] of [
      [c.x, x, 'x'],
      [c.y, y, 'y'],
      [c.width, w, 'ancho'],
      ...(h === undefined ? [] : [[c.height, h, 'alto'] as const]),
    ] as const)
      expect(
        Math.abs(medido - esperado),
        `${que} de ${selector}: ${medido} ≠ ${esperado}`,
      ).toBeLessThanOrEqual(TOLERANCIA);
  }
}

test.beforeEach(async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'light' });
  await page.setViewportSize({ width: 1093, height: 640 });
  await page.goto('/');
});

for (const registro of [false, true]) {
  test('RD-189 · composición centrada ' + (registro ? 'Registro' : 'Inicio'), async ({ page }) => {
    if (registro) await page.getByRole('link', { name: 'Regístrate' }).click();
    for (const viewport of [
      { width: 1093, height: 640 },
      { width: 1920, height: 1080 },
      { width: 960, height: 600 },
    ]) {
      await page.setViewportSize(viewport);
      const cuerpo = await medir(page, '.wg-cuenta__cuerpo');
      const nota = await medir(page, '.wg-nota');
      const cabecera = await medir(page, '.wg-cuenta__cabecera');
      const izquierda = viewport.width < 1000 ? nota.x : (await medir(page, '.wg-cuenta__windi')).x;
      expect(Math.abs((izquierda + nota.x + nota.width) / 2 - viewport.width / 2)).toBeLessThanOrEqual(2);
      expect(nota.y).toBeGreaterThanOrEqual(cabecera.y + cabecera.height + 39);
      if (viewport.height === 1080) {
        const arriba = cuerpo.y - (cabecera.y + cabecera.height + 40);
        const abajo = viewport.height - 24 - (cuerpo.y + cuerpo.height);
        expect(Math.abs(arriba - abajo)).toBeLessThanOrEqual(2);
      }
      expect((await medir(page, '.wg-nota .wg-campo__entrada')).height).toBe(registro ? 27 : 36);
      await page.locator('.wg-nota .wg-boton--principal').scrollIntoViewIfNeeded();
      await expect(page.locator('.wg-nota .wg-boton--principal')).toBeInViewport();
    }
  });
}

test('AC-ESC · Recuperar contraseña (84-22)', async ({ page }) => {
  await page.getByRole('link', { name: '¿Olvidaste tu contraseña?' }).click();
  await expect(page.getByRole('main', { name: 'Recuperar contraseña' })).toBeVisible();
  await comparar(page, [
    ['.wg-nota', 344.5, 93.5, 404],
    ['.wg-paso-centrado__regresar', 364.5, 139.5, 32, 32],
    ['.wg-nota .wg-campo__entrada', 370, 246, 353, 36],
  ]);
  const boton = await medir(page, '.wg-nota .wg-boton--principal');
  expect(Math.abs(boton.x + boton.width - 723)).toBeLessThanOrEqual(TOLERANCIA);
});
