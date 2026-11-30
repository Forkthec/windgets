import { expect, test, type Page } from '@playwright/test';
import { TAMANOS } from './geometria/arnes';

// PL-04 · Panel del día (docs/implementacion/SPEC_Planificador.md PL-04; huella 204-1316): ancho, filas y que solo la
// lista se desplaza, que necesitan un navegador real.

const TOLERANCIA = 2;
const cerca = (medido: number, esperado: number, que: string) =>
  expect(Math.abs(medido - esperado), `${que}: ${medido} ≠ ${esperado}`).toBeLessThanOrEqual(TOLERANCIA);

async function entrar(page: Page, tamano: { width: number; height: number }) {
  await page.setViewportSize(tamano);
  await page.clock.setFixedTime(new Date(2026, 10, 14, 14, 25, 0));
  await page.goto('/');
  await page.getByLabel('Correo electrónico').fill('usuario.prueba@example.com');
  await page.getByLabel('Contraseña', { exact: true }).fill('Clave123');
  await page.getByRole('button', { name: 'Iniciar sesión' }).click();
  await page
    .getByRole('navigation', { name: 'Menú principal' })
    .getByRole('button', { name: 'Calendario' })
    .click();
  await expect(page.getByRole('grid', { name: 'Noviembre 2026' })).toBeVisible();
}

const caja = async (page: Page, id: string) => {
  const c = await page.getByTestId(id).first().boundingBox();
  if (!c) throw new Error(`${id} no está`);
  return c;
};

for (const tamano of TAMANOS)
  test(`PL-04 · panel y filas de la huella 204-1316 (${tamano.width}×${tamano.height})`, async ({ page }) => {
    await entrar(page, tamano);
    await page.getByTestId('calendario-dia-2026-11-20').getByRole('button').click();
    const panel = page.getByTestId('panel-del-dia');
    await expect(panel.getByRole('heading', { name: 'Viernes, 20 de noviembre' })).toBeFocused();
    await expect(panel.getByText('No tienes tarjetas para este día.')).toBeVisible();
    // Más tarjetas de las que caben, creadas desde el panel con la fecha del día.
    const total = 14;
    for (let i = 1; i <= total; i++) {
      await page.getByTestId('panel-del-dia-nueva').click();
      await expect(page.getByRole('textbox', { name: 'Fecha límite' })).toHaveValue('20/11/2026');
      await page.getByLabel('Título').fill(`Tarjeta ${i}`);
      await page.getByRole('button', { name: 'Guardar' }).click();
      await expect(page.getByRole('dialog')).toHaveCount(0);
    }
    // El núcleo simulado no emite `cards_changed`: se vuelve a abrir el panel para leer el día.
    await panel.getByRole('button', { name: 'Cerrar' }).click();
    await page.getByTestId('calendario-dia-2026-11-20').getByRole('button').click();
    const filas = panel.getByRole('listitem');
    await expect(filas).toHaveCount(total);

    const p = await caja(page, 'panel-del-dia');
    cerca(p.width, 325, 'ancho del panel');
    expect(p.x + p.width).toBeLessThanOrEqual(tamano.width);
    const [a, b] = [await filas.nth(0).boundingBox(), await filas.nth(1).boundingBox()];
    cerca(a?.width ?? 0, 293, 'ancho de la fila');
    cerca(a?.height ?? 0, 34, 'alto de la fila');
    cerca((b?.y ?? 0) - (a?.y ?? 0), 38, 'paso de las filas');
    // Solo la lista se desplaza.
    expect(
      await page.getByTestId('panel-del-dia-lista').evaluate((l) => l.scrollHeight > l.clientHeight),
    ).toBe(true);
    expect(
      await page.evaluate(
        () =>
          document.documentElement.scrollWidth <= window.innerWidth &&
          document.documentElement.scrollHeight <= window.innerHeight,
      ),
    ).toBe(true);
    await expect(page.getByTestId('panel-del-dia-nueva')).toBeInViewport();
  });
