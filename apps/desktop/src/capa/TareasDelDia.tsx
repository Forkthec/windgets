import { useCallback, useEffect, useState } from 'react';
import type { Escuchar } from '@/ipc/eventos';
import type { AppError, Invoke, PlannerItem, PlannerToday } from '@/types';
import { NOMBRE_DE_PRIORIDAD } from '@/screens/tarjeta/nombres';
import { EstadoVacio } from '@/ui/EstadoVacio/EstadoVacio';
import textos from '@/types/messages.es.json';
import { abrirPantalla, esUnControl } from './abrirPantalla';
import { avisoDeEscritura } from './avisoDeEscritura';

// Widget Tareas del día de la capa (P-WAL-02). Muestra las tarjetas del planificador diario (IPC-CARD-08) con
// su casilla de completada, su título, la hora del bloque horario si la tiene y su prioridad, en el mismo orden
// (HE-06-HU02-ET01). La casilla las completa (HE-06-HU03). P29 retiró «⋮» y «Mover a» del widget (HE-06-HU04): mover
// una tarjeta se hace en la aplicación, desde el detalle que abre la tarjeta (HE-06-HU08). La capa no recibe
// el mouse: el Núcleo reenvía cada selección dentro del widget y la capa hace `click()` en el elemento
// (HE-06-HU01, `entregarSeleccion`). Por eso todo el contenido queda dentro del rectángulo del widget.

/** «08:00»: la hora de inicio del bloque horario (D-169). */
function horaVisible(hora: number): string {
  return `${String(hora).padStart(2, '0')}:00`;
}

/**
 * EC-05, «Tarea vencida»: la que el Núcleo marca vencida o, sin completar, la que tiene hoy un bloque cuya hora
 * ya pasó. DUDA: EC-05 la regla por hora es PROPUESTA.
 */
function estaVencida({ card, hour }: PlannerItem, fecha: string, ahora = new Date()): boolean {
  if (card.is_completed) return false;
  if (card.is_overdue) return true;
  return hour !== null && new Date(`${fecha}T${horaVisible(hour)}:00`) < ahora;
}

interface ElementoProps {
  item: PlannerItem;
  fecha: string;
  invocar: Invoke;
  /** Vuelve a leer el día tras una acción, además de EV-07 (RNF-01). */
  alCambiar: () => void;
  /** El error de completar, o `null` al empezar otro intento. */
  alFallar: (error: AppError | null) => void;
}

/** Una tarjeta del widget: casilla, título, hora y prioridad. */
function Elemento({ item, fecha, invocar, alCambiar, alFallar }: ElementoProps) {
  const { card, hour } = item;
  const vencida = estaVencida(item, fecha);

  return (
    // HE-06-HU02-ET03, HE-06-HU03-ET04: una tarjeta completada va tachada y con la casilla marcada.
    <li
      className={`wg-tarjeta wg-fila${card.is_completed ? ' wg-tachada' : ''}${
        vencida ? ' wg-widget-tareas__vencida' : ''
      }`}
      data-testid={`tarea-fila-${card.id}`}
      // HE-06-HU08-CA01, ET01: la tarjeta, fuera de la casilla, abre su detalle en el Planificador diario.
      data-tarjeta={card.id}
      onClick={(e) => {
        if (!esUnControl(e.target)) abrirPantalla(invocar, 'planner_daily', { card_id: card.id });
      }}
    >
      {/* HE-06-HU03-ET06 y EC-05 (S4): casilla de 13,5 con un área de selección de 44 × 44; seleccionar cualquier
          punto de esa área la alterna y no abre la aplicación (CA05). */}
      <label className="wg-widget__casilla">
        <input
          type="checkbox"
          checked={card.is_completed}
          aria-label={card.title}
          data-testid={`tarea-casilla-${card.id}`}
          // HE-06-HU03: marcar mueve a Hecho; desmarcar la devuelve (IPC-CARD-07). En el widget no hay mensaje.
          onChange={(e) => {
            const completed = e.target.checked;
            alFallar(null);
            void invocar('card_set_completed', { card_id: card.id, completed }).then((r) => {
              if (!r.ok) alFallar(r.error);
              alCambiar();
            });
          }}
        />
      </label>
      <span className="wg-tarjeta__titulo">{card.title}</span>
      {hour !== null && <span className="wg-widget-tareas__hora">{horaVisible(hour)}</span>}
      {card.priority && (
        <span className="wg-widget-tareas__prioridad" data-prioridad={card.priority}>
          {NOMBRE_DE_PRIORIDAD[card.priority]}
        </span>
      )}
    </li>
  );
}

export interface TareasDelDiaProps {
  invocar: Invoke;
  escuchar: Escuchar;
}

export function TareasDelDia({ invocar, escuchar }: TareasDelDiaProps) {
  const [dia, setDia] = useState<PlannerToday | null>(null);

  // EC-05, parte 8 (C-6): ni la lectura ni la escritura que fallan se quedan en silencio.
  const [falloDeLectura, setFalloDeLectura] = useState(false);
  const [aviso, setAviso] = useState<string | null>(null);

  const leer = useCallback(async () => {
    const r = await invocar('planner_get_today', {});
    if (r.ok) setDia(r.value);
    setFalloDeLectura(!r.ok);
  }, [invocar]);

  useEffect(() => {
    void leer();
    // HE-06-HU02-ET02: EV-07 tras crear, editar, completar, mover o eliminar tarjetas (CA02 a CA04).
    const dejarTarjetas = escuchar('cards_changed', () => void leer());
    // HE-06-HU02-ET04: EV-22 cuando la hora local pasa a las 00:00 (CA06).
    const dejarDia = escuchar('day_changed', () => void leer());
    return () => {
      dejarTarjetas();
      dejarDia();
    };
  }, [escuchar, leer]);

  if (!dia && !falloDeLectura) return null;
  return (
    <div
      className="wg-widget-tareas"
      data-testid="widget-tareas"
      // HE-06-HU08-CA02, ET02, ET03: los espacios sin tarjetas abren el Planificador diario.
      onClick={(e) => {
        if (e.target instanceof Element && !e.target.closest('[data-tarjeta]'))
          abrirPantalla(invocar, 'planner_daily');
      }}
    >
      <h2 className="wg-widget__rotulo" data-testid="tareas-rotulo">
        Tareas del día
      </h2>
      {falloDeLectura && <p role="alert">{textos.WIDGET_NO_CARGA}</p>}
      {aviso && <p role="alert">{aviso}</p>}
      {!dia ? null : dia.items.length === 0 ? (
        // HE-06-HU02-CA05: estado vacío (RT-04).
        <EstadoVacio texto="No tienes tarjetas para hoy." />
      ) : (
        <ul className="wg-columna__tarjetas wg-planificador" aria-label="Tarjetas de hoy">
          {dia.items.map((item) => (
            <Elemento
              key={item.card.id}
              item={item}
              fecha={dia.date}
              invocar={invocar}
              alCambiar={() => void leer()}
              alFallar={(error) => setAviso(error && avisoDeEscritura(error))}
            />
          ))}
        </ul>
      )}
    </div>
  );
}
