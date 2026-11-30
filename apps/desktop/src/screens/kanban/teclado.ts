import { ENCABEZADO, type LugarDeSoltar } from './arrastre';

// Arrastre del Tablero Kanban con el teclado (docs/implementacion/SPEC_Planificador.md PL-02, S7, RNF-30; pieza
// PL-02): Espacio levanta, las flechas mueven, Espacio o Enter sueltan y Esc cancela. Aquí, a qué lugar lleva cada
// flecha y lo que se anuncia.

/** Las columnas en su orden, con los ids de sus tarjetas. */
export type Modelo = ReadonlyArray<{ id: string; nombre: string; tarjetas: readonly string[] }>;

export type Flecha = 'ArrowLeft' | 'ArrowRight' | 'ArrowUp' | 'ArrowDown';

export const esFlecha = (codigo: string): codigo is Flecha =>
  codigo === 'ArrowLeft' || codigo === 'ArrowRight' || codigo === 'ArrowUp' || codigo === 'ArrowDown';

/** La posición de la tarjeta `id` como lugar: su columna y su puesto entre las demás. */
function puestoDe(modelo: Modelo, id: string, lugar: LugarDeSoltar | undefined) {
  const columna = modelo.findIndex((c) => (lugar ? c.id === lugar.columna : c.tarjetas.includes(id)));
  const c = modelo[columna];
  if (!c) return null;
  const demas = c.tarjetas.filter((t) => t !== id);
  // Sin lugar todavía, el puesto propio; sin tarjeta en el lugar, el final de la columna.
  const indice = lugar
    ? lugar.tarjeta
      ? demas.indexOf(lugar.tarjeta)
      : demas.length
    : c.tarjetas.indexOf(id);
  return { columna, indice: indice < 0 ? demas.length : indice };
}

function lugarDe(modelo: Modelo, id: string, columna: number, indice: number): LugarDeSoltar | null {
  const c = modelo[columna];
  if (!c) return null;
  const tarjeta = c.tarjetas.filter((t) => t !== id)[indice];
  return tarjeta ? { columna: c.id, tarjeta } : { columna: c.id };
}

/**
 * El lugar al que lleva `flecha` a lo que se arrastra (`id`, una tarjeta o `encabezado:<columna>`) desde `lugar`
 * (`undefined`: donde estaba), o `null` si en esa dirección no hay más.
 */
export function siguienteLugar(
  modelo: Modelo,
  id: string,
  lugar: LugarDeSoltar | undefined,
  flecha: Flecha,
): LugarDeSoltar | null {
  const paso = flecha === 'ArrowLeft' || flecha === 'ArrowUp' ? -1 : 1;
  if (id.startsWith(ENCABEZADO)) {
    if (flecha === 'ArrowUp' || flecha === 'ArrowDown') return null;
    const actual = lugar?.columna ?? id.slice(ENCABEZADO.length);
    const destino = modelo[modelo.findIndex((c) => c.id === actual) + paso];
    return destino ? { columna: destino.id } : null;
  }
  const puesto = puestoDe(modelo, id, lugar);
  if (!puesto) return null;
  if (flecha === 'ArrowLeft' || flecha === 'ArrowRight') {
    const columna = puesto.columna + paso;
    const largo = modelo[columna]?.tarjetas.filter((t) => t !== id).length;
    return largo === undefined ? null : lugarDe(modelo, id, columna, Math.min(puesto.indice, largo));
  }
  const largo = modelo[puesto.columna]?.tarjetas.filter((t) => t !== id).length ?? 0;
  const indice = puesto.indice + paso;
  return indice < 0 || indice > largo ? null : lugarDe(modelo, id, puesto.columna, indice);
}

/** Lo que oye quien usa un lector de pantalla al pasar por `lugar` (parte 6). */
export function anuncioDelLugar(modelo: Modelo, id: string, lugar: LugarDeSoltar | undefined) {
  if (!lugar) return undefined;
  if (id.startsWith(ENCABEZADO)) {
    const posicion = modelo.findIndex((c) => c.id === lugar.columna) + 1;
    return posicion ? `Columna movida a la posición ${posicion}` : undefined;
  }
  const columna = modelo.find((c) => c.id === lugar.columna);
  const puesto = puestoDe(modelo, id, lugar);
  return columna && puesto
    ? `Tarjeta movida a la columna ${columna.nombre}, posición ${puesto.indice + 1}`
    : undefined;
}
