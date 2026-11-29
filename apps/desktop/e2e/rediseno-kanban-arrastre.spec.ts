import { expect, test, type Locator, type Page } from '@playwright/test';

// RD-135 · La tarjeta que se arrastra en el Tablero Kanban se ve entera sobre cualquier columna, aunque cada
// columna desplace su propia lista (RD-74). Se pregunta al navegador qué está pintado encima en una rejilla de
// puntos de la caja donde debe estar la tarjeta: una lista que la recorte deja ver la columna de debajo.

interface Caja {
  x: number;
  y: number;
  width: number;
  height: number;
}

async function cajaDe(elemento: Locator): Promise<Caja> {
  const caja = await elemento.boundingBox();
  if (!caja) throw new Error('El elemento no tiene caja');
  return caja;
}

/** Las copias que se pintan fuera de las listas no reciben el puntero: mientras se mide, sí. */
const CON_PUNTERO = '.wg-tarjeta { pointer-events: auto !important; }';

/** Los puntos de `caja` donde lo que se pinta encima no es la tarjeta `titulo`; ninguno si se ve entera. */
function puntosTapados(page: Page, titulo: string, caja: Caja) {
  return page.evaluate(
    ({ titulo, caja, estilo }) => {
      const conPuntero = document.head.appendChild(document.createElement('style'));
      conPuntero.textContent = estilo;
      const tapados: string[] = [];
      for (const fx of [0, 0.25, 0.5, 0.75, 1]) {
        for (const fy of [0, 0.5, 1]) {
          const x = caja.x + 4 + fx * (caja.width - 8);
          const y = caja.y + 4 + fy * (caja.height - 8);
          const tarjeta = document.elementFromPoint(x, y)?.closest('.wg-tarjeta');
          const esLaSuya = tarjeta?.textContent?.includes(titulo);
          if (!tarjeta || !esLaSuya || getComputedStyle(tarjeta).opacity !== '1') tapados.push(`${fx},${fy}`);
        }
      }
      conPuntero.remove();
      return tapados;
    },
    { titulo, caja, estilo: CON_PUNTERO },
  );
}

/** A-13: propiedades con transición de lo pintado bajo el puntero y de lo que lo contiene. */
function transicionesBajoElPuntero(page: Page, x: number, y: number) {
  return page.evaluate(
    ({ x, y, estilo }) => {
      const conPuntero = document.head.appendChild(document.createElement('style'));
      conPuntero.textContent = estilo;
      const propiedades: string[] = [];
      let el = document.elementFromPoint(x, y)?.closest('.wg-tarjeta') ?? null;
      for (; el && !el.matches('.wg-kanban'); el = el.parentElement) {
        const s = getComputedStyle(el);
        if (s.transitionDuration.split(', ').some((d) => d !== '0s')) propiedades.push(s.transitionProperty);
      }
      conPuntero.remove();
      return propiedades.join(', ');
    },
    { x, y, estilo: CON_PUNTERO },
  );
}

const columna = (page: Page, nombre: string) => page.getByRole('region', { name: nombre });

const tarjetaEn = (page: Page, nombre: string, titulo: string) =>
  columna(page, nombre).getByRole('listitem').filter({ hasText: titulo });

/** Pulsa la tarjeta y devuelve cómo llevarla a un punto y la caja donde debe verse allí. */
async function tomar(page: Page, tarjeta: Locator) {
  const origen = await cajaDe(tarjeta);
  const inicio = { x: origen.x + origen.width / 2, y: origen.y + 6 };
  await page.mouse.move(inicio.x, inicio.y);
  await page.mouse.down();
  await page.mouse.move(inicio.x + 10, inicio.y + 10, { steps: 4 });
  return async (x: number, y: number): Promise<Caja> => {
    await page.mouse.move(x, y, { steps: 12 });
    // dnd-kit decide sobre qué está el puntero en el cuadro siguiente.
    await page.mouse.move(x + 1, y + 1);
    await page.waitForTimeout(150);
    return { ...origen, x: origen.x + x + 1 - inicio.x, y: origen.y + y + 1 - inicio.y };
  };
}

async function abrirTablero(page: Page, titulos: string[]) {
  await page.goto('/');
  await page.getByLabel('Correo electrónico').fill('usuario.prueba@example.com');
  await page.getByLabel('Contraseña', { exact: true }).fill('Clave123');
  await page.getByRole('button', { name: 'Iniciar sesión' }).click();
  await page
    .getByRole('navigation', { name: 'Menú principal' })
    .getByRole('button', { name: 'Tablero Kanban' })
    .click();
  await expect(columna(page, 'Hecho')).toBeVisible();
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

for (const viewport of [
  { width: 1200, height: 800 },
  { width: 960, height: 600 },
]) {
  const medida = `${viewport.width}×${viewport.height}`;

  test(`RD-135 · la tarjeta arrastrada se ve entera sobre cualquier columna (${medida})`, async ({
    page,
  }) => {
    await page.setViewportSize(viewport);
    await abrirTablero(page, ['Entregar informe', 'Pagar factura']);
    const mover = await tomar(page, tarjetaEn(page, 'Por hacer', 'Entregar informe'));
    for (const nombre of ['En progreso', 'Hecho', 'Por hacer']) {
      const destino = await cajaDe(columna(page, nombre));
      // Hacia la derecha del centro: la tarjeta asoma por el borde de la columna.
      const x = destino.x + destino.width / 2 + (nombre === 'Hecho' ? 0 : 40);
      const y = destino.y + destino.height / 2;
      const caja = await mover(x, y);
      await expect.poll(() => puntosTapados(page, 'Entregar informe', caja), nombre).toEqual([]);
      // A-13: sigue al puntero sin transición de `transform`; A-17: la sombra y el contorno, con fundido.
      expect(await transicionesBajoElPuntero(page, x, y)).toBe('outline-color, box-shadow');
    }
    // De vuelta desde la última columna hacia la primera.
    const enProgreso = await cajaDe(columna(page, 'En progreso'));
    await mover(enProgreso.x + enProgreso.width / 2, enProgreso.y + 200);
    await page.mouse.up();
    await expect(tarjetaEn(page, 'En progreso', 'Entregar informe')).toHaveCSS('opacity', '1');
    const volver = await tomar(page, tarjetaEn(page, 'En progreso', 'Entregar informe'));
    const porHacer = await cajaDe(columna(page, 'Por hacer'));
    const caja = await volver(porHacer.x + porHacer.width - 10, porHacer.y + porHacer.height - 40);
    await expect.poll(() => puntosTapados(page, 'Entregar informe', caja)).toEqual([]);
    await page.keyboard.press('Escape');
    await page.mouse.up();
    await expect(tarjetaEn(page, 'En progreso', 'Entregar informe')).toHaveCSS('opacity', '1');
    await expect(page.locator('.wg-tarjeta').filter({ hasText: 'Entregar informe' })).toHaveCount(1);
  });

  test(`RD-135 · desde una lista desplazada, que conserva su desplazamiento (${medida})`, async ({
    page,
  }) => {
    await page.setViewportSize(viewport);
    const titulos = Array.from({ length: 10 }, (_, i) => `Tarea número ${i + 1}`);
    await abrirTablero(page, titulos);
    const lista = columna(page, 'Por hacer').locator('.wg-columna__tarjetas');
    await expect(lista).toHaveCSS('overflow-y', 'auto');
    const bajada = await lista.evaluate((e) => {
      e.scrollTop = e.scrollHeight;
      return e.scrollTop;
    });
    expect(bajada).toBeGreaterThan(0);
    const mover = await tomar(page, tarjetaEn(page, 'Por hacer', 'Tarea número 9'));
    const hecho = await cajaDe(columna(page, 'Hecho'));
    const caja = await mover(hecho.x + hecho.width / 2, hecho.y + hecho.height / 2);
    await expect.poll(() => puntosTapados(page, 'Tarea número 9', caja)).toEqual([]);
    expect(await lista.evaluate((e) => e.scrollTop)).toBe(bajada);
    // Durante el arrastre, la rueda sigue desplazando la lista que está bajo el puntero.
    const origen = await cajaDe(lista);
    await mover(origen.x + origen.width / 2, origen.y + origen.height / 2);
    await page.mouse.wheel(0, -bajada);
    await expect.poll(() => lista.evaluate((e) => e.scrollTop)).toBeLessThan(bajada);
    await mover(hecho.x + hecho.width / 2, hecho.y + hecho.height / 2);
    await page.mouse.up();
    await expect(tarjetaEn(page, 'Hecho', 'Tarea número 9')).toHaveCSS('opacity', '1');
  });
}

for (const reducedMotion of ['no-preference', 'reduce'] as const) {
  test(`RD-135 · soltada, sigue entera mientras el Núcleo responde y al asentarse (${reducedMotion})`, async ({
    page,
  }) => {
    // El Núcleo simulado responde al instante: aquí `card_move` espera a que la prueba lo deje seguir.
    let retrasado = false;
    await page.route('**/src/ipc/cliente.ts*', async (ruta) => {
      const respuesta = await ruta.fetch();
      const original = await respuesta.text();
      const body = original.replace(
        ': invocarSimulado(comando, params)',
        `: comando === 'card_move'
          ? new Promise((seguir) => (window.seguirElNucleo = seguir)).then(() => invocarSimulado(comando, params))
          : invocarSimulado(comando, params)`,
      );
      retrasado = body !== original;
      await ruta.fulfill({ response: respuesta, body });
    });
    await page.setViewportSize({ width: 1200, height: 800 });
    await page.emulateMedia({ reducedMotion });
    await abrirTablero(page, ['Entregar informe']);
    expect(retrasado).toBe(true);

    const mover = await tomar(page, tarjetaEn(page, 'Por hacer', 'Entregar informe'));
    const destino = await cajaDe(columna(page, 'En progreso'));
    const caja = await mover(destino.x + destino.width / 2 + 60, destino.y + 200);
    await page.mouse.up();
    // A-18: se queda donde se soltó, entera.
    await expect.poll(() => puntosTapados(page, 'Entregar informe', caja)).toEqual([]);

    // A-18: se asienta fuera de las listas, así ninguna la recorta en el camino.
    await page.evaluate(() => {
      const ventana = window as unknown as { asentamiento: Promise<boolean> };
      ventana.asentamiento = new Promise((listo) => {
        new MutationObserver((cambios, observador) => {
          const el = cambios
            .map((c) => c.target as HTMLElement)
            .find((e) => e.classList.contains('wg-asentando'));
          if (!el) return;
          observador.disconnect();
          listo(el.closest('.wg-columna__tarjetas') === null);
        }).observe(document.body, { subtree: true, attributes: true, attributeFilter: ['class'] });
      });
    });
    await page.evaluate(() => (window as unknown as { seguirElNucleo: () => void }).seguirElNucleo());
    expect(
      await page.evaluate(() => (window as unknown as { asentamiento: Promise<boolean> }).asentamiento),
    ).toBe(true);
    const asentada = tarjetaEn(page, 'En progreso', 'Entregar informe');
    await expect(asentada).toHaveCSS('opacity', '1');
    await expect(asentada).toHaveCSS('transform', 'none');
    await expect(page.locator('.wg-tarjeta').filter({ hasText: 'Entregar informe' })).toHaveCount(1);
  });
}
