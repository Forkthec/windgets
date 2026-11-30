import { expect, test, type Page } from '@playwright/test';
import { TAMANOS } from './geometria/arnes';

// CF-01 · Pantalla Configuración (docs/implementacion/SPEC_Configuracion.md CF-01, parte 10; RD-133; huellas 204-3109
// y 204-3159). Tabla «capa → data-testid» a 1200 × 800 y 960 × 600 con ±2 px: la tarjeta en (200, 104) de
// `min(842, zona − 48)` × 326 y cada control anclado a 20 px de su borde derecho (selector en y = 126, interruptor en
// 237, «Cerrar sesión» en 315). La tarjeta mide 326 en Compacta y en Cómoda, también con letra Grande y con las
// fuentes de Rosa y Enfoque, y la pantalla no se desplaza.

const TOLERANCIA = 2;

async function entrar(page: Page, tamano: { width: number; height: number }) {
  await page.setViewportSize(tamano);
  await page.addInitScript(() => {
    (window as unknown as Record<string, boolean>).__WG_SIN_ESCALA__ = true; // RD-198: medir 1:1 contra el Figma
  });
  await page.goto('/');
  await page.getByLabel('Correo electrónico').fill('usuario.prueba@example.com');
  await page.getByLabel('Contraseña', { exact: true }).fill('Clave123');
  await page.getByRole('button', { name: 'Iniciar sesión' }).click();
  await expect(page.locator('body')).toHaveAttribute('data-sesion', '');
  await page
    .getByRole('navigation', { name: 'Menú principal' })
    .getByRole('button', { name: 'Configuración' })
    .click();
  await expect(page.getByTestId('configuracion-densidad')).toBeVisible();
  await expect(page.getByTestId('configuracion-inicio-interruptor')).toBeVisible();
}

const caja = async (page: Page, testid: string) => {
  const c = await page.getByTestId(testid).boundingBox();
  if (!c) throw new Error(`${testid} no está en la pantalla`);
  return c;
};

const cerca = (medido: number, esperado: number, que: string) =>
  expect(Math.abs(medido - esperado), `${que}: ${medido} ≠ ${esperado}`).toBeLessThanOrEqual(TOLERANCIA);

/** Aplica un tema de tres colores con la fuente y el tamaño de letra dados (como lo hace el tema aplicado). */
const aplicarTema = (page: Page, fuente: string, tamano: string) =>
  page.evaluate(
    async ({ fuente, tamano }) => {
      const rutas = ['/src/ui/tema/derivar.ts', '/src/ui/tema/tokens.ts'];
      const [derivar, tokens] = await Promise.all(rutas.map((r) => import(/* @vite-ignore */ r)));
      const colores = { primary: '#F5F0FF', secondary: '#B6A560', text: '#17131D' };
      tokens.aplicarTokens(derivar.tokensDeLosColores({ ...colores, fuente, tamano }));
    },
    { fuente, tamano },
  );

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

for (const tamano of TAMANOS) {
  test(`CF-01 (c, d) · geometría de la tarjeta y sus controles (${tamano.width}×${tamano.height})`, async ({
    page,
  }) => {
    await entrar(page, tamano);
    const ancho = Math.min(842, tamano.width - 176 - 48);
    const tarjeta = await caja(page, 'configuracion-tarjeta');
    cerca(tarjeta.x, 200, 'x de la tarjeta');
    cerca(tarjeta.y, 104, 'y de la tarjeta');
    cerca(tarjeta.width, ancho, 'ancho de la tarjeta');
    cerca(tarjeta.height, 326, 'alto de la tarjeta');
    const borde = 200 + ancho;
    for (const [testid, w, h, y] of [
      ['configuracion-densidad', 184, 36, 126],
      ['configuracion-inicio-interruptor', 44, 24, 237],
      ['configuracion-cerrar-sesion', 119, 36, 315],
    ] as const) {
      const c = await caja(page, testid);
      cerca(c.x + c.width, borde - 20, `borde derecho de ${testid}`);
      cerca(c.y, y, `y de ${testid}`);
      cerca(c.height, h, `alto de ${testid}`);
      if (testid !== 'configuracion-cerrar-sesion') cerca(c.width, w, `ancho de ${testid}`);
    }
    const titulo = await caja(page, 'encabezado-titulo');
    cerca(titulo.x, 200, 'x del título');
    cerca(titulo.y, 49, 'y del título');
    expect(await sinDesplazamiento(page)).toBe(true);
  });
}

test('CF-01 · nombres Medium 17 `tinta`, descripciones Regular 14 `texto`; tarjeta radio 8 y borde 1', async ({
  page,
}) => {
  await entrar(page, TAMANOS[0]);
  const fila = page.getByTestId('configuracion-fila-densidad');
  await expect(fila.locator('.wg-configuracion__nombre')).toHaveCSS('font-size', '17px');
  await expect(fila.locator('.wg-configuracion__nombre')).toHaveCSS('font-weight', '500');
  await expect(fila.getByText('Cambia el espacio entre filas, no el tamaño de letra.')).toHaveCSS(
    'font-size',
    '14px',
  );
  await expect(page.getByTestId('configuracion-fila-inicio').getByText('Inicio automático')).toHaveCSS(
    'font-size',
    '17px',
  );
  await expect(page.getByRole('heading', { level: 2, name: 'Sesión' })).toHaveCSS('font-size', '17px');
  const marco = page.getByTestId('marco-tarjeta');
  await expect(marco).toHaveCSS('border-top-left-radius', '8px');
  await expect(marco).toHaveCSS('border-top-width', '1px');
});

for (const [nombre, fuente] of [
  ['Windgets', 'Nunito'],
  ['Rosa', 'Quicksand'],
  ['Enfoque', 'Space Grotesk'],
] as const)
  test(`CF-01 (b, e) · 960×600, letra Grande, fuente de ${nombre}: 326 en Compacta y en Cómoda, sin desplazamiento`, async ({
    page,
  }) => {
    await entrar(page, TAMANOS[1]);
    await aplicarTema(page, fuente, '18px');
    for (const opcion of ['Compacta', 'Cómoda']) {
      await page.getByRole('radio', { name: opcion }).click();
      await expect(page.getByRole('radio', { name: opcion })).toHaveAttribute('aria-checked', 'true');
      cerca((await caja(page, 'configuracion-tarjeta')).height, 326, `alto de la tarjeta en ${opcion}`);
      expect(await sinDesplazamiento(page), `sin desplazamiento en ${opcion}`).toBe(true);
    }
    // El título no se corta con la fuente del tema.
    const medidas = await page
      .getByTestId('encabezado-titulo')
      .evaluate((t) => [t.scrollWidth, t.clientWidth, t.scrollHeight, t.clientHeight]);
    // Ni ancho de más ni más de 1 px de alto (redondeo del alto de línea de 32 de MB-03).
    const [scrollW = 0, clientW = 0, scrollH = 0, clientH = 0] = medidas;
    expect(scrollW, 'ancho del título').toBeLessThanOrEqual(clientW);
    expect(scrollH - clientH, 'alto del título').toBeLessThanOrEqual(1);
  });

test('CF-01 (f) · orden de Tab: barra, encabezado, tarjeta (Densidad, interruptor, «Cerrar sesión»), Windi', async ({
  page,
}) => {
  await entrar(page, TAMANOS[0]);
  const orden: string[] = [];
  await page.getByTestId('configuracion-densidad').getByRole('radio', { checked: true }).focus();
  for (let i = 0; i < 4; i++) {
    orden.push(
      await page.evaluate(() => {
        const a = document.activeElement as HTMLElement | null;
        return (
          a?.closest('[data-testid]')?.getAttribute('data-testid') ??
          a?.getAttribute('aria-label') ??
          a?.outerHTML.slice(0, 120) ??
          ''
        );
      }),
    );
    await page.keyboard.press('Tab');
  }
  expect(orden.slice(0, 3)).toEqual([
    'configuracion-densidad-compacta',
    'configuracion-inicio-interruptor',
    'configuracion-cerrar-sesion',
  ]);
  // Lo que sigue a la tarjeta ya no es de la pantalla: el botón de Windi.
  expect(orden[3]).toMatch(/windi/i);
  // Y antes de la tarjeta, el encabezado: Mayús+Tab desde el selector sale de la tarjeta.
  await page.getByTestId('configuracion-densidad').getByRole('radio', { checked: true }).focus();
  await page.keyboard.press('Shift+Tab');
  expect(
    await page.evaluate(() => !document.activeElement?.closest('[data-testid="configuracion-tarjeta"]')),
  ).toBe(true);
});
