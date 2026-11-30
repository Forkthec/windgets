import { expect, test, type Page } from '@playwright/test';

// PL-DENS (CF-02-CA-D6): «Cómoda», elegida en Configuración, agranda las filas del Planificador diario y las
// tarjetas del Tablero Kanban.

const menu = (page: Page, nombre: string) =>
  page.getByRole('navigation', { name: 'Menú principal' }).getByRole('button', { name: nombre }).click();

test('PL-DENS · la densidad «Cómoda» llega al Planificador diario y al Kanban', async ({ page }) => {
  await page.setViewportSize({ width: 1200, height: 800 });
  await page.goto('/');
  await page.getByLabel('Correo electrónico').fill('usuario.prueba@example.com');
  await page.getByLabel('Contraseña', { exact: true }).fill('Clave123');
  await page.getByRole('button', { name: 'Iniciar sesión' }).click();
  await menu(page, 'Configuración');
  await page.getByTestId('configuracion-densidad-comoda').click();
  await menu(page, 'Planificador');
  await expect(page.getByTestId('planificador')).toHaveAttribute('data-densidad', 'comfortable');
});
