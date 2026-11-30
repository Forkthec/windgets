// PL-03 (S7, SPEC_Planificador.md PL-03, partes 6 y 10): las teclas de la rejilla mensual.
import { describe, expect, it } from 'vitest';
import { diaDeLaTecla } from './teclado';

const iso = (f: Date | null) =>
  f &&
  `${f.getFullYear()}-${String(f.getMonth() + 1).padStart(2, '0')}-${String(f.getDate()).padStart(2, '0')}`;
const desde = (fecha: string, tecla: string) => {
  const [a = 0, m = 1, d = 1] = fecha.split('-').map(Number);
  return iso(diaDeLaTecla(new Date(a, m - 1, d), tecla));
};

describe('PL-03 · teclas de la rejilla', () => {
  it.each([
    ['2026-11-30', 'ArrowRight', '2026-12-01'],
    ['2026-11-01', 'ArrowLeft', '2026-10-31'],
    ['2026-11-14', 'ArrowDown', '2026-11-21'],
    ['2026-11-03', 'ArrowUp', '2026-10-27'],
    // El 14/11/2026 es sábado.
    ['2026-11-14', 'Home', '2026-11-09'],
    ['2026-11-14', 'End', '2026-11-15'],
    ['2026-11-14', 'PageUp', '2026-10-14'],
    ['2026-11-14', 'PageDown', '2026-12-14'],
    ['2026-10-31', 'PageDown', '2026-11-30'],
    ['2026-12-31', 'PageDown', '2027-01-31'],
  ])('desde el %s, %s lleva al %s', (fecha, tecla, destino) => {
    expect(desde(fecha, tecla)).toBe(destino);
  });

  it('otra tecla no mueve', () => {
    expect(desde('2026-11-14', 'a')).toBeNull();
  });
});
