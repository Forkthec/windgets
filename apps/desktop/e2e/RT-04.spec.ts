import { expect, test, type Locator } from '@playwright/test';

// RT-04 · Mensajes, opciones deshabilitadas y alineación: lo que necesita el diseño real del navegador.
// Las demás pruebas de RT-04 están en src/reglas/RT-04.test.tsx (Vitest).

async function centroVertical(elemento: Locator): Promise<number> {
  const caja = await elemento.boundingBox();
  if (!caja) throw new Error('El elemento no tiene caja');
  return caja.y + caja.height / 2;
}

test('RT-04-CA11 · Alineación vertical centrada', async ({ page }) => {
  await page.goto('/e2e/pantallas/rt.html?caso=alineacion');
  for (const titulo of ['Leer el capítulo 3', 'Preparar la exposición']) {
    const casilla = page.getByRole('checkbox', { name: titulo });
    const texto = page.getByText(titulo, { exact: true });
    const diferencia = Math.abs((await centroVertical(casilla)) - (await centroVertical(texto)));
    expect(diferencia).toBeLessThanOrEqual(1);
  }
});

test('RT-04-ET01 · Mensaje de resultado arriba a la derecha', async ({ page }) => {
  await page.goto('/e2e/pantallas/rt.html?caso=resultado');
  await page.getByRole('button', { name: 'Guardar' }).click();
  const mensaje = page.getByRole('status');
  await expect(mensaje).toContainText('Tarjeta creada.');
  const caja = await mensaje.boundingBox();
  const ventana = page.viewportSize();
  if (!caja || !ventana) throw new Error('Sin medidas');
  // MB-06 y D7 (reemplaza RD-63): en la franja superior, a 127 px del borde derecho; píldora de 42 de alto.
  expect(Math.abs(ventana.width - (caja.x + caja.width) - 127)).toBeLessThanOrEqual(2);
  await expect.poll(async () => (await mensaje.boundingBox())?.y).toBeLessThanOrEqual(6);
  expect(Math.round(caja.height)).toBeGreaterThanOrEqual(42);
  // No bloquea: el botón de la pantalla sigue respondiendo con el mensaje visible.
  await page.getByRole('button', { name: 'Guardar' }).click();
  await expect(mensaje).toBeVisible();
});
