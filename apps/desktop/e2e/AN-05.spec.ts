import { expect, test, type Locator, type Page } from '@playwright/test';

// AN-05 · Arrastre y asentamiento (docs/implementacion/ANIMACIONES.md A-13 a A-19): lo que necesita un navegador
// real (cajas, transiciones calculadas y dnd-kit). La edición de la distribución usa la pantalla de prueba
// e2e/pantallas/rt.html?caso=edicion; el Tablero Kanban, la aplicación con el Núcleo simulado.

/** El estilo de movimiento de un elemento en el instante en que empieza su asentamiento. */
interface Asentamiento {
  nombre: string;
  propiedades: string;
  duraciones: string;
  transform: string;
}

/** Espera el primer elemento que reciba `wg-asentando` y lee su estilo calculado en ese momento. */
async function vigilarAsentamiento(page: Page) {
  await page.evaluate(() => {
    const ventana = window as unknown as { asentamiento: Promise<unknown> };
    ventana.asentamiento = new Promise((listo) => {
      new MutationObserver((cambios, observador) => {
        const el = cambios
          .map((c) => c.target as HTMLElement)
          .find((e) => e.classList.contains('wg-asentando'));
        if (!el) return;
        const s = getComputedStyle(el);
        observador.disconnect();
        listo({
          nombre: el.getAttribute('data-asentar') ?? el.getAttribute('data-widget-id'),
          propiedades: s.transitionProperty,
          duraciones: s.transitionDuration,
          transform: s.transform,
        });
      }).observe(document.body, { subtree: true, attributes: true, attributeFilter: ['class'] });
    });
  });
  return () =>
    page.evaluate(() => (window as unknown as { asentamiento: Promise<Asentamiento> }).asentamiento);
}

async function cajaDe(elemento: Locator) {
  const caja = await elemento.boundingBox();
  if (!caja) throw new Error('El elemento no tiene caja');
  return caja;
}

for (const reducedMotion of ['no-preference', 'reduce'] as const) {
  const reduce = reducedMotion === 'reduce';

  test(`AN-05 · A-13, A-14 y A-16 en la edición de la distribución (${reducedMotion})`, async ({ page }) => {
    await page.setViewportSize({ width: 1200, height: 800 });
    await page.emulateMedia({ reducedMotion });
    await page.goto('/e2e/pantallas/rt.html?caso=edicion');
    const reloj = page.getByRole('region', { name: 'Reloj' });
    const tareas = page.getByRole('region', { name: 'Tareas del día' });
    // A-16: el borde de choque aparece con fundido.
    await expect(tareas).toHaveCSS('transition-property', 'border-color');
    await expect(tareas).toHaveCSS('transition-duration', reduce ? '0.1s' : '0.15s');

    const caja = await cajaDe(reloj);
    await page.mouse.move(caja.x + 20, caja.y + 20);
    await page.mouse.down();
    await page.mouse.move(caja.x + 400, caja.y + 20, { steps: 5 });
    // A-13: sin transición y en el sitio del puntero.
    await expect(reloj).toHaveCSS('transition-duration', '0s');
    await expect(reloj).toHaveCSS('left', '420px');
    // Soltado antes de que el Núcleo responda: A-14, se asienta en la posición libre.
    const asentamiento = await vigilarAsentamiento(page);
    await page.mouse.up();
    const visto = await asentamiento();
    expect(visto.nombre).toBe('reloj');
    if (reduce) {
      expect(visto.propiedades).toBe('border-color');
      expect(visto.transform).toBe('none');
    } else {
      expect(visto.propiedades).toBe('transform, border-color');
      expect(visto.duraciones).toBe('0.2s, 0.15s');
      expect(visto.transform).not.toBe('none');
    }
    // `left` ya es el final: solo se movió `transform`, que termina en `none`.
    await expect(reloj).toHaveCSS('left', '40px');
    await expect(reloj).toHaveCSS('transform', 'none');
    await expect(page.locator('.wg-asentando')).toHaveCount(0);
  });

  test(`AN-05 · A-17 a A-19 en el Tablero Kanban (${reducedMotion})`, async ({ page }) => {
    await page.setViewportSize({ width: 1200, height: 800 });
    await page.addInitScript(() => {
      (window as unknown as Record<string, boolean>).__WG_SIN_ESCALA__ = true; // RD-198
    });
    await page.emulateMedia({ reducedMotion });
    await abrirTableroConTarjetas(page, ['Entregar informe', 'Pagar factura']);
    const tarjeta = page.getByRole('listitem').filter({ hasText: 'Entregar informe' });
    const enProgreso = page.getByRole('region', { name: 'En progreso' });
    const hecho = page.getByRole('region', { name: 'Hecho' });

    const origen = await cajaDe(tarjeta);
    const destino = await cajaDe(enProgreso);
    await page.mouse.move(origen.x + origen.width / 2, origen.y + 6);
    await page.mouse.down();
    await page.mouse.move(origen.x + origen.width / 2 + 10, origen.y + 16, { steps: 4 });
    await page.mouse.move(destino.x + destino.width / 2, destino.y + 200, { steps: 12 });
    await page.mouse.move(destino.x + destino.width / 2 + 1, destino.y + 201);

    // A-17: la sombra y el contorno con fundido; la tarjeta arrastrada no transiciona `transform` (A-13).
    await expect(tarjeta).toHaveClass(/wg-tarjeta--arrastrada/);
    await expect(tarjeta).toHaveCSS('transition-property', 'outline-color, box-shadow');
    await expect(tarjeta).not.toHaveCSS('box-shadow', 'none');
    await expect(enProgreso).toHaveClass(/wg-columna--destino/);
    await expect(enProgreso).toHaveCSS('transition-property', 'box-shadow, outline-color');
    await expect(enProgreso).toHaveCSS('transition-duration', reduce ? '0.1s, 0.1s' : '0.15s, 0.1s');
    await expect(enProgreso).not.toHaveCSS('outline-color', 'rgba(0, 0, 0, 0)');

    // A-19: la línea de 3 px dentro de la columna destino.
    const linea = page.getByTestId('kanban-linea-insercion');
    await expect(linea).toHaveCSS('height', '3px');
    await expect(linea).toHaveCSS('transition-property', reduce ? 'opacity' : 'opacity, transform');
    await expect(linea).toHaveCSS('transition-duration', reduce ? '0.1s' : '0.2s, 0.2s');
    await expect(linea).toHaveCSS('opacity', '1');
    await expect.poll(async () => Math.abs((await cajaDe(linea)).x - (destino.x + 8))).toBeLessThanOrEqual(2);
    // Al pasar a otra columna se mueve con `transform`: `top` no cambia.
    const antes = await linea.evaluate((e) => getComputedStyle(e).transform);
    const otra = await cajaDe(hecho);
    await page.mouse.move(otra.x + otra.width / 2, otra.y + 200, { steps: 6 });
    await expect.poll(() => linea.evaluate((e) => getComputedStyle(e).transform)).not.toBe(antes);
    await expect(linea).toHaveCSS('top', '0px');
    await page.mouse.move(destino.x + destino.width / 2, destino.y + 200, { steps: 6 });
    await page.waitForTimeout(150);

    // A-18: al soltar se asienta en su celda.
    const asentamiento = await vigilarAsentamiento(page);
    await page.mouse.up();
    const visto = await asentamiento();
    expect(visto.nombre).toMatch(/^tarjeta:/);
    if (reduce) {
      expect(visto.propiedades).toBe('box-shadow, outline-color');
      expect(visto.transform).toBe('none');
    } else {
      expect(visto.propiedades).toBe('transform, box-shadow, outline-color');
      expect(visto.duraciones).toBe('0.2s, 0.15s, 0.1s');
    }
    await expect(linea).toHaveCount(0);
    await expect(enProgreso.getByRole('listitem')).toHaveCount(1);
    await expect(enProgreso.getByRole('listitem')).toHaveCSS('transform', 'none');
    await expect(page.locator('.wg-asentando')).toHaveCount(0);
  });
}

test('AN-05 · A-18 fuera de las columnas la tarjeta vuelve a su sitio con el asentamiento', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1200, height: 800 });
  await abrirTableroConTarjetas(page, ['Entregar informe']);
  const tarjeta = page.getByRole('listitem').filter({ hasText: 'Entregar informe' });
  const origen = await cajaDe(tarjeta);
  const fuera = await cajaDe(page.getByRole('group', { name: 'Vista de las tarjetas' }));
  await page.mouse.move(origen.x + origen.width / 2, origen.y + 6);
  await page.mouse.down();
  await page.mouse.move(fuera.x - 300, fuera.y + 5, { steps: 12 });
  await expect(page.getByTestId('kanban-linea-insercion')).toHaveCount(0);
  await page.waitForTimeout(150);
  const asentamiento = await vigilarAsentamiento(page);
  await page.mouse.up();
  expect((await asentamiento()).transform).not.toBe('none');
  await expect.poll(async () => Math.round((await cajaDe(tarjeta)).y)).toBe(Math.round(origen.y));
  await expect(tarjeta).toHaveCSS('transform', 'none');
});

test('AN-05 · A-18 la columna soltada se asienta en su nuevo sitio', async ({ page }) => {
  await page.setViewportSize({ width: 1200, height: 800 });
  await abrirTableroConTarjetas(page, []);
  const enProgreso = page.getByRole('region', { name: 'En progreso' });
  const encabezado = await cajaDe(enProgreso.getByRole('heading'));
  const destino = await cajaDe(page.getByRole('region', { name: 'Hecho' }));
  await page.mouse.move(encabezado.x + 40, encabezado.y + 10);
  await page.mouse.down();
  await page.mouse.move(destino.x + 40, destino.y + 12, { steps: 12 });
  await expect(enProgreso).toHaveClass(/wg-columna--arrastrada/);
  await page.waitForTimeout(150);
  const asentamiento = await vigilarAsentamiento(page);
  await page.mouse.up();
  const visto = await asentamiento();
  expect(visto.nombre).toMatch(/^columna:/);
  expect(visto.propiedades).toBe('transform, box-shadow, outline-color');
  await expect.poll(async () => Math.round((await cajaDe(enProgreso)).x)).toBe(Math.round(destino.x));
  await expect(page.locator('.wg-asentando')).toHaveCount(0);
});

async function abrirTableroConTarjetas(page: Page, titulos: string[]) {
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
