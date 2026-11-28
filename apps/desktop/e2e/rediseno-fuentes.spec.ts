import { expect, test } from '@playwright/test';

// TK-04 · El navegador carga cada peso de Nunito, Quicksand y Space Grotesk desde `assets/fonts` (TEMAS_Y_TOKENS.md §3).
test('TK-04 · las fuentes de los temas se cargan en todos sus pesos', async ({ page }) => {
  await page.goto('/');
  const cargadas = await page.evaluate(async () => {
    const pedidas = [
      ['Nunito', [400, 500, 600, 700]],
      ['Quicksand', [400, 500, 700]],
      ['Space Grotesk', [400, 500, 700]],
    ] as const;
    const salida: string[] = [];
    for (const [familia, pesos] of pedidas)
      for (const peso of pesos) {
        const caras = await document.fonts.load(`${peso} 14px '${familia}'`);
        if (caras.some((c) => c.status === 'loaded')) salida.push(`${familia} ${peso}`);
      }
    return salida;
  });
  expect(cargadas).toEqual([
    'Nunito 400',
    'Nunito 500',
    'Nunito 600',
    'Nunito 700',
    'Quicksand 400',
    'Quicksand 500',
    'Quicksand 700',
    'Space Grotesk 400',
    'Space Grotesk 500',
    'Space Grotesk 700',
  ]);
});
