import { expect, test, type Page } from '@playwright/test';
import { TAMANOS } from './geometria/arnes';

// PL-01 · Base del Planificador diario (docs/implementacion/SPEC_Planificador.md PL-01; MB-08; huella 204-622;
// RD-136). Cajas de la huella con ±2 px a 1200 × 800 y 960 × 600, y la pantalla sin desplazamiento.

const TOLERANCIA = 2;

async function entrar(page: Page, tamano: { width: number; height: number }, titulos: string[]) {
  await page.setViewportSize(tamano);
  await page.addInitScript(() => {
    (window as unknown as Record<string, boolean>).__WG_SIN_ESCALA__ = true; // RD-198: medir 1:1 contra el Figma
  });
  await page.goto('/');
  await page.getByLabel('Correo electrónico').fill('usuario.prueba@example.com');
  await page.getByLabel('Contraseña', { exact: true }).fill('Clave123');
  await page.getByRole('button', { name: 'Iniciar sesión' }).click();
  await expect(page.getByTestId('saludo-titulo')).toHaveText('Hola, Prueba');
  for (const titulo of titulos) {
    await page.getByRole('button', { name: 'Nueva tarjeta' }).click();
    await page.getByLabel('Título').fill(titulo);
    await page.getByRole('button', { name: 'Guardar' }).click();
    await expect(page.getByRole('dialog')).toHaveCount(0);
  }
  await expect(page.getByTestId('planificador-lista').getByRole('listitem')).toHaveCount(titulos.length);
}

const caja = async (page: Page, testid: string) => {
  const c = await page.getByTestId(testid).boundingBox();
  if (!c) throw new Error(`${testid} no está en la pantalla`);
  return c;
};

const cerca = (medido: number, esperado: number, que: string) =>
  expect(Math.abs(medido - esperado), `${que}: ${medido} ≠ ${esperado}`).toBeLessThanOrEqual(TOLERANCIA);

const sinDesplazamiento = (page: Page) =>
  page.evaluate(() => {
    const pantalla = document.querySelector<HTMLElement>('[data-testid="marco-tarjeta"]');
    const raiz = document.documentElement;
    return (
      raiz.scrollHeight <= window.innerHeight &&
      raiz.scrollWidth <= window.innerWidth &&
      !!pantalla &&
      pantalla.scrollHeight <= pantalla.clientHeight
    );
  });

for (const tamano of TAMANOS)
  test(`PL-01 · geometría de la huella 204-622 (${tamano.width}×${tamano.height})`, async ({ page }) => {
    await entrar(page, tamano, ['Revisar los bocetos', 'Preparar la entrega']);

    const hola = await caja(page, 'saludo-titulo');
    cerca(hola.x, 201, 'x del saludo');
    cerca(hola.y, 104, 'y del saludo');
    cerca(hola.height, 26, 'alto del saludo');
    const fecha = await caja(page, 'saludo-fecha');
    cerca(fecha.x, 201, 'x de la fecha');
    cerca(fecha.y, 131, 'y de la fecha');
    cerca(fecha.height, 18, 'alto de la fecha');

    const completadas = await page.getByText('Completadas: 0 de 2').boundingBox();
    cerca(completadas?.x ?? 0, 201, 'x de «Completadas»');
    cerca(completadas?.y ?? 0, 162, 'y de «Completadas»');
    const barra = await caja(page, 'planificador-barra');
    cerca(barra.x, 350, 'x de la barra');
    cerca(barra.y, 167, 'y de la barra');
    cerca(barra.width, 365, 'ancho de la barra');
    cerca(barra.height, 7, 'alto de la barra');

    const lista = await caja(page, 'planificador-lista');
    cerca(lista.x, 201, 'x de la lista');
    cerca(lista.y, 186, 'y de la lista');
    cerca(lista.width, 529, 'ancho de la lista');
    const filas = page.getByTestId('planificador-lista').getByRole('listitem');
    for (const [i, fila] of (await filas.all()).entries()) {
      const c = await fila.boundingBox();
      cerca(c?.y ?? 0, 186 + 46 * i, `y de la fila ${i + 1}`);
      cerca(c?.height ?? 0, 44, `alto de la fila ${i + 1}`);
      cerca(c?.width ?? 0, 529, `ancho de la fila ${i + 1}`);
      const casilla = await fila.getByRole('checkbox').boundingBox();
      cerca(casilla?.x ?? 0, 213, 'x de la casilla');
      cerca(casilla?.width ?? 0, 18, 'ancho de la casilla');
      const titulo = await fila.locator('.wg-tarjeta__titulo').boundingBox();
      cerca(titulo?.x ?? 0, 241, 'x del título');
    }
    await expect(filas.first()).toHaveCSS('border-top-left-radius', '9px');
    await expect(page.locator('.wg-planificador__hola')).toHaveCSS('font-weight', '700');
    await expect(page.locator('.wg-planificador__hola')).toHaveCSS('font-size', '19px');
    await expect(fila1(page).locator('.wg-tarjeta__titulo')).toHaveCSS('font-size', '14px');
    await expect(fila1(page).locator('.wg-planificador__datos')).toHaveCSS('font-size', '12px');
    // El contenido va sobre el fondo, sin la tarjeta del marco.
    await expect(page.getByTestId('marco-tarjeta')).toHaveCSS('border-top-width', '0px');
    await expect(page.getByTestId('marco-tarjeta')).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
    expect(await sinDesplazamiento(page)).toBe(true);
  });

const fila1 = (page: Page) => page.getByTestId('planificador-lista').getByRole('listitem').first();

test('PL-01c · «Próximas a vencer» en (751, 104), 317 × 154, con filas de 30 (1200×800)', async ({
  page,
}) => {
  await entrar(page, TAMANOS[0], ['Exposición', 'Revisar', 'Entrega final', 'Cuarta']);
  const panel = await caja(page, 'planificador-proximas');
  cerca(panel.x, 751, 'x del panel');
  cerca(panel.y, 104, 'y del panel');
  cerca(panel.width, 317, 'ancho del panel');
  cerca(panel.height, 154, 'alto del panel');
  const seccion = page.getByTestId('planificador-proximas');
  const titulo = await seccion.getByRole('heading').boundingBox();
  cerca(titulo?.x ?? 0, 763, 'x del título');
  cerca(titulo?.y ?? 0, 116, 'y del título');
  const filas = seccion.getByRole('button');
  await expect(filas).toHaveCount(3);
  for (const [i, fila] of (await filas.all()).entries()) {
    const nombre = await fila.locator('.wg-proximas__nombre').boundingBox();
    cerca(nombre?.x ?? 0, 766, `x de la fila ${i + 1}`);
    cerca(nombre?.y ?? 0, 153 + 30 * i, `y de la fila ${i + 1}`);
    const icono = await fila.locator('.wg-icono').boundingBox();
    cerca(icono?.x ?? 0, 1042, `x del ícono ${i + 1}`);
    cerca(icono?.width ?? 0, 14, `ancho del ícono ${i + 1}`);
  }
  // Enter abre el Detalle y al cerrarlo el foco vuelve a la fila.
  await filas.first().focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('dialog', { name: 'Detalle de tarjeta' })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(filas.first()).toBeFocused();
  expect(await sinDesplazamiento(page)).toBe(true);
});

test('PL-01c · a 960×600 el panel pasa debajo de la lista, sin desplazar la página', async ({ page }) => {
  await entrar(page, TAMANOS[1], ['Exposición', 'Revisar']);
  const lista = await caja(page, 'planificador-lista');
  const panel = await caja(page, 'planificador-proximas');
  cerca(panel.x, 201, 'x del panel');
  expect(panel.y).toBeGreaterThanOrEqual(lista.y + lista.height);
  expect(panel.y + panel.height).toBeLessThanOrEqual(600);
  expect(await sinDesplazamiento(page)).toBe(true);
});

test('PL-01b · mini calendario en (751, 272), 317 × 195, y elegir un día (1200×800)', async ({ page }) => {
  await entrar(page, TAMANOS[0], ['Exposición']);
  const mini = page.getByTestId('planificador-mini-calendario');
  const panel = await caja(page, 'planificador-mini-calendario');
  cerca(panel.x, 751, 'x del mini calendario');
  cerca(panel.y, 272, 'y del mini calendario');
  cerca(panel.width, 317, 'ancho del mini calendario');
  expect(panel.height).toBeGreaterThanOrEqual(193);
  expect(panel.height).toBeLessThanOrEqual(216);
  const titulo = await mini.getByRole('heading').boundingBox();
  cerca(titulo?.x ?? 0, 765, 'x del mes');
  cerca(titulo?.y ?? 0, 285, 'y del mes');
  const columnas = mini.locator('.wg-mini__columna');
  for (const [i, columna] of (await columnas.all()).entries()) {
    const c = await columna.boundingBox();
    cerca((c?.x ?? 0) + (c?.width ?? 0) / 2, 781 + 36 * i, `centro de la columna ${i + 1}`);
    cerca(c?.y ?? 0, 322, `y de la columna ${i + 1}`);
  }
  // Hoy tiene una pendiente: resaltado de 32 × 17.
  const hoy = mini.locator('.wg-mini__dia--hoy');
  const resaltado = await hoy.locator('.wg-mini__numero').boundingBox();
  cerca(resaltado?.width ?? 0, 32, 'ancho del resaltado');
  cerca(resaltado?.height ?? 0, 17, 'alto del resaltado');
  await expect(hoy).toHaveAttribute('aria-pressed', 'true');
  // Otro día del mes: cambia la fecha; con el teclado se vuelve a hoy.
  const nombreDeHoy = (await hoy.getAttribute('aria-label')) ?? '';
  const otro = mini.locator('.wg-mini__dia:not(.wg-mini__dia--hoy)').first();
  await otro.click();
  await expect(page.getByTestId('saludo-fecha')).toHaveText((await otro.getAttribute('aria-label')) ?? '');
  await expect(otro).toHaveAttribute('aria-pressed', 'true');
  await expect(otro.locator('.wg-mini__numero')).toHaveCSS('border-top-width', /^1(\.5)?px$/);
  await mini.getByRole('button', { name: nombreDeHoy }).focus();
  await page.keyboard.press('Enter');
  await expect(page.getByTestId('saludo-fecha')).toHaveText(nombreDeHoy);
  expect(await sinDesplazamiento(page)).toBe(true);
});

test('PL-01b · a 960×600 el panel y el mini calendario van en dos columnas bajo la lista', async ({
  page,
}) => {
  await entrar(page, TAMANOS[1], ['Exposición']);
  const panel = await caja(page, 'planificador-proximas');
  const mini = await caja(page, 'planificador-mini-calendario');
  cerca(mini.y, panel.y, 'y de las dos columnas');
  expect(mini.x).toBeGreaterThanOrEqual(panel.x + panel.width);
  expect(mini.x + mini.width).toBeLessThanOrEqual(960 - 24);
  expect(mini.y + mini.height).toBeLessThanOrEqual(600);
  expect(await sinDesplazamiento(page)).toBe(true);
});
test('PL-01 · con muchas tarjetas solo se desplaza la lista (960×600)', async ({ page }) => {
  await entrar(
    page,
    TAMANOS[1],
    Array.from({ length: 10 }, (_, i) => `Tarjeta ${i + 1}`),
  );
  const lista = page.getByTestId('planificador-lista');
  const [contenido, visible] = await lista.evaluate((l) => [l.scrollHeight, l.clientHeight]);
  expect(contenido).toBeGreaterThan(visible ?? 0);
  expect(await sinDesplazamiento(page)).toBe(true);
});
