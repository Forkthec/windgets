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

test('AC-ESC · Inicio de sesión (66-4)', async ({ page }) => {
  await comparar(page, [
    ['.wg-selector-modo', 739, 23, 150, 28],
    ['.wg-globo', 196, 183.5, 239, 49],
    ['.wg-cuenta__ilustracion', 139, 246, 356],
    ['.wg-nota', 512.5, 92, 377],
    ['.wg-nota__titulo', 544, 121, 313],
    ['.wg-nota .wg-campo__entrada', 544.5, 218.5, 313, 36],
    ['.wg-nota .wg-boton--principal', 544.5, 375.5, 313, 36],
  ]);
  expect(await page.evaluate(() => document.documentElement.scrollHeight)).toBeLessThanOrEqual(640);
});

test('AC-ESC · Registro (66-162)', async ({ page }) => {
  await page.getByRole('link', { name: 'Regístrate' }).click();
  await expect(page.getByRole('main', { name: 'Registro' })).toBeVisible();
  await comparar(page, [
    ['.wg-selector-modo', 716.5, 20.5, 132.5, 24],
    ['.wg-globo', 240, 171.5, 160],
    ['.wg-nota', 516.5, 64, 332.5],
    ['.wg-nota .wg-campo__entrada', 544.5, 165, 276, 36],
  ]);
});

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
