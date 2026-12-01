import { describe, expect, it } from 'vitest';
import { medirMarco } from './escalaDelMarco';

describe('medirMarco (RD-198)', () => {
  it('con el tamaño del prototipo la escala es 1', () => {
    expect(medirMarco(1093, 560)).toEqual({ escala: 1, ancho: 1093, alto: 560 });
  });

  it('amplía en proporción y el marco conserva el área visible', () => {
    const { escala, ancho, alto } = medirMarco(2186, 1120);
    expect(escala).toBe(2);
    expect(ancho * escala).toBeCloseTo(2186);
    expect(alto * escala).toBeCloseTo(1120);
  });

  it('manda el lado más justo', () => {
    expect(medirMarco(1200, 800).escala).toBeCloseTo(1.098, 2);
  });

  it('limita la escala entre 0,85 y 3', () => {
    expect(medirMarco(400, 300).escala).toBe(0.85);
    expect(medirMarco(9000, 9000).escala).toBe(3);
  });
});
