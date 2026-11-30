// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { marcarEncima } from './punteroReenviado';

describe('EV-31 · Puntero encima en la capa', () => {
  it('marca el titular bajo el puntero, desmarca el anterior y limpia al salir', () => {
    document.body.innerHTML =
      '<button class="wg-widget-noticias__titular"><span id="a">Uno</span></button>' +
      '<button class="wg-widget-noticias__titular" id="b">Dos</button>';
    const [a, b] = ['a', 'b'].map((id) => document.getElementById(id) as HTMLElement) as [
      HTMLElement,
      HTMLElement,
    ];
    const puntero = { x: 1, y: 1, monitor_id: '0', inside: true };
    marcarEncima(puntero, () => a);
    expect(a.parentElement?.classList.contains('wg-encima')).toBe(true);
    marcarEncima(puntero, () => b);
    expect(document.querySelectorAll('.wg-encima')).toHaveLength(1);
    expect(b.classList.contains('wg-encima')).toBe(true);
    marcarEncima({ ...puntero, inside: false }, () => b);
    expect(document.querySelectorAll('.wg-encima')).toHaveLength(0);
  });
});
