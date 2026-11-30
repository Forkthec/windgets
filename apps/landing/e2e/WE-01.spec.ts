import { expect, test } from '@playwright/test';
import { informar, WINDOWS_X64 } from './navegador';

// WE-01 · Landing «Windgets para Windows» (SPEC_Instalador_y_web.md; S18, R30): lo medible de 84:1050 dentro de
// la landing actual y las dos causas de una descarga que no inicia.

const API = 'https://api.github.com/repos/prueba/windgets/releases/latest';
const NO_DISPONIBLE = 'No pudimos iniciar la descarga. Intenta de nuevo.';
const SIN_CONEXION = 'No pudimos conectar para iniciar la descarga. Revisa tu conexión e intenta de nuevo.';

test.beforeEach(async ({ page }) => {
  await informar(page, WINDOWS_X64);
});

test('WE-01 · título de la lámina, botón Principal y requisitos', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 790 });
  await page.goto('/');
  await expect(page.getByTestId('landing-titulo')).toHaveText('Windgets para Windows');
  await expect(page.getByTestId('landing-requisitos')).toContainText('Windows 11');
  const boton = page.getByTestId('descarga-boton');
  await expect(boton).toHaveCSS('height', '56px');
  await expect(boton).toHaveCSS('border-radius', '9px');
  await expect(boton).toHaveCSS('background-color', 'rgb(0, 217, 226)');
  await expect(boton).toHaveCSS('border-top-color', 'rgb(18, 18, 22)');
  await expect(boton).toHaveCSS('box-shadow', 'rgb(18, 18, 22) 3px 5px 0px 0px');
});

test('WE-01 · D6: el foco es un anillo de 2 px separado 3 px', async ({ page }) => {
  await page.goto('/');
  await page.keyboard.press('Tab');
  const boton = page.getByTestId('descarga-boton');
  await expect(boton).toBeFocused();
  await expect(boton).toHaveCSS('outline-width', '2px');
  await expect(boton).toHaveCSS('outline-offset', '3px');
});

test('WE-01 · R30: cada causa muestra su aviso y la nueva reemplaza a la anterior', async ({ page }) => {
  let caida = true;
  await page.route(API, (r) =>
    caida ? r.abort('internetdisconnected') : r.fulfill({ status: 404, json: { message: 'Not Found' } }),
  );
  await page.goto('/');
  const boton = page.getByTestId('descarga-boton');
  const aviso = page.getByTestId('descarga-aviso');
  await boton.click();
  await expect(aviso).toHaveText(SIN_CONEXION);
  await expect(aviso).toHaveAttribute('role', 'alert');
  await expect(boton).toBeEnabled();
  caida = false;
  await boton.click();
  await expect(aviso).toHaveText(NO_DISPONIBLE);
  await expect(aviso).toHaveCount(1);
});
