import type { DragEndEvent, DragMoveEvent } from '@dnd-kit/core';
import { useLayoutEffect, useRef, useState } from 'react';
import type { PlannerToday } from '@/types';
import textos from '@/types/messages.es.json';
import { useMensajeDeResultado } from '@/ui/MensajeResultado/MensajeResultado';
import { asentar, type Caja } from '@/ui/movimiento/asentar';
import { useNucleo } from '@/ventana_principal/VentanaPrincipal';
import { avisoDelArrastre, destinoDelArrastre, indiceDeInsercion } from './arrastre';

// El arrastre de una fila de la lista (PL-01a): la línea de inserción (A-19), la fila que se queda donde se soltó
// mientras el Núcleo responde y el asentamiento de todas (A-18).

const ALTO_DE_LA_LINEA = 3;

// Los anuncios del arrastre en español (SPEC_Planificador, S7). La lista no tiene arrastre con teclado: la ordena el
// Núcleo por hora, y sin instrucciones de uso para lectores de pantalla.
export const ACCESIBILIDAD_DEL_ARRASTRE = {
  announcements: {
    onDragStart: () => 'Tarjeta levantada',
    onDragOver: () => undefined,
    onDragEnd: () => 'Tarjeta soltada',
    onDragCancel: () => 'Movimiento cancelado',
  },
  screenReaderInstructions: { draggable: '' },
};
/** La separación entre filas (planificador.css). */
const SEPARACION = 2;

/** La fila soltada y el `transform` con el que se soltó. */
export interface FilaRetenida {
  id: string;
  transform: string;
}

interface Soltado {
  vez: number;
  dia: PlannerToday | null;
  retenida: FilaRetenida | null;
}

/** El hueco donde caería la fila: su índice entre las demás y la altura de la línea dentro de la lista. */
interface Hueco {
  indice: number;
  y: number;
}

const filas = (lista: HTMLElement | null) =>
  Array.from(lista?.querySelectorAll<HTMLElement>('[data-asentar]') ?? []);

/** El hueco bajo el puntero, o nada si el puntero salió de la lista. */
function huecoBajoElPuntero(lista: HTMLElement | null, id: string, evento: DragMoveEvent): Hueco | null {
  const inicio = evento.activatorEvent as Partial<PointerEvent>;
  if (!lista || inicio.clientX === undefined || inicio.clientY === undefined) return null;
  const x = inicio.clientX + evento.delta.x;
  const y = inicio.clientY + evento.delta.y;
  const marco = lista.getBoundingClientRect();
  if (x < marco.left || x > marco.right || y < marco.top || y > marco.bottom) return null;
  const demas = filas(lista)
    .filter((f) => f.dataset.asentar !== id)
    .map((f) => f.getBoundingClientRect());
  const indice = indiceDeInsercion(demas, y);
  const debajo = demas[indice];
  const arriba = demas[indice - 1];
  const centro = debajo ? debajo.top - SEPARACION / 2 : (arriba?.bottom ?? marco.top) + SEPARACION / 2;
  return { indice, y: Math.round(centro - ALTO_DE_LA_LINEA / 2 - marco.top + lista.scrollTop) };
}

export function useArrastreDeLaLista(dia: PlannerToday | null, leer: () => Promise<void>) {
  const { invocar } = useNucleo();
  const mostrar = useMensajeDeResultado();
  const lista = useRef<HTMLUListElement>(null);
  const [linea, setLinea] = useState<number | null>(null);
  const [soltado, setSoltado] = useState<Soltado | null>(null);
  const medidas = useRef<Map<string, Caja> | null>(null);
  const vez = useRef(0);
  const retenida = soltado && soltado.dia === dia ? soltado.retenida : null;

  // Con el día nuevo (o el de antes, si nada cambió), cada fila se asienta desde donde estaba pintada.
  useLayoutEffect(() => {
    const desde = medidas.current;
    if (!desde || retenida) return;
    medidas.current = null;
    for (const fila of filas(lista.current)) {
      const caja = desde.get(fila.dataset.asentar ?? '');
      if (!caja) continue;
      const { left, top } = fila.getBoundingClientRect();
      asentar(fila, caja, { left, top });
    }
  }, [dia, soltado, retenida]);

  const medir = () => {
    medidas.current = new Map(
      filas(lista.current).map((f) => {
        const { left, top } = f.getBoundingClientRect();
        return [f.dataset.asentar ?? '', { left, top }];
      }),
    );
  };

  // El clic que el navegador dispara al soltar no debe alternar la casilla de la fila.
  const clicDelArrastre = useRef<(() => void) | null>(null);
  const ignorarElClic = () => {
    const anular = (e: Event) => {
      e.preventDefault();
      e.stopPropagation();
    };
    window.addEventListener('click', anular, true);
    clicDelArrastre.current = () => window.removeEventListener('click', anular, true);
  };
  const volverAAtenderElClic = () => {
    const quitar = clicDelArrastre.current;
    clicDelArrastre.current = null;
    if (quitar) setTimeout(quitar, 0);
  };

  const escribir = async (id: string, indice: number): Promise<void> => {
    if (!dia) return;
    const destino = destinoDelArrastre(dia.items, id, indice);
    if (destino.tipo === 'sin_hora') mostrar(textos.ARRASTRE_SIN_HORA, 'info');
    if (destino.tipo !== 'asignar') return;
    const r = await invocar('card_assign_time_block', { card_id: id, date: dia.date, hour: destino.hora });
    if (r.ok) mostrar(r.result_message?.message ?? '');
    else {
      const aviso = avisoDelArrastre(r.error);
      if (aviso) mostrar(aviso.texto, aviso.tipo);
    }
    await leer();
  };

  return {
    lista,
    linea,
    retenida,
    manejadores: {
      onDragStart: () => ignorarElClic(),
      onDragMove: (evento: DragMoveEvent) => {
        const id = String(evento.active.id);
        const hueco = huecoBajoElPuntero(lista.current, id, evento);
        const origen = dia?.items.findIndex((i) => i.card.id === id);
        setLinea(hueco && hueco.indice !== origen ? hueco.y : null);
      },
      onDragEnd: (evento: DragEndEvent) => {
        const id = String(evento.active.id);
        setLinea(null);
        volverAAtenderElClic();
        medir();
        const hueco = huecoBajoElPuntero(lista.current, id, evento);
        const cambia = !!dia && !!hueco && destinoDelArrastre(dia.items, id, hueco.indice).tipo === 'asignar';
        const turno = ++vez.current;
        const transform = `translate(${evento.delta.x}px, ${evento.delta.y}px)`;
        setSoltado({ vez: turno, dia, retenida: cambia ? { id, transform } : null });
        if (!hueco) return;
        void escribir(id, hueco.indice).finally(() =>
          setSoltado((s) => (s && s.vez === turno ? { ...s, retenida: null } : s)),
        );
      },
      onDragCancel: () => {
        setLinea(null);
        volverAAtenderElClic();
        medir();
        setSoltado({ vez: ++vez.current, dia, retenida: null });
      },
    },
  };
}
