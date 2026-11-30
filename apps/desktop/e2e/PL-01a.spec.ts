import { expect, test, type Locator, type Page } from '@playwright/test';

// PL-01a (S6) · Arrastrar una fila de la lista del Planificador diario le cambia la hora. Necesita un navegador real
// (cajas, dnd-kit y el clic que sigue al soltar). La hora se pone a las 23:00 para que el bloque nunca haya pasado.

async function entrar(page: Page, titulos: string[]) {
  await page.setViewportSize({ width: 1200, height: 800 });
  await page.goto('/');
  await page.getByLabel('Correo electrónico').fill('usuario.prueba@example.com');
  await page.getByLabel('Contraseña', { exact: true }).fill('Clave123');
  await page.getByRole('button', { name: 'Iniciar sesión' }).click();
  for (const titulo of titulos) {
    await page.getByRole('button', { name: 'Nueva tarjeta' }).click();
    await page.getByLabel('Título').fill(titulo);
    await page.getByRole('button', { name: 'Guardar' }).click();
    await expect(page.getByRole('dialog')).toHaveCount(0);
  }
  await expect(filas(page)).toHaveCount(titulos.length);
}

const filas = (page: Page) => page.getByTestId('planificador-lista').getByRole('listitem');
const titulos = (page: Page) => page.getByTestId('planificador-lista').locator('.wg-tarjeta__titulo');

/** Pone la fila `titulo` a las 23:00 con el Núcleo simulado y hace que la pantalla vuelva a leer. */
async function aLas23(page: Page, titulo: string) {
  await page.evaluate(async (nombre) => {
    const ruta = '/src/ipc/simulado.ts';
    const { invocarSimulado } = await import(/* @vite-ignore */ ruta);
    const hoy = await invocarSimulado('planner_get_today', {});
    const tarjeta = hoy.value.items.find((i: { card: { title: string } }) => i.card.title === nombre).card;
    await invocarSimulado('card_assign_time_block', { card_id: tarjeta.id, date: hoy.value.date, hour: 23 });
  }, titulo);
  // La pantalla se vuelve a leer al entrar otra vez.
  const menu = page.getByRole('navigation', { name: 'Menú principal' });
  await menu.getByRole('button', { name: 'Etiquetas' }).click();
  await menu.getByRole('button', { name: 'Planificador diario' }).click();
  await expect(filas(page).first()).toContainText('23:00');
}

async function arrastrar(page: Page, desde: Locator, y: number) {
  const caja = await desde.boundingBox();
  if (!caja) throw new Error('La fila no tiene caja');
  await page.mouse.move(caja.x + 200, caja.y + 10);
  await page.mouse.down();
  await page.mouse.move(caja.x + 200, caja.y + 20, { steps: 4 });
  await page.mouse.move(caja.x + 200, y, { steps: 10 });
  await page.mouse.move(caja.x + 201, y);
  await page.waitForTimeout(150);
}

test('PL-01a · arrastrar una fila sobre otra con hora le da esa hora, sin marcarla', async ({ page }) => {
  await entrar(page, ['Primera', 'Segunda', 'Tercera']);
  await aLas23(page, 'Primera');
  const primera = await filas(page).first().boundingBox();
  const tercera = filas(page).filter({ hasText: 'Tercera' });
  await arrastrar(page, tercera, (primera?.y ?? 0) + 6);
  // A-17 y A-19: la fila levantada y la línea de 518 × 3 en el hueco.
  await expect(tercera).toHaveClass(/wg-tarjeta--arrastrada/);
  const linea = page.getByTestId('planificador-linea-insercion');
  await expect(linea).toHaveCSS('height', '3px');
  await expect(linea).toHaveCSS('width', '518px');
  await expect(linea).toHaveCSS('transition-property', 'opacity, transform');
  const caja = await linea.boundingBox();
  expect(Math.abs((caja?.x ?? 0) - 203)).toBeLessThanOrEqual(2);
  await page.mouse.up();
  await expect(page.getByText('Tarjeta asignada al bloque 23:00 – 00:00.').last()).toBeVisible();
  await expect(tercera).toContainText('23:00');
  await expect(linea).toHaveCount(0);
  // Las dos de las 23:00 van antes que la que no tiene hora.
  await expect(titulos(page).last()).toHaveText('Segunda');
  // El clic que sigue al soltar no marca la tarjeta.
  await page.waitForTimeout(500);
  await expect(page.getByRole('checkbox', { name: 'Tercera' })).not.toBeChecked();
  await expect(tercera).toHaveCSS('transform', 'none');
  // Un clic normal sigue marcando.
  await page.getByRole('checkbox', { name: 'Segunda' }).click();
  await expect(page.getByRole('checkbox', { name: 'Segunda' })).toBeChecked();
});

test('PL-01a · sin vecinas con hora no escribe y lo explica; la fila vuelve a su sitio', async ({ page }) => {
  await entrar(page, ['Primera', 'Segunda']);
  const primera = await filas(page).first().boundingBox();
  const segunda = filas(page).filter({ hasText: 'Segunda' });
  await arrastrar(page, segunda, (primera?.y ?? 0) + 6);
  await page.mouse.up();
  await expect(
    page.getByText('Suelta la tarjeta junto a otra que tenga hora para cambiar su hora.'),
  ).toBeVisible();
  await expect(titulos(page)).toHaveText(['Primera', 'Segunda']);
  await expect(segunda).toContainText('Sin hora');
  await expect(segunda).toHaveCSS('transform', 'none');
  await expect(page.getByRole('checkbox', { name: 'Segunda' })).not.toBeChecked();
});

test('PL-01a · soltar fuera de la lista no pide nada', async ({ page }) => {
  await entrar(page, ['Primera', 'Segunda']);
  await aLas23(page, 'Primera');
  const segunda = filas(page).filter({ hasText: 'Segunda' });
  await arrastrar(page, segunda, 60);
  await expect(page.getByTestId('planificador-linea-insercion')).toHaveCount(0);
  await page.mouse.up();
  await expect(segunda).toContainText('Sin hora');
  await expect(segunda).toHaveCSS('transform', 'none');
});
