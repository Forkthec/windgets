import { expect, test, type Locator } from '@playwright/test';

// PL-13 · «Mover a» (docs/implementacion/SPEC_Planificador.md PL-13; huella 204-2239): ventana de 420 con el
// desplegable de 372 × 34 y los botones, con ±2 px al ancho del marco (1093).

const TOLERANCIA = 2;
const cerca = (medido: number, esperado: number, que: string) =>
  expect(Math.abs(medido - esperado), `${que}: ${medido} ≠ ${esperado}`).toBeLessThanOrEqual(TOLERANCIA);

const caja = async (parte: Locator) => {
  const c = await parte.boundingBox();
  if (!c) throw new Error('sin caja');
  return c;
};

test('PL-13 · mide como su huella y mueve la tarjeta solo con el teclado', async ({ page }) => {
  await page.setViewportSize({ width: 1093, height: 560 });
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

  await page.getByRole('button', { name: 'Acciones de Entregar ensayo' }).click();
  await page.getByRole('menuitem', { name: 'Mover a' }).click();
  const ventana = page.getByRole('dialog', { name: 'Mover a' });
  await expect(ventana).toHaveCSS('transform', 'none');
  const v = await caja(ventana);
  cerca(v.width, 420, 'ancho de la ventana');
  cerca(v.x, 337, 'x de la ventana');
  const campo = ventana.getByRole('combobox', { name: 'Columna' });
  await expect(campo).toBeFocused();
  const c = await caja(campo);
  cerca(c.width, 372, 'ancho del campo');
  cerca(c.height, 34, 'alto del campo');
  cerca((await caja(ventana.getByTestId('mover-a-guardar'))).height, 36, 'alto de «Guardar»');

  await campo.selectOption({ label: 'En progreso' });
  await campo.press('Tab');
  await page.keyboard.press('Tab');
  await expect(ventana.getByTestId('mover-a-guardar')).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(page.getByRole('region', { name: 'En progreso' }).getByRole('listitem')).toHaveCount(1);
});
