import { expect, test, type Locator } from '@playwright/test';

// PL-11 · Formulario de tarjeta (docs/implementacion/SPEC_Planificador.md PL-11; huella 204-1915): 560 de ancho, las
// fichas de 22 de alto y, a 960 × 600 con todos los errores, los botones a la vista y solo el cuerpo con scroll.

const TOLERANCIA = 2;
const cerca = (medido: number, esperado: number, que: string) =>
  expect(Math.abs(medido - esperado), `${que}: ${medido} ≠ ${esperado}`).toBeLessThanOrEqual(TOLERANCIA);

const caja = async (parte: Locator) => {
  const c = await parte.boundingBox();
  if (!c) throw new Error('sin caja');
  return c;
};

for (const tamano of [
  { width: 1093, height: 800 },
  { width: 960, height: 600 },
])
  test(`PL-11 · medidas y errores del formulario (${tamano.width}×${tamano.height})`, async ({ page }) => {
    await page.setViewportSize(tamano);
    await page.goto('/');
    await page.getByLabel('Correo electrónico').fill('usuario.prueba@example.com');
    await page.getByLabel('Contraseña', { exact: true }).fill('Clave123');
    await page.getByRole('button', { name: 'Iniciar sesión' }).click();
    const menu = page.getByRole('navigation', { name: 'Menú principal' });
    await menu.getByRole('button', { name: 'Etiquetas' }).click();
    await page.getByRole('button', { name: 'Nueva etiqueta', exact: true }).click();
    const nueva = page.getByRole('dialog', { name: 'Nueva etiqueta' });
    await nueva.getByLabel('Nombre').fill('Proyecto');
    await nueva.getByRole('radio', { name: 'Azul' }).check();
    await nueva.getByRole('button', { name: 'Guardar' }).click();
    await expect(nueva).toHaveCount(0);

    await menu.getByRole('button', { name: 'Tablero Kanban' }).click();
    await page.getByRole('button', { name: 'Nueva tarjeta' }).click();
    const ventana = page.getByRole('dialog', { name: /^(Nueva|Editar) tarjeta$/ });
    await expect(ventana).toHaveCSS('transform', 'none');
    cerca((await caja(ventana)).width, 560, 'ancho de la ventana');
    await ventana.getByRole('button', { name: 'Etiquetas asignadas' }).click();
    await ventana.getByLabel('Proyecto').check();
    const ficha = ventana.locator('.wg-chip--etiqueta');
    cerca((await caja(ficha)).height, 22, 'alto de la ficha');
    await expect(ficha).toHaveCSS('border-top-left-radius', '11px');

    await ventana.getByRole('textbox', { name: 'Fecha límite' }).fill('31/02/2026');
    await ventana.getByLabel('Descripción').fill('a'.repeat(1001));
    await ventana.getByTestId('tarjeta-guardar').click();
    await expect(ventana.getByText('Este campo es obligatorio.').first()).toBeVisible();
    await expect(ventana.getByText('Diligencia una fecha válida.')).toBeVisible();
    await expect(ventana.getByText('La descripción no puede superar los 1000 caracteres.')).toBeAttached();
    const v = await caja(ventana);
    expect(v.y).toBeGreaterThanOrEqual(30);
    expect(v.y + v.height).toBeLessThanOrEqual(tamano.height - 30);
    await expect(ventana.getByTestId('tarjeta-guardar')).toBeInViewport();
    await expect(ventana.getByTestId('tarjeta-cancelar')).toBeInViewport();
  });
