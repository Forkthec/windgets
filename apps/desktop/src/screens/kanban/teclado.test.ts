// PL-02 (S7, SPEC_Planificador.md PL-02 parte 6): a qué lugar lleva cada flecha al arrastrar con el teclado y qué se
// anuncia. El arrastre real está en e2e/PL-02.spec.ts.
import { describe, expect, it } from 'vitest';
import { ENCABEZADO } from './arrastre';
import { anuncioDelLugar, type Modelo, siguienteLugar } from './teclado';

const TABLERO: Modelo = [
  { id: 'a', nombre: 'Por hacer', tarjetas: ['1', '2', '3'] },
  { id: 'b', nombre: 'En progreso', tarjetas: ['4'] },
  { id: 'c', nombre: 'Hecho', tarjetas: [] },
];

describe('PL-02 · flechas sobre una tarjeta', () => {
  it('a la derecha pasa a la columna siguiente, en el mismo puesto o al final', () => {
    expect(siguienteLugar(TABLERO, '1', undefined, 'ArrowRight')).toEqual({ columna: 'b', tarjeta: '4' });
    expect(siguienteLugar(TABLERO, '3', undefined, 'ArrowRight')).toEqual({ columna: 'b' });
    expect(siguienteLugar(TABLERO, '3', { columna: 'b' }, 'ArrowRight')).toEqual({ columna: 'c' });
  });

  it('abajo y arriba recorren los puestos de la columna, hasta el final', () => {
    expect(siguienteLugar(TABLERO, '1', undefined, 'ArrowDown')).toEqual({ columna: 'a', tarjeta: '3' });
    expect(siguienteLugar(TABLERO, '1', { columna: 'a', tarjeta: '3' }, 'ArrowDown')).toEqual({
      columna: 'a',
    });
    expect(siguienteLugar(TABLERO, '3', undefined, 'ArrowUp')).toEqual({ columna: 'a', tarjeta: '2' });
  });

  it('sin más columnas ni puestos en esa dirección, no se mueve', () => {
    expect(siguienteLugar(TABLERO, '1', undefined, 'ArrowLeft')).toBeNull();
    expect(siguienteLugar(TABLERO, '1', undefined, 'ArrowUp')).toBeNull();
    expect(siguienteLugar(TABLERO, '4', { columna: 'c' }, 'ArrowRight')).toBeNull();
    expect(siguienteLugar(TABLERO, '1', { columna: 'a' }, 'ArrowDown')).toBeNull();
  });
});

describe('PL-02 · flechas sobre una columna', () => {
  it('solo a los lados', () => {
    expect(siguienteLugar(TABLERO, `${ENCABEZADO}a`, undefined, 'ArrowRight')).toEqual({ columna: 'b' });
    expect(siguienteLugar(TABLERO, `${ENCABEZADO}a`, { columna: 'c' }, 'ArrowLeft')).toEqual({
      columna: 'b',
    });
    expect(siguienteLugar(TABLERO, `${ENCABEZADO}a`, undefined, 'ArrowDown')).toBeNull();
    expect(siguienteLugar(TABLERO, `${ENCABEZADO}c`, undefined, 'ArrowRight')).toBeNull();
  });
});

describe('PL-02 · anuncios en español', () => {
  it('dice la columna y la posición de la tarjeta', () => {
    expect(anuncioDelLugar(TABLERO, '1', { columna: 'b', tarjeta: '4' })).toBe(
      'Tarjeta movida a la columna En progreso, posición 1',
    );
    expect(anuncioDelLugar(TABLERO, '1', { columna: 'b' })).toBe(
      'Tarjeta movida a la columna En progreso, posición 2',
    );
  });

  it('de una columna dice su posición, y sin lugar no dice nada', () => {
    expect(anuncioDelLugar(TABLERO, `${ENCABEZADO}a`, { columna: 'c' })).toBe(
      'Columna movida a la posición 3',
    );
    expect(anuncioDelLugar(TABLERO, '1', undefined)).toBeUndefined();
  });
});
