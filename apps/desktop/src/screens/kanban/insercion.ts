import { ENCABEZADO, type LugarDeSoltar, movimientoDelArrastre } from './arrastre';

// Línea de inserción del Tablero Kanban (docs/implementacion/ANIMACIONES.md A-19; SPEC_Planificador.md,
// `kanban-linea-insercion`; pieza AN-05): dónde quedaría la tarjeta que se arrastra. Las medidas son relativas al
// tablero, que es quien la dibuja y la mueve con `transform`.

export const ALTO_DE_LA_LINEA = 3;
/** Separación entre tarjetas y relleno lateral de la columna (kanban.css). */
const SEPARACION = 8;

export interface Linea {
  x: number;
  y: number;
  ancho: number;
}

const conClave = (raiz: ParentNode, clave: string) =>
  Array.from(raiz.querySelectorAll<HTMLElement>('[data-asentar]')).find((e) => e.dataset.asentar === clave);

/**
 * La línea para la tarjeta `id` sobre `lugar`: encima de la tarjeta donde se soltaría o, sobre una columna, debajo
 * de su última tarjeta (o de su encabezado si no tiene otras). Sin movimiento posible (fuera de las columnas o sobre
 * sí misma), o si lo que se arrastra es una columna, no hay línea.
 */
export function lineaDeInsercion(
  tablero: HTMLElement | null,
  id: string,
  lugar: LugarDeSoltar | undefined,
): Linea | null {
  if (!tablero || !lugar || id.startsWith(ENCABEZADO) || !movimientoDelArrastre(id, lugar)) return null;
  const base = tablero.getBoundingClientRect();
  const en = (izquierda: number, centro: number, ancho: number): Linea => ({
    x: Math.round(izquierda - base.left + tablero.scrollLeft),
    y: Math.round(centro - ALTO_DE_LA_LINEA / 2 - base.top + tablero.scrollTop),
    ancho: Math.round(ancho),
  });
  if (lugar.tarjeta) {
    const caja = conClave(tablero, `tarjeta:${lugar.tarjeta}`)?.getBoundingClientRect();
    return caja ? en(caja.left, caja.top - SEPARACION / 2, caja.width) : null;
  }
  const columna = conClave(tablero, `columna:${lugar.columna}`);
  if (!columna) return null;
  const ultima = Array.from(columna.querySelectorAll<HTMLElement>('[data-asentar]'))
    .filter((e) => e.dataset.asentar !== `tarjeta:${id}`)
    .at(-1);
  if (ultima) {
    const caja = ultima.getBoundingClientRect();
    return en(caja.left, caja.bottom + SEPARACION / 2, caja.width);
  }
  const caja = columna.getBoundingClientRect();
  const encabezado = columna.querySelector('.wg-columna__encabezado')?.getBoundingClientRect();
  return en(
    caja.left + SEPARACION,
    (encabezado?.bottom ?? caja.top) + SEPARACION / 2,
    caja.width - 2 * SEPARACION,
  );
}
