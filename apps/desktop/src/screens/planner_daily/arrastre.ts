import type { AppError, PlannerItem } from '@/types';
import textos from '@/types/messages.es.json';
import type { TipoDeMensaje } from '@/ui/MensajeResultado/MensajeResultado';

// Arrastre sobre la lista del Planificador diario (docs/implementacion/SPEC_Planificador.md PL-01, S6; pieza PL-01a):
// soltar una fila cambia su hora con IPC-CARD-10 `card_assign_time_block` a la de la fila que queda justo debajo.

/** La caja pintada de una fila. */
export interface CajaDeFila {
  top: number;
  height: number;
}

/** Entre cuáles de las demás filas cae el puntero: cuántas tienen su mitad por encima de `y`. */
export function indiceDeInsercion(demas: readonly CajaDeFila[], y: number): number {
  return demas.filter((c) => c.top + c.height / 2 < y).length;
}

export type Destino = { tipo: 'nada' } | { tipo: 'sin_hora' } | { tipo: 'asignar'; hora: number };

/**
 * Qué pide soltar la fila `id` en el hueco `indice` de las demás. La hora es la de la fila de debajo; al final de la
 * lista, la de la de arriba; si esa no tiene hora, la de la otra vecina; sin vecinas con hora, no se llama al Núcleo.
 * Soltar donde ya estaba, o donde la hora no cambia, no escribe.
 */
export function destinoDelArrastre(items: readonly PlannerItem[], id: string, indice: number): Destino {
  const origen = items.findIndex((i) => i.card.id === id);
  const propia = items[origen];
  if (!propia || indice === origen) return { tipo: 'nada' };
  const demas = items.filter((i) => i.card.id !== id);
  const debajo = demas[indice];
  const arriba = demas[indice - 1];
  const hora = debajo ? (debajo.hour ?? arriba?.hour) : arriba?.hour;
  if (hora === null || hora === undefined) return { tipo: 'sin_hora' };
  return hora === propia.hour ? { tipo: 'nada' } : { tipo: 'asignar', hora };
}

/**
 * El aviso de un arrastre que el Núcleo rechaza (parte 8): las reglas del bloque, Advertencia; la tarjeta que ya no
 * existe, Información; cualquier otro fallo, Error con el texto de G1h. Una sesión vencida ya tiene el suyo (AC-10).
 */
export function avisoDelArrastre(error: AppError): { texto: string; tipo: TipoDeMensaje } | null {
  if (error.code === 'session.expired') return null;
  if (error.code === 'time_block.past' || error.code === 'time_block.after_due_date')
    return { texto: error.message, tipo: 'advertencia' };
  if (error.code === 'card.not_found') return { texto: error.message, tipo: 'info' };
  return { texto: textos.SERVICIO_NO_DISPONIBLE, tipo: 'error' };
}
