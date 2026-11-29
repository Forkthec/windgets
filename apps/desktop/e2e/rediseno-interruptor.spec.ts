import { expect, test, type Locator, type Page } from '@playwright/test';

// MB-13 (L4-04) · Interruptor: una sola regla de 44 × 24, radio 8 y perilla de 16 × 16 con radio 5 en (4, 4) apagado
// y en (24, 4) encendido (F0 2052:545). Se agrega a la ventana con sesión una muestra con el marcado que escribe
// `Interruptor` (comprobado en su prueba de Vitest) y se mide lo que pinta el navegador con las hojas de la aplicación.
// Rosa y Enfoque esperan V-08 (TK-02).

const TEMAS = {
  claro: {
    colores: { primary: '#F5F0FF', secondary: '#B6A560', text: '#17131D' },
    superficie: 'rgb(255, 255, 255)',
    superficie_baja: 'rgb(237, 227, 255)',
    tinta: 'rgb(23, 19, 29)',
    borde_campo: 'rgb(118, 107, 129)',
    principal_legible: 'rgb(102, 4, 230)',
    perilla: 'rgb(255, 255, 255)',
  },
  oscuro: {
    colores: { primary: '#201B2B', secondary: '#5D566B', text: '#F8F5FF' },
    superficie: 'rgb(43, 37, 52)',
    superficie_baja: 'rgb(67, 50, 88)',
    tinta: 'rgb(248, 245, 255)',
    borde_campo: 'rgb(148, 139, 158)',
    principal_legible: 'rgb(0, 217, 226)',
    perilla: 'rgb(255, 255, 255)',
  },
} as const;

async function entrar(page: Page) {
  await page.setViewportSize({ width: 1200, height: 800 });
  await page.goto('/');
  await page.getByLabel('Correo electrónico').fill('usuario.prueba@example.com');
  await page.getByLabel('Contraseña', { exact: true }).fill('Clave123');
  await page.getByRole('button', { name: 'Iniciar sesión' }).click();
  await expect(page.locator('body')).toHaveAttribute('data-sesion', '');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
}

const pintar = (page: Page, colores: { primary: string; secondary: string; text: string }) =>
  page.evaluate(async (c) => {
    const rutas = ['/src/ui/tema/derivar.ts', '/src/ui/tema/tokens.ts'];
    const [derivar, tokens] = await Promise.all(rutas.map((r) => import(/* @vite-ignore */ r)));
    tokens.aplicarTokens(derivar.tokensDeLosColores({ ...c, fuente: 'Rubik', tamano: '16px' }));
  }, colores);

const muestra = (page: Page) =>
  page.evaluate(() => {
    const interruptor = (id: string, activo: boolean) =>
      `<span class="wg-fila"><button type="button" id="${id}" role="switch" class="wg-interruptor" ` +
      `aria-checked="${activo}"></button><label for="${id}">${id}</label></span>`;
    const caja = document.createElement('div');
    caja.id = 'muestra';
    caja.style.cssText =
      'position:fixed;inset:0;z-index:999;display:flex;flex-direction:column;align-items:flex-start;' +
      'gap:20px;padding:20px;background:var(--wg-superficie)';
    caja.innerHTML =
      '<button type="button" id="antes">antes</button>' +
      interruptor('apagado', false) +
      interruptor('encendido', true);
    document.body.append(caja);
  });

/** El valor calculado al terminar las transiciones (AN-03), del elemento o de su perilla (`::after`). */
const estilo = (l: Locator, propiedad: string, seudo?: '::after') =>
  l.evaluate(
    async (e, [p, s]) => {
      const transiciones = e.getAnimations({ subtree: true }).filter((a) => a instanceof CSSTransition);
      await Promise.all(transiciones.map((a) => a.finished.catch(() => undefined)));
      return getComputedStyle(e, s).getPropertyValue(p as string);
    },
    [propiedad, seudo] as const,
  );

/** La caja de la perilla relativa al borde exterior del interruptor: x, y, ancho y alto. */
const perilla = (l: Locator) =>
  l.evaluate(async (e) => {
    const transiciones = e.getAnimations({ subtree: true }).filter((a) => a instanceof CSSTransition);
    await Promise.all(transiciones.map((a) => a.finished.catch(() => undefined)));
    const s = getComputedStyle(e, '::after');
    const borde = Number.parseFloat(getComputedStyle(e).borderLeftWidth);
    const desplazamiento = new DOMMatrixReadOnly(s.transform === 'none' ? undefined : s.transform).m41;
    return [
      borde + Number.parseFloat(s.left) + desplazamiento,
      borde + Number.parseFloat(s.top),
      Number.parseFloat(s.width),
      Number.parseFloat(s.height),
    ];
  });

test('MB-13 · 44 × 24 con radio 8 y perilla de 16 × 16 con radio 5 en (4, 4) y en (24, 4)', async ({
  page,
}) => {
  await entrar(page);
  await muestra(page);
  for (const id of ['apagado', 'encendido']) {
    const interruptor = page.locator(`#${id}`);
    const caja = await interruptor.boundingBox();
    expect([caja?.width, caja?.height], id).toEqual([44, 24]);
    expect(await estilo(interruptor, 'border-top-left-radius'), id).toBe('8px');
    expect(await estilo(interruptor, 'border-radius', '::after'), id).toBe('5px');
  }
  const [x, y, ancho, alto] = await perilla(page.locator('#apagado'));
  expect([ancho, alto]).toEqual([16, 16]);
  // El borde pintado puede ser de 1 o de 1,5 px según la escala de la pantalla: margen de 1 px (la geometría admite 2).
  const cerca = (medido: number, esperado: number) => Math.abs(medido - esperado) <= 1;
  expect(cerca(x, 4) && cerca(y, 4), `apagado en (${x}, ${y})`).toBe(true);
  const [xEncendido, yEncendido] = await perilla(page.locator('#encendido'));
  expect(cerca(xEncendido, 24) && cerca(yEncendido, 4), `encendido en (${xEncendido}, ${yEncendido})`).toBe(
    true,
  );
});

for (const [nombre, tema] of Object.entries(TEMAS)) {
  test(`MB-13 · Windgets ${nombre}: apagado, encendido, hover y foco`, async ({ page }) => {
    await entrar(page);
    await pintar(page, tema.colores);
    await muestra(page);
    const apagado = page.locator('#apagado');
    expect(await estilo(apagado, 'background-color')).toBe(tema.superficie);
    expect(await estilo(apagado, 'border-top-color')).toBe(tema.borde_campo);
    expect(await estilo(apagado, 'background-color', '::after')).toBe(tema.borde_campo);
    const encendido = page.locator('#encendido');
    expect(await estilo(encendido, 'background-color')).toBe(tema.principal_legible);
    expect(await estilo(encendido, 'border-top-color')).toBe(tema.principal_legible);
    expect(await estilo(encendido, 'background-color', '::after')).toBe(tema.perilla);

    await apagado.hover();
    expect(await estilo(apagado, 'background-color')).toBe(tema.superficie_baja);

    await page.locator('#antes').focus();
    await page.keyboard.press('Tab');
    await expect(apagado).toBeFocused();
    expect(await estilo(apagado, 'outline-width')).toBe('2px');
    expect(await estilo(apagado, 'outline-offset')).toBe('3px');
    expect(await estilo(apagado, 'outline-color')).toBe(tema.tinta);
  });
}

test('CF-03 · En Configuración el interruptor es el de MB-13 y la fila lleva su descripción', async ({
  page,
}) => {
  await entrar(page);
  await page
    .getByRole('navigation', { name: 'Menú principal' })
    .getByRole('button', { name: 'Configuración' })
    .click();
  const interruptor = page.getByTestId('configuracion-inicio-interruptor');
  await expect(interruptor).toBeVisible();
  const caja = await interruptor.boundingBox();
  expect([caja?.width, caja?.height]).toEqual([44, 24]);
  await expect(
    page.getByTestId('configuracion-fila-inicio').getByText('Abrir Windgets al iniciar Windows'),
  ).toBeVisible();
  await expect(interruptor).toHaveAccessibleDescription('Abrir Windgets al iniciar Windows');
});
