import { expect, test, type Page } from '@playwright/test';
import { TAMANOS } from './geometria/arnes';

// PL-02 · Tablero Kanban (docs/implementacion/SPEC_Planificador.md PL-02; huella 204-704; RD-140): cajas de la huella
// con ±2 px y el arrastre con el teclado (S7), que necesita un navegador real.

const TOLERANCIA = 2;
const cerca = (medido: number, esperado: number, que: string) =>
  expect(Math.abs(medido - esperado), `${que}: ${medido} ≠ ${esperado}`).toBeLessThanOrEqual(TOLERANCIA);

async function entrar(page: Page, tamano: { width: number; height: number }, titulos: string[]) {
  await page.setViewportSize(tamano);
  await page.addInitScript(() => {
    (window as unknown as Record<string, boolean>).__WG_SIN_ESCALA__ = true; // RD-198: medir 1:1 contra el Figma
  });
  await page.goto('/');
  await page.getByLabel('Correo electrónico').fill('usuario.prueba@example.com');
  await page.getByLabel('Contraseña', { exact: true }).fill('Clave123');
  await page.getByRole('button', { name: 'Iniciar sesión' }).click();
  await page
    .getByRole('navigation', { name: 'Menú principal' })
    .getByRole('button', { name: 'Tablero Kanban' })
    .click();
  await expect(page.getByRole('region', { name: 'Hecho' })).toBeVisible();
  const hoy = new Date();
  const fecha = `${String(hoy.getDate()).padStart(2, '0')}/${String(hoy.getMonth() + 1).padStart(2, '0')}/${hoy.getFullYear()}`;
  for (const titulo of titulos) {
    await page.getByRole('button', { name: 'Nueva tarjeta' }).click();
    await page.getByLabel('Título').fill(titulo);
    await page.getByRole('textbox', { name: 'Fecha límite' }).fill(fecha);
    await page.getByRole('button', { name: 'Guardar' }).click();
    await expect(page.getByRole('dialog')).toHaveCount(0);
  }
}

const caja = async (page: Page, nombre: string) => {
  const c = await page.getByRole('region', { name: nombre }).boundingBox();
  if (!c) throw new Error(`${nombre} no está`);
  return c;
};

for (const tamano of TAMANOS)
  test(`PL-02 · geometría de la huella 204-704 (${tamano.width}×${tamano.height})`, async ({ page }) => {
    await entrar(page, tamano, ['Pagar el gimnasio', 'Responder correo']);
    // A 1200 miden 259; si no caben (960), las tres se estrechan por igual sin bajar de 200 (D-10).
    const ancho = Math.min(259, (tamano.width - 176 - 48 - 56 - 36) / 3);
    expect(ancho).toBeGreaterThanOrEqual(200);
    for (const [i, nombre] of ['Por hacer', 'En progreso', 'Hecho'].entries()) {
      const c = await caja(page, nombre);
      cerca(c.x, 200 + (ancho + 12) * i, `x de ${nombre}`);
      cerca(c.y, 104, `y de ${nombre}`);
      cerca(c.width, ancho, `ancho de ${nombre}`);
      // P132: la columna mide lo que sus tarjetas, sin pasar del alto del tablero.
      expect(c.y + c.height).toBeLessThanOrEqual(tamano.height - 22);
    }
    const tarjetas = page.getByRole('region', { name: 'Por hacer' }).getByRole('listitem');
    for (const [k, tarjeta] of (await tarjetas.all()).entries()) {
      const c = await tarjeta.boundingBox();
      cerca(c?.x ?? 0, 209, `x de la tarjeta ${k + 1}`);
      cerca(c?.width ?? 0, ancho - 18, `ancho de la tarjeta ${k + 1}`);
      cerca(c?.y ?? 0, 152 + 78 * k, `y de la tarjeta ${k + 1}`);
      cerca(c?.height ?? 0, 70, `alto de la tarjeta ${k + 1}`);
    }
    const nueva = await page.getByRole('button', { name: 'Nueva columna' }).boundingBox();
    cerca(nueva?.x ?? 0, 200 + (ancho + 12) * 3, 'x de «Nueva columna»');
    cerca(nueva?.width ?? 0, 56, 'ancho de «Nueva columna»');
    const vista = await page.getByRole('group', { name: 'Vista de las tarjetas' }).boundingBox();
    cerca(vista?.y ?? 0, 48, 'y del selector de vista');
    cerca(vista?.width ?? 0, 75, 'ancho del selector de vista');
    cerca(vista?.height ?? 0, 36, 'alto del selector de vista');
    cerca((vista?.x ?? 0) + (vista?.width ?? 0), tamano.width - 24, 'borde derecho del selector de vista');
    await expect(page.getByRole('region', { name: 'Hecho' })).toHaveCSS('border-top-left-radius', '12px');
    await expect(tarjetas.first()).toHaveCSS('border-top-left-radius', '6px');
    // La página no se desplaza: solo el tablero y las listas.
    expect(
      await page.evaluate(
        () =>
          document.documentElement.scrollWidth <= window.innerWidth &&
          document.documentElement.scrollHeight <= window.innerHeight,
      ),
    ).toBe(true);
  });

const titulos = (page: Page, columna: string) =>
  page.getByRole('region', { name: columna }).locator('.wg-tarjeta__titulo');

test('PL-02 (S7) · una tarjeta cambia de columna solo con el teclado y se anuncia', async ({ page }) => {
  await entrar(page, TAMANOS[0], ['Entregar informe']);
  const tarjeta = page.getByRole('region', { name: 'Por hacer' }).getByRole('listitem');
  await tarjeta.focus();
  await page.keyboard.press('Space');
  await expect(page.locator('[id^="DndLiveRegion"]')).toHaveText('Tarjeta levantada');
  await page.waitForTimeout(100);
  await page.keyboard.press('ArrowRight');
  await expect(page.locator('[id^="DndLiveRegion"]')).toHaveText(
    'Tarjeta movida a la columna En progreso, posición 1',
  );
  await page.keyboard.press('Space');
  await expect(titulos(page, 'En progreso')).toHaveText(['Entregar informe']);
  await expect(titulos(page, 'Por hacer')).toHaveCount(0);
  await expect(page.locator('.wg-asentando')).toHaveCount(0);
});

test('PL-02 (S7) · Escape cancela el arrastre con el teclado y no mueve nada', async ({ page }) => {
  await entrar(page, TAMANOS[0], ['Entregar informe']);
  const tarjeta = page.getByRole('region', { name: 'Por hacer' }).getByRole('listitem');
  await tarjeta.focus();
  await page.keyboard.press('Space');
  await page.waitForTimeout(100);
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('Escape');
  await expect(page.locator('[id^="DndLiveRegion"]')).toHaveText('Movimiento cancelado');
  await expect(titulos(page, 'Por hacer')).toHaveText(['Entregar informe']);
  await expect(titulos(page, 'En progreso')).toHaveCount(0);
});

test('PL-02 (S7) · una columna cambia de lugar con el teclado', async ({ page }) => {
  await entrar(page, TAMANOS[0], []);
  const encabezado = page.getByRole('region', { name: 'En progreso' }).getByRole('heading');
  await encabezado.focus();
  await page.keyboard.press('Space');
  await page.waitForTimeout(100);
  await page.keyboard.press('ArrowRight');
  // El destino ya es el nuevo cuando se anuncia: solo entonces se suelta.
  await expect(page.locator('[id^="DndLiveRegion"]')).toHaveText('Columna movida a la posición 3');
  await page.keyboard.press('Space');
  await expect(page.getByRole('heading', { level: 2 })).toHaveText([/Por hacer/, /Hecho/, /En progreso/]);
});

test('PL-02 · Enter sobre la tarjeta abre su detalle y al cerrarlo el foco vuelve a ella', async ({
  page,
}) => {
  await entrar(page, TAMANOS[0], ['Entregar informe']);
  const tarjeta = page.getByRole('region', { name: 'Por hacer' }).getByRole('listitem');
  await tarjeta.focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('dialog', { name: 'Detalle de tarjeta' })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(tarjeta).toBeFocused();
});
