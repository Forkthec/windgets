import { describe, expect, it } from 'vitest';
import { conBarras } from './fechas';

/** Escribe carácter por carácter, como en el campo. */
const escribir = (teclas: string) => [...teclas].reduce((v, t) => conBarras(v + t, v), '');

describe('P132 · La fecha pone sus barras', () => {
  it('al escribir solo los números queda DD/MM/AAAA', () => {
    expect(escribir('01122026')).toBe('01/12/2026');
    expect(escribir('01/12/2026')).toBe('01/12/2026');
  });

  it('al borrar no vuelve a poner la barra y lo pegado se completa', () => {
    expect(conBarras('01', '01/')).toBe('01');
    expect(conBarras('01122026', '')).toBe('01/12/2026');
    expect(conBarras('1/12/2026', '')).toBe('1/12/2026');
  });
});
