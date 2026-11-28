import { expect, test, type Page } from '@playwright/test';

// MB-12 y MB-14 (L4-11) · Casilla de 18 × 18 con radio 4 y borde `borde_campo` (marcada en `seleccion`), y selector
// segmentado de 36 de alto con radio 9 y fondo `superficie`, en «Windgets claro» y «oscuro». Se agrega a la ventana con
// sesión una muestra con el marcado que escriben `Casilla` y `Segmentado`.

async function entrar(page: Page) {
  await page.setViewportSize({ width: 1200, height: 800 });
  await page.goto('/');
  await page.getByLabel('Correo electrónico').fill('usuario.prueba@example.com');
  await page.getByLabel('Contraseña', { exact: true }).fill('Clave123');
  await page.getByRole('button', { name: 'Iniciar sesión' }).click();
  await expect(page.locator('body')).toHaveAttribute('data-sesion', '');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
}

const TEMAS = {
  claro: { primary: '#F5F0FF', secondary: '#B6A560', text: '#17131D' },
  oscuro: { primary: '#201B2B', secondary: '#5D566B', text: '#F8F5FF' },
};

const color = (page: Page, variable: string) =>
  page.evaluate((v) => {
    const prueba = document.createElement('span');
    prueba.style.color = `var(${v})`;
    document.body.append(prueba);
    const c = getComputedStyle(prueba).color;
    prueba.remove();
    return c;
  }, variable);

for (const [nombre, colores] of Object.entries(TEMAS)) {
  test(`MB-12, MB-14 · Windgets ${nombre}: casilla y selector segmentado`, async ({ page }) => {
    await entrar(page);
    await page.evaluate(async (c) => {
      const rutas = ['/src/ui/tema/derivar.ts', '/src/ui/tema/tokens.ts'];
      const [derivar, tokens] = await Promise.all(rutas.map((r) => import(/* @vite-ignore */ r)));
      tokens.aplicarTokens(derivar.tokensDeLosColores({ ...c, fuente: 'Rubik', tamano: '16px' }));
      const caja = document.createElement('div');
      caja.style.cssText =
        'position:fixed;inset:0;z-index:999;display:flex;flex-direction:column;align-items:flex-start;' +
        'gap:20px;padding:20px;background:var(--wg-superficie)';
      caja.innerHTML =
        '<input type="checkbox" class="wg-casilla" id="libre" aria-label="libre">' +
        '<input type="checkbox" class="wg-casilla" id="marcada" aria-label="marcada" checked>' +
        '<div class="wg-segmentado" id="grupo"><button type="button" class="wg-segmentado__opcion" ' +
        'aria-pressed="true">Compacta</button><button type="button" class="wg-segmentado__opcion" ' +
        'aria-pressed="false">Cómoda</button></div>';
      document.body.append(caja);
    }, colores);
    for (const id of ['libre', 'marcada']) {
      const casilla = page.locator(`#${id}`);
      expect(await casilla.boundingBox().then((b) => [b?.width, b?.height]), id).toEqual([18, 18]);
      await expect(casilla).toHaveCSS('border-top-left-radius', '4px');
    }
    await expect(page.locator('#libre')).toHaveCSS('border-top-color', await color(page, '--wg-borde-campo'));
    await expect(page.locator('#libre')).toHaveCSS('background-color', await color(page, '--wg-superficie'));
    await expect(page.locator('#marcada')).toHaveCSS('border-top-color', await color(page, '--wg-seleccion'));
    await expect(page.locator('#marcada')).toHaveCSS('background-color', await color(page, '--wg-seleccion'));

    const grupo = page.locator('#grupo');
    expect((await grupo.boundingBox())?.height).toBe(36);
    await expect(grupo).toHaveCSS('border-top-left-radius', '9px');
    await expect(grupo).toHaveCSS('background-color', await color(page, '--wg-superficie'));
    await expect(grupo).toHaveCSS('border-top-color', await color(page, '--wg-borde'));
  });
}
