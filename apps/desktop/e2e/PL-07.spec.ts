import { expect, test, type Locator, type Page } from '@playwright/test';
import { TAMANOS } from './geometria/arnes';

// PL-07 · Reportes (docs/implementacion/SPEC_Planificador.md PL-07; huellas 204-1005 y 204-1766): cajas con ±2 px, que
// nada desplace la página con la lista de un estado abierta y el globo de la gráfica, que necesitan un navegador real.

const TOLERANCIA = 2;
const cerca = (medido: number, esperado: number, que: string) =>
  expect(Math.abs(medido - esperado), `${que}: ${medido} ≠ ${esperado}`).toBeLessThanOrEqual(TOLERANCIA);

async function entrar(page: Page, tamano: { width: number; height: number }) {
  await page.setViewportSize(tamano);
  await page.clock.setFixedTime(new Date(2026, 10, 24, 14, 25, 0));
  await page.goto('/');
  await page.getByLabel('Correo electrónico').fill('usuario.prueba@example.com');
  await page.getByLabel('Contraseña', { exact: true }).fill('Clave123');
  await page.getByRole('button', { name: 'Iniciar sesión' }).click();
  const menu = page.getByRole('navigation', { name: 'Menú principal' });
  await menu.getByRole('button', { name: 'Tablero Kanban' }).click();
  for (let i = 1; i <= 6; i++) {
    await page.getByRole('button', { name: 'Nueva tarjeta' }).click();
    await page.getByLabel('Título').fill(`Entrega ${i}`);
    await page.getByRole('textbox', { name: 'Fecha límite' }).fill('24/11/2026');
    await page.getByRole('button', { name: 'Guardar' }).click();
    await expect(page.getByRole('dialog')).toHaveCount(0);
  }
  await menu.getByRole('button', { name: 'Reportes' }).click();
  await expect(page.getByTestId('reportes-anillo')).toBeVisible();
}

const caja = async (parte: Locator) => {
  const c = await parte.boundingBox();
  if (!c) throw new Error('sin caja');
  return c;
};

const sinDesplazamiento = (page: Page) =>
  page.evaluate(() => {
    const pantalla = document.querySelector('.wg-ventana-principal__pantalla');
    return (
      document.documentElement.scrollWidth <= window.innerWidth &&
      document.documentElement.scrollHeight <= window.innerHeight &&
      !!pantalla &&
      pantalla.scrollHeight <= pantalla.clientHeight + 1
    );
  });

for (const tamano of TAMANOS)
  test(`PL-07 · tarjetas de la huella 204-1005 (${tamano.width}×${tamano.height})`, async ({ page }) => {
    await entrar(page, tamano);
    const completadas = await caja(page.getByTestId('reportes-completadas'));
    const tasa = await caja(page.getByTestId('reportes-cumplimiento'));
    const estados = await caja(page.getByTestId('reportes-estados'));
    // La fila reparte el ancho como 530 y 327, con separación 12.
    cerca(tasa.x - (completadas.x + completadas.width), 12, 'separación de la fila');
    cerca(completadas.width, ((estados.width - 12) * 530) / 857, 'ancho de «Tarjetas completadas»');
    cerca(tasa.y, completadas.y, 'y de «Tasa de cumplimiento»');
    cerca(completadas.height, 180, 'alto de la fila');
    cerca(estados.y - (completadas.y + completadas.height), 12, 'separación de las filas');
    cerca(estados.x + estados.width, tasa.x + tasa.width, 'borde derecho de los estados');
    // A 600 de alto las tarjetas se encogen para que todo quepa.
    if (tamano.height >= 800) cerca(estados.height, 192, 'alto de los estados');
    else expect(estados.height).toBeLessThanOrEqual(192);
    const anillo = await caja(page.getByTestId('reportes-anillo'));
    cerca(anillo.x - estados.x, 16, 'x del anillo');
    cerca(anillo.y - estados.y, 64, 'y del anillo');
    cerca(anillo.width, 120, 'ancho del anillo');
    cerca(anillo.height, 120, 'alto del anillo');
    expect(await sinDesplazamiento(page)).toBe(true);

    // Cada punto conserva el foco al mostrar su globo.
    const punto = page.getByRole('img', { name: '24 nov · 0 tarjetas completadas' });
    await punto.focus();
    await expect(page.getByTestId('reportes-globo')).toHaveText('24 nov · 0 tarjetas completadas');
    await expect(punto).toBeFocused();

    // La lista de un estado ocupa el alto que queda y no desplaza la pantalla.
    await page.getByRole('button', { name: /^Pendientes ·/ }).click();
    const lista = page.getByTestId('reportes-lista-estado');
    await expect(lista.getByRole('listitem')).toHaveCount(6);
    const l = await caja(lista);
    expect(l.y + l.height).toBeLessThanOrEqual(tamano.height);
    expect(await sinDesplazamiento(page)).toBe(true);

    // El desplegable de etiquetas mide 298 y cabe en la ventana.
    const filtrar = page.getByRole('button', { name: 'Filtrar etiqueta' });
    if (await filtrar.isEnabled()) {
      await filtrar.click();
      const panel = await caja(page.getByTestId('reportes-filtro'));
      cerca(panel.width, 298, 'ancho del filtro');
      expect(panel.x + panel.width).toBeLessThanOrEqual(tamano.width);
    }
  });
