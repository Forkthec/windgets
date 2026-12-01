import { expect, test, type Page } from '@playwright/test';
import { TAMANOS, compararPantalla, type Fila } from './geometria/arnes';

// MB-02 (L4-10) · Barra lateral (Figma 204:32251): geometría de la barra expandida y contraída contra las huellas
// 204-32252 y 204-32300, a 1200 × 800 y a 960 × 600 (la barra tiene ancho fijo y sus posiciones no cambian con la
// ventana; solo su alto se estira). Colores, radio y fuente de cada capa los compara el arnés.

async function entrar(page: Page, tamano: { width: number; height: number }) {
  await page.setViewportSize(tamano);
  await page.addInitScript(() => {
    (window as unknown as Record<string, boolean>).__WG_SIN_ESCALA__ = true; // RD-198
  });
  await page.goto('/');
  await page.getByLabel('Correo electrónico').fill('usuario.prueba@example.com');
  await page.getByLabel('Contraseña', { exact: true }).fill('Clave123');
  await page.getByRole('button', { name: 'Iniciar sesión' }).click();
  await expect(page.locator('body')).toHaveAttribute('data-sesion', '');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
}

const PLANIFICADOR = [
  ['planner_daily', 'Nav · Planificador diario'],
  ['kanban', 'Nav · Tablero Kanban'],
  ['calendar', 'Nav · Calendario'],
  ['agenda', 'Nav · Agenda diaria'],
  ['reports', 'Nav · Reportes'],
  ['labels', 'Nav · Etiquetas'],
] as const;

const EXPANDIDA: Fila[] = [
  { testid: 'marco-barra', huella: '204-32252', capa: 'marco', anclaje: { v: 'estira' } },
  { testid: 'barra-logo', huella: '204-32252', capa: 'Windgets (logo)' },
  { testid: 'barra-marca', huella: '204-32252', capa: 'windgets', sin: ['caja'] },
  { testid: 'barra-contraer', huella: '204-32252', capa: 'Ocultar menú' },
  // La opción actual (Planificador diario) tiene su propio relleno y radio 8 (F0b): se compara sin ellos.
  ...PLANIFICADOR.map(([pantalla, capa]) => ({
    testid: `barra-opcion-${pantalla}`,
    huella: '204-32252',
    capa,
    sin: (pantalla === 'planner_daily' ? ['relleno', 'radio'] : ['relleno']) as Fila['sin'],
  })),
  // D-21 (pendiente de Personalización): hoy el bloque tiene tres opciones; la primera ocupa el lugar de la del Figma.
  {
    testid: 'barra-opcion-personalization',
    huella: '204-32252',
    capa: 'Nav · Personalización',
    sin: ['texto'],
  },
];

for (const tamano of TAMANOS) {
  test(`MB-02 · barra expandida contra 204-32252 (${tamano.width}×${tamano.height})`, async ({ page }) => {
    await entrar(page, tamano);
    expect(await compararPantalla(page, EXPANDIDA)).toEqual([]);
    // «windgets» en (42, 16): la caja del texto depende de la fuente; se mide su borde izquierdo y su alto.
    const marca = await page.getByTestId('barra-marca').boundingBox();
    expect(Math.abs((marca?.x ?? 0) - 42)).toBeLessThanOrEqual(2);
    expect(Math.abs((marca?.y ?? 0) - 16)).toBeLessThanOrEqual(2);
    // Títulos de bloque en x = 14, y = 63 y 335, Medium 10 en mayúsculas.
    const titulos = page.locator('.wg-menu__titulo-bloque');
    for (const [i, y] of [63, 335].entries()) {
      // La caja del texto (sin el relleno del párrafo).
      const caja = await titulos.nth(i).evaluate((e) => {
        const rango = document.createRange();
        rango.selectNodeContents(e);
        const r = rango.getBoundingClientRect();
        return { x: r.x, y: e.getBoundingClientRect().y };
      });
      expect(Math.abs(caja.x - 14), `título ${i}`).toBeLessThanOrEqual(2);
      expect(Math.abs(caja.y - y), `título ${i}`).toBeLessThanOrEqual(2);
    }
    await expect(titulos.first()).toHaveCSS('font-size', '10px');
    await expect(titulos.first()).toHaveCSS('text-transform', 'uppercase');
    // Configuración y «Cerrar sesión» van al pie, 8 px entre sí, dentro de la ventana mínima y sin scroll.
    const config = await page.getByTestId('barra-opcion-settings').boundingBox();
    const salir = await page.getByTestId('barra-cerrar-sesion').boundingBox();
    expect([config?.width, config?.height, salir?.width, salir?.height]).toEqual([164, 34, 164, 34]);
    expect((salir?.y ?? 0) - ((config?.y ?? 0) + 34)).toBe(8);
    // RD-199: el pie llega al fondo de la barra, con su borde inferior a 20 px del de la ventana.
    expect(Math.abs((salir?.y ?? 0) + 34 - (tamano.height - 20))).toBeLessThanOrEqual(2);
  });

  test(`MB-02 · barra contraída contra 204-32300 (${tamano.width}×${tamano.height})`, async ({ page }) => {
    await entrar(page, tamano);
    await page.getByRole('button', { name: 'Ocultar menú' }).click();
    const contraida: Fila[] = [
      {
        testid: 'marco-barra',
        huella: '204-32252',
        capa: 'marco',
        anclaje: { v: 'estira' },
        caja: { x: 0, y: 0, w: 56, h: 560 },
      },
      {
        testid: 'barra-logo',
        huella: '204-32252',
        capa: 'Windgets (logo)',
        caja: { x: 16, y: 15, w: 24, h: 24 },
      },
      {
        testid: 'barra-contraer',
        huella: '204-32252',
        capa: 'Ocultar menú',
        caja: { x: 8, y: 41, w: 40, h: 36 },
      },
      ...PLANIFICADOR.map(([pantalla], i) => ({
        testid: `barra-opcion-${pantalla}`,
        huella: '204-32252',
        capa: PLANIFICADOR[i][1],
        caja: { x: 8, y: 82 + 39 * i, w: 40, h: 34 },
        sin: (pantalla === 'planner_daily'
          ? ['relleno', 'texto', 'fuente', 'radio']
          : ['relleno', 'texto', 'fuente']) as Fila['sin'],
      })),
      {
        testid: 'barra-opcion-personalization',
        huella: '204-32252',
        capa: 'Nav · Personalización',
        caja: { x: 8, y: 335, w: 40, h: 34 },
        sin: ['texto', 'fuente'],
      },
    ];
    expect(await compararPantalla(page, contraida)).toEqual([]);
    await expect(page.getByTestId('barra-marca')).toHaveCount(0);
  });
}

test('MB-02 · opción actual en `detalle` con `sobre_detalle` y radio 8; las demás, `sobre_marco` sobre `marco`', async ({
  page,
}) => {
  await entrar(page, TAMANOS[0]);
  // En «Windgets claro», que define `detalle` y `sobre_detalle` (los temas de tres colores usan la acción).
  await page.evaluate(async () => {
    const rutas = ['/src/ui/tema/derivar.ts', '/src/ui/tema/tokens.ts'];
    const [derivar, tokens] = await Promise.all(rutas.map((r) => import(/* @vite-ignore */ r)));
    const colores = { primary: '#F5F0FF', secondary: '#B6A560', text: '#17131D' };
    tokens.aplicarTokens(derivar.tokensDeLosColores({ ...colores, fuente: 'Rubik', tamano: '16px' }));
  });
  const color = (variable: string) =>
    page.evaluate((v) => {
      const prueba = document.createElement('span');
      prueba.style.color = `var(${v})`;
      document.body.append(prueba);
      const c = getComputedStyle(prueba).color;
      prueba.remove();
      return c;
    }, variable);
  const actual = page.getByTestId('barra-opcion-planner_daily');
  await expect(actual).toHaveAttribute('aria-current', 'page');
  await expect(actual).toHaveCSS('background-color', await color('--wg-detalle'));
  await expect(actual).toHaveCSS('color', await color('--wg-sobre-detalle'));
  await expect(actual).toHaveCSS('border-top-left-radius', '8px');
  const otra = page.getByTestId('barra-opcion-kanban');
  await expect(otra).toHaveCSS('color', await color('--wg-sobre-marco'));
  await expect(page.getByTestId('marco-barra')).toHaveCSS('background-color', await color('--wg-marco'));
  await expect(page.getByTestId('barra-cerrar-sesion')).toHaveCSS('font-weight', '400');
});
