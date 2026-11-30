import {
  KeyboardSensor,
  PointerSensor,
  pointerWithin,
  useSensor,
  useSensors,
  type Announcements,
  type CollisionDetection,
  type KeyboardCoordinateGetter,
} from '@dnd-kit/core';
import { useCallback, useRef } from 'react';
import { ENCABEZADO, type LugarDeSoltar } from './arrastre';
import { anuncioDelLugar, esFlecha, type Modelo, siguienteLugar } from './teclado';

// Los sensores del Tablero Kanban: el puntero de siempre y el teclado (PL-02, S7). Con el teclado el destino es el
// lugar al que llevaron las flechas, no el que quede bajo un puntero que no existe.

/** El id con el que cada lugar está registrado como destino (`Kanban.tsx`). */
const idDelLugar = (lugar: LugarDeSoltar) =>
  lugar.tarjeta ? `tarjeta:${lugar.tarjeta}` : `columna:${lugar.columna}`;

const SEPARACION = 8;

export function useArrastreDelTablero(modelo: Modelo) {
  const tablero = useRef(modelo);
  tablero.current = modelo;
  const destino = useRef<LugarDeSoltar | undefined>(undefined);

  const mover: KeyboardCoordinateGetter = useCallback((evento, { context, currentCoordinates }) => {
    if (!esFlecha(evento.code)) return undefined;
    evento.preventDefault();
    const id = String(context.active?.id ?? '');
    const lugar = siguienteLugar(tablero.current, id, destino.current, evento.code);
    if (!lugar) return currentCoordinates;
    destino.current = lugar;
    const caja = context.droppableRects.get(idDelLugar(lugar));
    if (!caja) return currentCoordinates;
    if (lugar.tarjeta || id.startsWith(ENCABEZADO)) return { x: caja.left, y: caja.top };
    // El final de una columna: debajo de su última tarjeta.
    const ultima = tablero.current
      .find((c) => c.id === lugar.columna)
      ?.tarjetas.filter((t) => t !== id)
      .at(-1);
    const debajo = ultima ? context.droppableRects.get(`tarjeta:${ultima}`) : undefined;
    return debajo
      ? { x: debajo.left, y: debajo.bottom + SEPARACION }
      : { x: caja.left + SEPARACION, y: caja.top + 6 * SEPARACION };
  }, []);

  const sensores = useSensors(
    // Arrastrar empieza al desplazar el puntero unos píxeles: así seleccionar el título o «Mover a» no arrastra.
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, {
      coordinateGetter: mover,
      keyboardCodes: { start: ['Space'], cancel: ['Escape'], end: ['Space', 'Enter'] },
    }),
  );

  // ET09: con el puntero cuenta el punto donde se suelta, no lo que tapa la tarjeta arrastrada.
  const colision: CollisionDetection = useCallback((args) => {
    if (args.pointerCoordinates) return pointerWithin(args);
    return destino.current ? [{ id: idDelLugar(destino.current) }] : [];
  }, []);

  const cosa = (id: string | number) => (String(id).startsWith(ENCABEZADO) ? 'Columna' : 'Tarjeta');
  const anuncios: Announcements = {
    onDragStart: ({ active }) => `${cosa(active.id)} levantada`,
    onDragOver: ({ active, over }) =>
      anuncioDelLugar(tablero.current, String(active.id), over?.data.current as LugarDeSoltar | undefined),
    onDragEnd: ({ active }) => `${cosa(active.id)} soltada`,
    onDragCancel: () => 'Movimiento cancelado',
  };

  return {
    sensores,
    colision,
    accesibilidad: {
      announcements: anuncios,
      screenReaderInstructions: {
        draggable:
          'Pulsa Espacio para levantar, las flechas para mover, Espacio para soltar o Escape para cancelar.',
      },
    },
    /** Cada arrastre empieza sin destino de teclado. */
    empezar: () => {
      destino.current = undefined;
    },
  };
}
