import { expect, test } from '@playwright/test';

// PL-06t (S7) · «Programar» (docs/implementacion/SPEC_Planificador.md PL-06, parte 6): una tarjeta se asigna a un
// bloque y se quita de él solo con el teclado, que necesita un navegador real.

test('PL-06t · asignar y quitar un bloque solo con el teclado', async ({ page }) => {
  await page.clock.setFixedTime(new Date(2026, 10, 24, 14, 25, 0));
  await page.goto('/');
  await page.getByLabel('Correo electrónico').fill('usuario.prueba@example.com');
  await page.getByLabel('Contraseña', { exact: true }).fill('Clave123');
  await page.getByRole('button', { name: 'Iniciar sesión' }).click();
  const menu = page.getByRole('navigation', { name: 'Menú principal' });
  await menu.getByRole('button', { name: 'Tablero Kanban' }).click();
  await page.getByRole('button', { name: 'Nueva tarjeta' }).click();
  await page.getByLabel('Título').fill('Estudiar redes');
  await page.getByRole('textbox', { name: 'Fecha límite' }).fill('27/11/2026');
  await page.getByRole('button', { name: 'Guardar' }).click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await menu.getByRole('button', { name: 'Agenda diaria' }).click();

  const sinHorario = page.getByTestId('agenda-sin-horario').getByRole('listitem');
  await sinHorario.focus();
  await page.keyboard.press('Enter');
  const lista = page.getByRole('listbox', { name: 'Bloques libres' });
  await expect(lista).toBeFocused();
  await expect(lista.getByRole('option').first()).toHaveText('14:00 – 15:00');
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  const bloque = page.getByTestId('agenda-bloque-15');
  const asignada = bloque.locator('li.wg-tarjeta');
  await expect(asignada).toBeFocused();
  await expect(sinHorario).toHaveCount(0);

  // Escape cierra sin cambiar nada.
  await page.keyboard.press('Enter');
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(asignada).toBeFocused();

  await page.keyboard.press('Enter');
  await page.keyboard.press('End');
  await page.keyboard.press('Enter');
  await expect(sinHorario).toHaveCount(1);
  await expect(sinHorario).toBeFocused();
});
