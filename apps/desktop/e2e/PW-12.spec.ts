import { expect, test } from '@playwright/test';

// PW-12: la ventana «Configurar» de un widget, con el Núcleo simulado.
test('PW-12 · «Apariencia» abre «Configurar Reloj» con sus selectores y «Listo» la cierra', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1093, height: 614 });
  await page.goto('/');
  await page.getByLabel('Correo electrónico').fill('usuario.prueba@example.com');
  await page.getByLabel('Contraseña', { exact: true }).fill('Clave123');
  await page.getByRole('button', { name: 'Iniciar sesión' }).click();
  await page.getByTestId('barra-opcion-personalization').click();
  await page.getByRole('button', { name: /4 Widgets/ }).click();
  await page.getByTestId('widgets-panel').getByRole('button', { name: 'Apariencia' }).first().click();
  const ventana = page.getByRole('dialog', { name: 'Configurar Reloj' });
  for (const campo of ['Formato', 'Apariencia', 'Transparencia', 'Tamaño de texto']) {
    await expect(ventana.getByText(campo, { exact: true })).toBeVisible();
  }
  await page.screenshot({ path: `${process.env.CAPTURAS ?? 'test-results'}/pw12.png` });
  await ventana.getByRole('button', { name: 'Listo' }).click();
  await expect(ventana).toHaveCount(0);
});
