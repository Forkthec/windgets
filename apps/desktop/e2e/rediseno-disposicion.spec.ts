import { expect, test, type Page } from '@playwright/test';
import { TAMANOS } from './geometria/arnes';

// MB-01 y MB-03 (L4-10) · Disposición del marco con sesión: barra de 176, contenido desde x = 200 sobre `fondo`, miga
// en (200, 19), título en (200, 49), indicador con su borde derecho a 24 px y en y = 20, y la tarjeta de la pantalla
// en (200, 104) con radio 8 y borde 1 `linea`, estirada hasta 24 px de la derecha y de abajo (Tabla de geometría de
// SPEC_Marco_y_componentes_base.md), a 1200 × 800 y a 960 × 600. Las medidas propias de cada tarjeta (por ejemplo la
// de Configuración, 842 × 326) son de la pieza de su pantalla.

const TOLERANCIA = 2;

async function entrar(page: Page, tamano: { width: number; height: number }) {
  await page.setViewportSize(tamano);
  await page.goto('/');
  await page.getByLabel('Correo electrónico').fill('usuario.prueba@example.com');
  await page.getByLabel('Contraseña', { exact: true }).fill('Clave123');
  await page.getByRole('button', { name: 'Iniciar sesión' }).click();
  await expect(page.locator('body')).toHaveAttribute('data-sesion', '');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
}

const caja = async (page: Page, testid: string) => {
  const c = await page.getByTestId(testid).boundingBox();
  if (!c) throw new Error(`${testid} no está en la pantalla`);
  return c;
};

const cerca = (medido: number, esperado: number, que: string) =>
  expect(Math.abs(medido - esperado), `${que}: ${medido} ≠ ${esperado}`).toBeLessThanOrEqual(TOLERANCIA);

const color = (page: Page, variable: string) =>
  page.evaluate((v) => {
    const prueba = document.createElement('span');
    prueba.style.color = v;
    document.body.append(prueba);
    const c = getComputedStyle(prueba).color;
    prueba.remove();
    return c;
  }, variable);

for (const tamano of TAMANOS) {
  test(`MB-01 · disposición del marco (${tamano.width}×${tamano.height})`, async ({ page }) => {
    await entrar(page, tamano);
    const barra = await caja(page, 'marco-barra');
    cerca(barra.width, 176, 'ancho de la barra');
    cerca(barra.height, tamano.height, 'alto de la barra');
    const principal = await caja(page, 'marco-principal');
    cerca(principal.x, 176, 'x del principal');
    cerca(principal.width, tamano.width - 176, 'ancho del principal');

    const miga = await caja(page, 'encabezado-miga');
    cerca(miga.x, 200, 'x de la miga');
    cerca(miga.y, 19, 'y de la miga');
    cerca(miga.height, 18, 'alto de la miga');
    const titulo = await caja(page, 'encabezado-titulo');
    cerca(titulo.x, 200, 'x del título');
    cerca(titulo.y, 49, 'y del título');
    cerca(titulo.height, 32, 'alto del título');

    const indicador = page.getByRole('status', { name: 'Indicador de sincronización' });
    const i = await indicador.boundingBox();
    cerca((i?.x ?? 0) + (i?.width ?? 0), tamano.width - 24, 'borde derecho del indicador');
    cerca(i?.y ?? 0, 20, 'y del indicador');

    const tarjeta = await caja(page, 'marco-tarjeta');
    cerca(tarjeta.x, 200, 'x de la tarjeta');
    cerca(tarjeta.y, 104, 'y de la tarjeta');
    cerca(tarjeta.x + tarjeta.width, tamano.width - 24, 'borde derecho de la tarjeta');
    cerca(tarjeta.y + tarjeta.height, tamano.height - 24, 'borde inferior de la tarjeta');
    // Sin scroll de página.
    expect(
      await page.evaluate(
        () =>
          document.documentElement.scrollHeight <= window.innerHeight &&
          document.documentElement.scrollWidth <= window.innerWidth,
      ),
    ).toBe(true);
  });
}

test('MB-01 · la tarjeta tiene radio 8 y borde 1 `linea` sobre `superficie`; el contenido va sobre `fondo`', async ({
  page,
}) => {
  await entrar(page, TAMANOS[0]);
  // El Planificador diario no lleva la tarjeta (PL-01, RD-136): se mide en una pantalla que sí la tiene.
  await page
    .getByRole('navigation', { name: 'Menú principal' })
    .getByRole('button', { name: 'Etiquetas' })
    .click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Etiquetas');
  // En «Windgets claro», que define `fondo` (los temas de tres colores usan el marco).
  await page.evaluate(async () => {
    const rutas = ['/src/ui/tema/derivar.ts', '/src/ui/tema/tokens.ts'];
    const [derivar, tokens] = await Promise.all(rutas.map((r) => import(/* @vite-ignore */ r)));
    const colores = { primary: '#F5F0FF', secondary: '#B6A560', text: '#17131D' };
    tokens.aplicarTokens(derivar.tokensDeLosColores({ ...colores, fuente: 'Rubik', tamano: '16px' }));
  });
  const tarjeta = page.getByTestId('marco-tarjeta');
  await expect(tarjeta).toHaveCSS('border-top-left-radius', '8px');
  await expect(tarjeta).toHaveCSS('border-top-width', '1px');
  await expect(tarjeta).toHaveCSS('border-top-color', await color(page, 'var(--wg-linea)'));
  await expect(tarjeta).toHaveCSS('background-color', await color(page, 'var(--wg-superficie)'));
  await expect(page.getByTestId('marco-principal')).toHaveCSS(
    'background-color',
    await color(page, 'var(--wg-fondo)'),
  );
  await expect(page.getByTestId('encabezado-miga')).toHaveCSS('font-size', '13px');
  await expect(page.getByTestId('encabezado-miga')).toHaveCSS('color', await color(page, 'var(--wg-texto)'));
  await expect(page.getByTestId('encabezado-titulo')).toHaveCSS('font-size', '26px');
  await expect(page.getByTestId('encabezado-titulo')).toHaveCSS(
    'color',
    await color(page, 'var(--wg-tinta)'),
  );
});

for (const tamano of TAMANOS) {
  test(`MB-04 · indicador: ícono de 16 a 6 px del texto, en y = 20 y anclado a 24 px (${tamano.width}×${tamano.height})`, async ({
    page,
  }) => {
    await entrar(page, tamano);
    const texto = await caja(page, 'indicador-texto');
    const icono = await caja(page, 'indicador-icono');
    cerca(texto.x + texto.width, tamano.width - 24, 'borde derecho del texto');
    cerca(texto.y, 20, 'y del texto');
    cerca(texto.height, 16, 'alto del texto');
    expect([icono.width, icono.height]).toEqual([16, 16]);
    cerca(icono.y, 20, 'y del ícono');
    cerca(texto.x - (icono.x + icono.width), 6, 'separación entre ícono y texto');
    await expect(page.getByTestId('indicador-texto')).toHaveCSS('font-size', '12px');
    await expect(page.getByTestId('indicador-texto')).toHaveCSS(
      'color',
      await color(page, 'var(--wg-texto)'),
    );
  });
}
