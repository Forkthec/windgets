// TK-04 (TEMAS_Y_TOKENS.md §3): Nunito en 400, 500, 600 y 700, Quicksand y Space Grotesk en 400, 500 y 700, cada peso
// con su archivo en `assets/fonts`.
import { describe, expect, it } from 'vitest';
import estilos from './tokens.css?raw';

/** Los archivos de `assets/fonts`, con la misma ruta relativa que usa `tokens.css`. */
const archivos = Object.keys(import.meta.glob('../../../assets/fonts/*.woff2'));

/** Las @font-face de la hoja: familia, peso y archivo. */
const caras = [...estilos.matchAll(/@font-face\s*\{([^}]*)\}/g)].map(([, cuerpo]) => ({
  familia: /font-family:\s*'([^']+)'/.exec(cuerpo ?? '')?.[1],
  peso: Number(/font-weight:\s*(\d+)/.exec(cuerpo ?? '')?.[1]),
  url: /url\('([^']+)'\)/.exec(cuerpo ?? '')?.[1] ?? '',
}));

describe('TK-04 · Fuentes de los temas', () => {
  it.each([
    ['Nunito', [400, 500, 600, 700]],
    ['Quicksand', [400, 500, 700]],
    ['Space Grotesk', [400, 500, 700]],
  ] as const)('%s declara los pesos %j con su archivo', (familia, pesos) => {
    for (const peso of pesos) {
      const cara = caras.find((c) => c.familia === familia && c.peso === peso);
      expect(cara, `${familia} ${peso}`).toBeTruthy();
      expect(archivos, cara?.url).toContain(cara?.url);
    }
  });
});
