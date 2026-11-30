import { expect, test, type Locator, type Page } from '@playwright/test';
import { TAMANOS } from './geometria/arnes';

// PL-06 · Agenda diaria (docs/implementacion/SPEC_Planificador.md PL-06; huellas 204-916, 217-15485 y 217-15662):
// cajas con ±2 px y el aviso al soltar en un bloque que ya pasó, que necesitan un navegador real.

const TOLERANCIA = 2;
const cerca = (medido: number, esperado: number, que: string) =>
  expect(Math.abs(medido - esperado), `${que}: ${medido} ≠ ${esperado}`).toBeLessThanOrEqual(TOLERANCIA);

async function entrar(page: Page, tamano: { width: number; height: number }) {
  await page.setViewportSize(tamano);
  await page.clock.setFixedTime(new Date(2026, 10, 24, 14, 25, 0));
  await page.goto('/');
  await page.getByLabel('Correo electrónico').fill('usuario.prueba@example.com');
  await page.getByLabel('Contraseña', { exact: true }).fill('Clave123');
  await page.getByRole('button', { name: 'Iniciar sesión' }).click();
  const menu = page.getByRole('navigation', { name: 'Menú principal' });
  await menu.getByRole('button', { name: 'Tablero Kanban' }).click();
  await page.getByRole('button', { name: 'Nueva tarjeta' }).click();
  await page.getByLabel('Título').fill('Revisar calendario');
  await page.getByRole('textbox', { name: 'Fecha límite' }).fill('27/11/2026');
  await page.getByRole('button', { name: 'Guardar' }).click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await menu.getByRole('button', { name: 'Agenda diaria' }).click();
  await expect(page.getByTestId('agenda-sin-horario').getByRole('listitem')).toHaveCount(1);
}

const caja = async (parte: Locator) => {
  const c = await parte.boundingBox();
  if (!c) throw new Error('sin caja');
  return c;
};

for (const tamano of TAMANOS)
  test(`PL-06 · días, bloques y tarjetas sin horario (${tamano.width}×${tamano.height})`, async ({
    page,
  }) => {
    await entrar(page, tamano);
    const dias = page.getByTestId('agenda-dias').getByRole('button');
    for (const [i, dia] of (await dias.all()).entries()) {
      const c = await caja(dia);
      cerca(c.width, 74, `ancho del día ${i + 1}`);
      cerca(c.height, 32, `alto del día ${i + 1}`);
    }
    const [a, b] = [
      await caja(page.getByTestId('agenda-bloque-14')),
      await caja(page.getByTestId('agenda-bloque-15')),
    ];
    // RD-79: solo la cuadrícula de horas se desplaza.
    expect(await page.getByTestId('agenda-bloques').evaluate((l) => l.scrollHeight > l.clientHeight)).toBe(
      true,
    );
    expect((await caja(page.getByTestId('agenda-bloques'))).height).toBeLessThan(tamano.height);
    cerca(a.height, 48, 'alto del bloque');
    cerca(b.y - a.y, 52, 'paso de los bloques');
    const panel = await caja(page.getByTestId('agenda-sin-horario'));
    const tarjeta = await caja(page.getByTestId('agenda-sin-horario').getByRole('listitem'));
    cerca(tarjeta.height, 48, 'alto de la tarjeta sin horario');
    // A partir de 1000 de ancho van en dos columnas (RD-79).
    if (tamano.width >= 1000) {
      cerca(panel.width, 315, 'ancho de «Tarjetas sin horario»');
      cerca(panel.height, 114, 'alto de «Tarjetas sin horario»');
      cerca(tarjeta.width, 283, 'ancho de la tarjeta sin horario');
      cerca(panel.x - (a.x + a.width), 19, 'separación de las columnas');
    }
    expect(
      await page.evaluate(
        () =>
          document.documentElement.scrollWidth <= window.innerWidth &&
          document.documentElement.scrollHeight <= window.innerHeight,
      ),
    ).toBe(true);
  });

test('PL-06 · soltar en un bloque pasado avisa con Advertencia y «Quitar del horario» mide 158 × 32', async ({
  page,
}) => {
  await entrar(page, TAMANOS[0]);
  const sinHorario = page.getByTestId('agenda-sin-horario');
  const arrastrar = async (desde: Locator, hasta: Locator) => {
    await hasta.evaluate((e) => {
      const lista = e.closest('ol');
      if (!lista) return;
      const c = e.getBoundingClientRect();
      const marco = lista.getBoundingClientRect();
      lista.scrollTop += c.top - marco.top - lista.clientHeight / 2 + c.height / 2;
    });
    const o = await caja(desde);
    await page.mouse.move(o.x + o.width / 2, o.y + 6);
    await page.mouse.down();
    await page.mouse.move(o.x + o.width / 2 + 10, o.y + 16, { steps: 4 });
    const d = await caja(hasta);
    await page.mouse.move(d.x + d.width / 2, d.y + d.height / 2, { steps: 12 });
    await page.mouse.move(d.x + d.width / 2 + 1, d.y + d.height / 2 + 1);
    await page.waitForTimeout(150);
    await page.mouse.up();
  };
  const pasado = page.getByTestId('agenda-bloque-9');
  await expect(pasado.getByText('Bloque pasado')).toBeAttached();
  await arrastrar(sinHorario.getByRole('listitem'), pasado);
  await expect(page.locator('.wg-resultado--advertencia')).toContainText(
    'No puedes asignar tarjetas a un bloque horario que ya pasó.',
  );
  await expect(sinHorario.getByRole('listitem')).toHaveCount(1);

  const futuro = page.getByTestId('agenda-bloque-16');
  await arrastrar(sinHorario.getByRole('listitem'), futuro);
  const quitar = await caja(futuro.getByRole('button', { name: 'Quitar del horario' }));
  cerca(quitar.width, 158, 'ancho de «Quitar del horario»');
  cerca(quitar.height, 32, 'alto de «Quitar del horario»');
  cerca((await caja(futuro)).height, 48, 'alto del bloque con tarjeta');
  await expect(sinHorario.getByText('No tienes tarjetas pendientes por programar.')).toBeVisible();
});
