// AN-05 · A-19 (docs/implementacion/ANIMACIONES.md): dónde se dibuja la línea de inserción del Tablero Kanban. jsdom
// no calcula posiciones: cada elemento recibe aquí su caja. El arrastre real está en e2e/AN-05.spec.ts.
import { describe, expect, it } from 'vitest';
import { ENCABEZADO } from './arrastre';
import { lineaDeInsercion } from './insercion';

function conCaja<T extends Element>(el: T, left: number, top: number, width: number, height: number): T {
  el.getBoundingClientRect = () =>
    ({ left, top, width, height, right: left + width, bottom: top + height }) as DOMRect;
  return el;
}

/** Tablero en (100, 50): «a» con las tarjetas «1» y «2»; «b», vacía. */
function tablero() {
  const raiz = document.createElement('div');
  raiz.innerHTML = `
    <section data-asentar="columna:a"><h2 class="wg-columna__encabezado"></h2>
      <ul><li data-asentar="tarjeta:1"></li><li data-asentar="tarjeta:2"></li></ul></section>
    <section data-asentar="columna:b"><h2 class="wg-columna__encabezado"></h2></section>`;
  const en = (selector: string) => raiz.querySelector(selector) as HTMLElement;
  conCaja(raiz, 100, 50, 600, 400);
  conCaja(en('[data-asentar="columna:a"]'), 100, 62, 260, 380);
  conCaja(en('[data-asentar="tarjeta:1"]'), 108, 108, 244, 70);
  conCaja(en('[data-asentar="tarjeta:2"]'), 108, 186, 244, 70);
  conCaja(en('[data-asentar="columna:b"]'), 372, 62, 260, 380);
  conCaja(en('[data-asentar="columna:b"] h2'), 384, 72, 240, 28);
  return raiz;
}

describe('A-19 · línea de inserción', () => {
  it('sobre una tarjeta va encima de ella, a media separación', () => {
    expect(lineaDeInsercion(tablero(), '1', { columna: 'a', tarjeta: '2' })).toEqual({
      x: 8,
      y: 131,
      ancho: 244,
    });
  });

  it('sobre una columna va debajo de su última tarjeta, sin contar la que se arrastra', () => {
    expect(lineaDeInsercion(tablero(), '2', { columna: 'a' })).toEqual({ x: 8, y: 131, ancho: 244 });
  });

  it('en una columna sin tarjetas va debajo de su encabezado', () => {
    expect(lineaDeInsercion(tablero(), '1', { columna: 'b' })).toEqual({ x: 280, y: 53, ancho: 244 });
  });

  it('cuenta el desplazamiento horizontal del tablero', () => {
    const raiz = tablero();
    Object.defineProperty(raiz, 'scrollLeft', { value: 40 });
    expect(lineaDeInsercion(raiz, '1', { columna: 'a', tarjeta: '2' })?.x).toBe(48);
  });

  it.each([
    ['fuera de las columnas', '1', undefined],
    ['sobre sí misma', '1', { columna: 'a', tarjeta: '1' }],
    ['al arrastrar una columna', `${ENCABEZADO}a`, { columna: 'b' }],
    ['sobre un lugar que ya no está', '1', { columna: 'a', tarjeta: '9' }],
  ])('no hay línea %s', (_, id, lugar) => {
    expect(lineaDeInsercion(tablero(), id, lugar)).toBeNull();
  });
});
