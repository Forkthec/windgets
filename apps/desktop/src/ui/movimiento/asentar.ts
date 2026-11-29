import { duracionDeLaTransicion, SEGURO_DE_SALIDA } from './useSalidaAnimada';

// Asentamiento al soltar (docs/implementacion/ANIMACIONES.md A-14, A-15 y A-18; pieza AN-05). El elemento ya está en
// su sitio final: se le pone el `transform` que lo devuelve a donde estaba pintado y, al quitarlo con la clase
// `wg-asentando`, recorre el camino en `--dur-medio`. Nunca se anima `left`, `top` ni el tamaño. Con «reducir
// movimiento» la clase no transiciona `transform` (tokens.css) y el elemento salta.

export const CLASE_DE_ASENTAMIENTO = 'wg-asentando';

/** Cómo terminar el asentamiento en curso de cada elemento. */
const enCurso = new WeakMap<HTMLElement, () => void>();

/** La caja pintada de un elemento; sin `width` o `height` no se compara el tamaño. */
export interface Caja {
  left: number;
  top: number;
  width?: number;
  height?: number;
}

/** Diferencias menores de medio píxel no son un cambio (las cajas medidas traen decimales). */
const desplazamiento = (desde: number, hasta: number) => (Math.abs(desde - hasta) < 0.5 ? 0 : desde - hasta);

const proporcion = (desde: number | undefined, hasta: number | undefined) =>
  desde && hasta && Math.abs(desde - hasta) >= 0.5 ? desde / hasta : 1;

/**
 * El `transform` (con origen arriba a la izquierda) que deja un elemento ya colocado en `hasta` donde estaba pintado
 * en `desde`; vacío si las dos cajas son la misma.
 */
export function transformDelAsentamiento(desde: Caja, hasta: Caja): string {
  const x = desplazamiento(desde.left, hasta.left);
  const y = desplazamiento(desde.top, hasta.top);
  const ancho = proporcion(desde.width, hasta.width);
  const alto = proporcion(desde.height, hasta.height);
  return [
    x || y ? `translate(${x}px, ${y}px)` : '',
    ancho !== 1 || alto !== 1 ? `scale(${ancho}, ${alto})` : '',
  ]
    .filter(Boolean)
    .join(' ');
}

/**
 * Asienta `el` desde la caja `desde` hasta la caja `hasta`, que es donde ya está. Al terminar quita la clase y deja
 * `transform: none`. Devuelve cómo cortar el asentamiento (por ejemplo, si el elemento se vuelve a arrastrar). Con
 * las dos cajas iguales no mueve nada. `alAcabar` se llama cuando el elemento queda en su sitio, también si no se
 * movió o si el asentamiento se cortó.
 */
export function asentar(el: HTMLElement, desde: Caja, hasta: Caja, alAcabar?: () => void): () => void {
  const transform = transformDelAsentamiento(desde, hasta);
  if (!transform) {
    alAcabar?.();
    return () => {};
  }
  // Un asentamiento anterior del mismo elemento no puede cortar el nuevo con su seguro.
  enCurso.get(el)?.();
  // El punto de partida se calcula sin transición; con él leído, quitar el `transform` es lo que se anima.
  el.style.transition = 'none';
  el.style.transformOrigin = '0 0';
  el.style.transform = transform;
  void el.offsetWidth;
  el.style.transition = '';
  el.classList.add(CLASE_DE_ASENTAMIENTO);
  el.style.transform = '';

  // Solo cuenta el `transform`: la sombra y el contorno terminan antes.
  const alTerminar = (e: TransitionEvent) => {
    if (e.target === el && e.propertyName === 'transform') terminar();
  };
  const terminar = () => {
    clearTimeout(seguro);
    el.removeEventListener('transitionend', alTerminar);
    el.classList.remove(CLASE_DE_ASENTAMIENTO);
    el.style.transformOrigin = '';
    enCurso.delete(el);
    alAcabar?.();
  };
  el.addEventListener('transitionend', alTerminar);
  const seguro = setTimeout(terminar, duracionDeLaTransicion(el) + SEGURO_DE_SALIDA);
  enCurso.set(el, terminar);
  return terminar;
}
