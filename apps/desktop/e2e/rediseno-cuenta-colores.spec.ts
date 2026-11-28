import { expect, test, type Page } from '@playwright/test';

// AC-01 (SPEC_Cuenta_y_Acceso.md, C-2) · Las pantallas de cuenta pintan con los tokens de «Windgets claro» y «oscuro»:
// fondo `marco`, nota `superficie_alta` (la crema del Figma), campos `superficie` con borde `borde_campo`, botón
// principal con borde `borde` y enlaces en `secundario`.

const TOKENS = {
  claro: {
    marco: 'rgb(245, 240, 255)',
    superficie: 'rgb(255, 255, 255)',
    superficie_alta: 'rgb(255, 251, 234)',
    borde: 'rgb(36, 28, 48)',
    borde_campo: 'rgb(118, 107, 129)',
  },
  oscuro: {
    marco: 'rgb(32, 27, 43)',
    superficie: 'rgb(43, 37, 52)',
    superficie_alta: 'rgb(48, 45, 56)',
    borde: 'rgb(175, 161, 192)',
    borde_campo: 'rgb(148, 139, 158)',
  },
} as const;

async function abrir(page: Page, modo: 'claro' | 'oscuro') {
  await page.setViewportSize({ width: 1200, height: 800 });
  await page.goto('/');
  await expect(page.getByTestId('cuenta-raiz')).toBeVisible();
  await page.getByRole('radio', { name: modo === 'claro' ? 'Claro' : 'Oscuro' }).click();
  await expect(page.getByTestId('cuenta-raiz')).toHaveAttribute('data-modo', modo);
}

for (const modo of ['claro', 'oscuro'] as const) {
  test(`AC-01 · modo ${modo}: los colores de la pantalla de cuenta salen de los tokens`, async ({ page }) => {
    await abrir(page, modo);
    const t = TOKENS[modo];
    await expect(page.getByTestId('cuenta-raiz')).toHaveCSS('background-color', t.marco);
    await expect(page.getByTestId('cuenta-nota')).toHaveCSS('background-color', t.superficie_alta);
    await expect(page.getByTestId('cuenta-nota')).toHaveCSS('border-top-color', t.borde);
    const correo = page.getByLabel('Correo electrónico');
    await expect(correo).toHaveCSS('background-color', t.superficie);
    await expect(correo).toHaveCSS('border-top-color', t.borde_campo);
    await expect(page.getByRole('button', { name: 'Iniciar sesión' })).toHaveCSS('border-top-color', t.borde);
  });
}
