// AN-05 · Asentamiento al soltar (docs/implementacion/ANIMACIONES.md A-14, A-15 y A-18). La transición calculada la
// comprueba Playwright (e2e/AN-05.spec.ts); aquí, el punto de partida, la clase y su limpieza.
import { afterEach, describe, expect, it, vi } from 'vitest';
import { asentar, CLASE_DE_ASENTAMIENTO, transformDelAsentamiento } from './asentar';

const caja = (left: number, top: number, width?: number, height?: number) => ({ left, top, width, height });

/** Los `transform` en línea por los que pasa el elemento. */
function recorrido(el: HTMLElement): string[] {
  const pasos: string[] = [];
  let valor = '';
  Object.defineProperty(el.style, 'transform', {
    configurable: true,
    get: () => valor,
    set: (v: string) => {
      valor = v;
      pasos.push(v);
    },
  });
  return pasos;
}

afterEach(() => vi.useRealTimers());

describe('A-14 y A-15 · el `transform` de partida', () => {
  it('devuelve el elemento a donde estaba pintado', () => {
    expect(transformDelAsentamiento(caja(50, 30), caja(10, 40))).toBe('translate(40px, -10px)');
  });

  it('al redimensionar escala desde el tamaño pintado al final', () => {
    expect(transformDelAsentamiento(caja(10, 10, 200, 100), caja(10, 10, 100, 100))).toBe('scale(2, 1)');
    expect(transformDelAsentamiento(caja(12, 10, 50, 200), caja(10, 10, 100, 100))).toBe(
      'translate(2px, 0px) scale(0.5, 2)',
    );
  });

  it('sin cambio, o con menos de medio píxel, no hay asentamiento', () => {
    expect(transformDelAsentamiento(caja(10, 10, 100, 100), caja(10.2, 9.8, 100.3, 100))).toBe('');
  });
});

describe('A-18 · asentar', () => {
  it('parte del sitio pintado, anima con `wg-asentando` y termina con `transform` vacío', () => {
    vi.useFakeTimers();
    const el = document.createElement('div');
    const pasos = recorrido(el);
    asentar(el, caja(60, 0), caja(0, 0));
    expect(pasos).toEqual(['translate(60px, 0px)', '']);
    expect(el.classList.contains(CLASE_DE_ASENTAMIENTO)).toBe(true);
    expect(el.style.transition).toBe('');
    vi.advanceTimersByTime(250);
    expect(el.classList.contains(CLASE_DE_ASENTAMIENTO)).toBe(false);
  });

  it('si el elemento ya está donde se pintó, no lo toca', () => {
    const el = document.createElement('div');
    asentar(el, caja(5, 5), caja(5, 5));
    expect(el.className).toBe('');
    expect(el.getAttribute('style')).toBeNull();
  });

  it('avisa cuando el elemento queda en su sitio, se haya movido o no', () => {
    vi.useFakeTimers();
    const alAcabar = vi.fn();
    asentar(document.createElement('div'), caja(5, 5), caja(5, 5), alAcabar);
    expect(alAcabar).toHaveBeenCalledTimes(1);
    asentar(document.createElement('div'), caja(60, 0), caja(0, 0), alAcabar);
    expect(alAcabar).toHaveBeenCalledTimes(1);
    vi.advanceTimersByTime(250);
    expect(alAcabar).toHaveBeenCalledTimes(2);
  });

  it('el fin de la sombra no corta el asentamiento; el del `transform` sí lo termina', () => {
    vi.useFakeTimers();
    const el = document.createElement('div');
    asentar(el, caja(60, 0), caja(0, 0));
    const fin = (propiedad: string) =>
      Object.assign(new Event('transitionend'), { propertyName: propiedad }) as TransitionEvent;
    el.dispatchEvent(fin('box-shadow'));
    expect(el.classList.contains(CLASE_DE_ASENTAMIENTO)).toBe(true);
    el.dispatchEvent(fin('transform'));
    expect(el.classList.contains(CLASE_DE_ASENTAMIENTO)).toBe(false);
  });

  it('un asentamiento nuevo no lo corta el seguro del anterior', () => {
    vi.useFakeTimers();
    const el = document.createElement('div');
    asentar(el, caja(60, 0), caja(0, 0));
    vi.advanceTimersByTime(40);
    asentar(el, caja(0, 40), caja(0, 0));
    vi.advanceTimersByTime(20);
    expect(el.classList.contains(CLASE_DE_ASENTAMIENTO)).toBe(true);
    vi.advanceTimersByTime(250);
    expect(el.classList.contains(CLASE_DE_ASENTAMIENTO)).toBe(false);
  });
});
