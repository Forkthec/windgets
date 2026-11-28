import { expect, test, type Locator, type Page } from '@playwright/test';

// MB-11 (L4-03) · CampoTexto (F0 2118:831): 36 de alto (58 con el mensaje de error), radio 9, relleno `superficie`,
// borde 1,5 `borde_campo`, 12 a cada lado y texto de 14; hover con borde `tinta`; deshabilitado con borde `linea` y
// texto `borde`; error con borde 2 `error` y mensaje de 13 con el ícono de 16; foco de D6. Se agrega a la ventana con
// sesión una muestra con el marcado que escribe `CampoTexto` (comprobado en su prueba de Vitest). Rosa y Enfoque
// esperan V-08 (TK-02).

const TEMAS = {
  claro: {
    colores: { primary: '#F5F0FF', secondary: '#B6A560', text: '#17131D' },
    superficie: 'rgb(255, 255, 255)',
    tinta: 'rgb(23, 19, 29)',
    texto: 'rgb(85, 79, 94)',
    borde: 'rgb(36, 28, 48)',
    borde_campo: 'rgb(118, 107, 129)',
    linea: 'rgb(217, 208, 230)',
    error: 'rgb(179, 38, 30)',
  },
  oscuro: {
    colores: { primary: '#201B2B', secondary: '#5D566B', text: '#F8F5FF' },
    superficie: 'rgb(43, 37, 52)',
    tinta: 'rgb(248, 245, 255)',
    texto: 'rgb(206, 199, 214)',
    borde: 'rgb(175, 161, 192)',
    borde_campo: 'rgb(148, 139, 158)',
    linea: 'rgb(93, 86, 107)',
    error: 'rgb(255, 138, 128)',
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
    const icono =
      '<svg class="wg-icono" viewBox="0 0 20 20" width="1em" height="1em" aria-hidden="true">' +
      '<path d="M10 7.5V12.5" stroke="currentColor"/></svg>';
    const campo = (id: string, extra: string, mensaje = '') =>
      `<div class="wg-campo" style="width:260px"><label class="wg-campo__etiqueta" for="${id}">${id}</label>` +
      `<input type="text" id="${id}" class="wg-campo__entrada" placeholder="Marcador" ${extra}>` +
      (mensaje ? `<span id="${id}-mensaje" class="wg-campo__mensaje">${icono}${mensaje}</span>` : '') +
      '</div>';
    const caja = document.createElement('div');
    caja.id = 'muestra';
    caja.style.cssText =
      'position:fixed;inset:0;z-index:999;display:flex;flex-direction:column;align-items:flex-start;' +
      'gap:20px;padding:20px;background:var(--wg-superficie)';
    caja.innerHTML =
      '<button type="button" id="antes">antes</button>' +
      campo('normal', '') +
      campo('apagado', 'disabled') +
      campo('con-error', 'aria-invalid="true" aria-describedby="con-error-mensaje"', 'Escribe el título.');
    document.body.append(caja);
  });

/** El valor calculado al terminar las transiciones (AN-03), del elemento o de un seudoelemento. */
const estilo = (l: Locator, propiedad: string, seudo?: string) =>
  l.evaluate(
    async (e, [p, s]) => {
      const transiciones = e.getAnimations().filter((a) => a instanceof CSSTransition);
      await Promise.all(transiciones.map((a) => a.finished.catch(() => undefined)));
      return getComputedStyle(e, s).getPropertyValue(p as string);
    },
    [propiedad, seudo] as const,
  );

test('MB-11 · 36 de alto (58 con el mensaje), radio 9, 12 a cada lado, texto de 14 y mensaje de 13', async ({
  page,
}) => {
  await entrar(page);
  await muestra(page);
  for (const id of ['normal', 'apagado', 'con-error']) {
    const entrada = page.locator(`#${id}`);
    expect((await entrada.boundingBox())?.height, id).toBe(36);
    expect(await estilo(entrada, 'border-top-left-radius'), id).toBe('9px');
    expect(await estilo(entrada, 'padding-left'), id).toBe('12px');
    expect(await estilo(entrada, 'padding-right'), id).toBe('12px');
    expect(await estilo(entrada, 'font-size'), id).toBe('14px');
  }
  // Con error: del borde de arriba del campo al de abajo del mensaje, 58 (F0), con el margen de ±2 de la geometría.
  const arriba = (await page.locator('#con-error').boundingBox())?.y ?? 0;
  const mensaje = page.locator('#con-error-mensaje');
  const caja = await mensaje.boundingBox();
  expect(Math.abs((caja?.y ?? 0) + (caja?.height ?? 0) - arriba - 58)).toBeLessThanOrEqual(2);
  expect(await estilo(mensaje, 'font-size')).toBe('13px');
  const icono = await mensaje.locator('svg').boundingBox();
  expect([icono?.width, icono?.height]).toEqual([16, 16]);
});

for (const [nombre, tema] of Object.entries(TEMAS)) {
  test(`MB-11 · Windgets ${nombre}: reposo, hover, deshabilitado, error y foco`, async ({ page }) => {
    await entrar(page);
    await pintar(page, tema.colores);
    await muestra(page);
    const normal = page.locator('#normal');
    expect(await estilo(normal, 'background-color')).toBe(tema.superficie);
    expect(await estilo(normal, 'border-top-color')).toBe(tema.borde_campo);
    expect(await estilo(normal, 'border-top-width')).toMatch(/^1(\.5)?px$/);
    expect(await estilo(normal, 'color')).toBe(tema.tinta);
    expect(await estilo(normal, 'color', '::placeholder')).toBe(tema.texto);

    await normal.hover();
    expect(await estilo(normal, 'border-top-color')).toBe(tema.tinta);

    const apagado = page.locator('#apagado');
    expect(await estilo(apagado, 'border-top-color')).toBe(tema.linea);
    expect(await estilo(apagado, 'color')).toBe(tema.borde);

    const conError = page.locator('#con-error');
    expect(await estilo(conError, 'border-top-color')).toBe(tema.error);
    expect(await estilo(conError, 'border-top-width')).toBe('2px');
    expect(await estilo(page.locator('#con-error-mensaje'), 'color')).toBe(tema.error);

    await page.locator('#antes').focus();
    await page.keyboard.press('Tab');
    await expect(normal).toBeFocused();
    expect(await estilo(normal, 'outline-width')).toBe('2px');
    expect(await estilo(normal, 'outline-offset')).toBe('3px');
    expect(await estilo(normal, 'outline-color')).toBe(tema.tinta);
  });
}
