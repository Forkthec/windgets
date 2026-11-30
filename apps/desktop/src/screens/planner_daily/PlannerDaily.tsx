import { DndContext, PointerSensor, useDraggable, useSensor, useSensors } from '@dnd-kit/core';
import { useCallback, useEffect, useRef, useState } from 'react';
import type { Label, PlannerItem, PlannerSummary, PlannerToday, ScreenParams } from '@/types';
import { Boton } from '@/ui/Boton/Boton';
import { IconoMas } from '@/ui/Iconos/Iconos';
import { Esqueleto, useEsqueleto } from '@/ui/Esqueleto/Esqueleto';
import { EstadoVacio } from '@/ui/EstadoVacio/EstadoVacio';
import { useMensajeDeResultado, useMostrarError } from '@/ui/MensajeResultado/MensajeResultado';
import { useNucleo, useParametrosDeNavegacion } from '@/ventana_principal/VentanaPrincipal';
import textos from '@/types/messages.es.json';
import { fechaIso, fechaLarga, hoy } from '../tarjeta/fechas';
import { useDensidad } from '../useDensidad';
import { MiniCalendario } from './MiniCalendario';
import { NOMBRE_DE_PRIORIDAD, NOMBRE_DE_TIPO } from '../tarjeta/nombres';
import './planificador.css';
import { ProximasAVencer } from './ProximasAVencer';
import { Saludo } from './Saludo';
import { useVentanasDeTarjeta } from '../tarjeta/useVentanasDeTarjeta';
import { ACCESIBILIDAD_DEL_ARRASTRE, useArrastreDeLaLista } from './useArrastreDeLaLista';

// P-PLA-01 Planificador diario, la pantalla principal (Menú principal > Planificador > Planificador diario;
// HE-12-HU01). Las tarjetas vienen del Núcleo (IPC-CARD-08), que lee solo la base local: sin conexión muestra
// lo guardado (ET09). La casilla de completada actúa con HE-12-HU02 y el resumen de avance es de HE-12-HU03.
// El indicador «Sin conexión» de CA05 es de HE-15-HU02.

/**
 * rediseno_final_backend.md §3.1 (P32): una casilla que se cambia varias veces seguidas envía solo el último valor,
 * 300 ms después del último clic. Mientras tanto la fila muestra el valor elegido.
 */
export const ESPERA_DE_CASILLAS_MS = 300;

/** «08:00»: la hora de inicio del bloque horario (ET05). */
function horaVisible(hora: number): string {
  return `${String(hora).padStart(2, '0')}:00`;
}

/**
 * Una tarjeta de la lista: casilla de completada, título, hora si la tiene, prioridad y el botón de información
 * «i» (ET04). Toda la tarjeta, salvo la «i», es la etiqueta de la casilla: seleccionar cualquier parte la alterna
 * (HE-12-HU02-ET01). La «i» abre el Detalle de tarjeta (ET10).
 */
interface ElementoProps {
  item: PlannerItem;
  /** Las etiquetas del usuario, por id: su nombre (RD-39) y su color (PL-01). */
  etiquetas: ReadonlyMap<string, Label>;
  alAbrir: (id: string) => void;
  alCompletar: (id: string, completada: boolean) => void;
  /** A-18: el `transform` con el que se soltó la fila, mientras el Núcleo responde. */
  retenida: string | undefined;
}

/**
 * docs/rediseno.md RD-39 (Figma 81:32, 81:33): el tipo y los nombres de las etiquetas («Tarea · Proyecto»).
 */
export function detalleDeLaFila(item: PlannerItem, etiquetas: ReadonlyMap<string, Label>): string {
  const nombres = item.card.label_ids.flatMap((id) => etiquetas.get(id)?.name ?? []);
  return [NOMBRE_DE_TIPO[item.card.type], ...nombres].join(' · ');
}

/** RD-197 (204:622): la fila muestra las etiquetas; «Tarea», el tipo por defecto, solo se lee. */
function DetalleDeLaFila({ texto }: { texto: string }) {
  const tarea = NOMBRE_DE_TIPO.task;
  if (texto !== tarea && !texto.startsWith(`${tarea} · `))
    return <span className="wg-planificador__detalle">{texto}</span>;
  const resto = texto.slice(`${tarea} · `.length);
  if (!resto) return <span className="wg-planificador__detalle wg-oculto">{texto}</span>;
  return (
    <span className="wg-planificador__detalle">
      <span className="wg-oculto">{`${tarea} · `}</span>
      {resto}
    </span>
  );
}

// PL-01 (huella 204-622): fila de 44 con la barra de la etiqueta a la izquierda, la casilla, y el título sobre la hora
// y el detalle; la prioridad (RD-39) y la «i» al final.
function Elemento({ item, etiquetas, alAbrir, alCompletar, retenida }: ElementoProps) {
  const { card, hour } = item;
  // PL-01a (S6): la fila se arrastra para cambiar su hora.
  const arrastre = useDraggable({ id: card.id });
  const { transform } = arrastre;
  const desplazada = transform ? `translate(${transform.x}px, ${transform.y}px)` : retenida;
  // La barra lleva el color de la primera etiqueta; el nombre va escrito en el detalle.
  const etiqueta = card.label_ids.flatMap((id) => etiquetas.get(id) ?? [])[0];
  return (
    // ET07 y HE-12-HU02-ET05: una tarjeta en Hecho va tachada y con la casilla marcada.
    // HE-12-HU02-ET01 (P26): un clic en el borde vacío de la tarjeta, fuera de la casilla y de la «i», también la
    // alterna. La casilla sigue siendo el control del teclado.
    <li
      ref={arrastre.setNodeRef}
      className={`wg-tarjeta wg-fila wg-planificador__fila${card.is_completed ? ' wg-tachada' : ''}${
        arrastre.isDragging || retenida ? ' wg-tarjeta--arrastrada' : ''
      }`}
      data-testid={`planificador-fila-${card.id}`}
      data-asentar={card.id}
      style={desplazada ? { transform: desplazada } : undefined}
      {...arrastre.listeners}
      onClick={(e) => {
        if (e.target === e.currentTarget) alCompletar(card.id, !card.is_completed);
      }}
    >
      {etiqueta && (
        <span
          className="wg-planificador__etiqueta"
          style={{ background: etiqueta.color_hex }}
          aria-hidden="true"
        />
      )}
      <label className="wg-fila wg-planificador__casilla">
        {/* HE-12-HU02-ET01; ET10: la casilla conserva como nombre accesible el título de la tarjeta. */}
        <input
          type="checkbox"
          className="wg-casilla wg-planificador__marca"
          checked={card.is_completed}
          aria-label={card.title}
          onChange={(e) => alCompletar(card.id, e.target.checked)}
        />
        <span className="wg-planificador__texto">
          <span className="wg-tarjeta__titulo">{card.title}</span>
          <span className="wg-planificador__datos">
            <span className="wg-planificador__hora">{hour !== null ? horaVisible(hour) : 'Sin hora'}</span>
            <DetalleDeLaFila texto={detalleDeLaFila(item, etiquetas)} />
          </span>
        </span>
        <span className="wg-planificador__prioridad">
          {card.priority ? NOMBRE_DE_PRIORIDAD[card.priority] : ''}
        </span>
      </label>
      <button
        type="button"
        className="wg-boton wg-boton-informacion"
        aria-label={`Ver detalle de ${card.title}`}
        onPointerDown={(e) => e.stopPropagation()}
        onClick={() => alAbrir(card.id)}
      >
        i
      </button>
    </li>
  );
}

/**
 * HE-12-HU03: «Completadas: <c> de <t>», «Te quedan <n>» (no con 0, ET07; D-169) y «<p> %» (ET01 a ET03). Con
 * todas completadas agrega «¡Completaste todas tus tarjetas de hoy!» (ET05). docs/rediseno.md RD-38 (Figma 81:25 a
 * 81:27): se ven «Completadas» y una barra; «Te quedan» y el porcentaje quedan para los lectores de pantalla.
 */
function Resumen({ summary, esHoy }: { summary: PlannerSummary; esHoy: boolean }) {
  const { total, completed, remaining, percent } = summary;
  return (
    <section
      aria-label="Resumen de avance"
      className="wg-planificador__resumen"
      data-testid="planificador-resumen"
    >
      <span className="wg-planificador__completadas">{`Completadas: ${completed} de ${total}`}</span>
      {remaining > 0 && <span className="wg-oculto">{`Te quedan ${remaining}`}</span>}
      <div
        className="wg-planificador__barra"
        data-testid="planificador-barra"
        role="progressbar"
        aria-label="Avance del día"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={percent}
        aria-valuetext={`${percent} %`}
      >
        <div className="wg-planificador__avance" style={{ width: `${percent}%` }} />
      </div>
      {/* DUDA: HE-12-HU03 es de tipo resultado, pero CA04 pide verlo al consultar: va en el resumen. */}
      {remaining === 0 && esHoy && (
        <span className="wg-planificador__logro">¡Completaste todas tus tarjetas de hoy!</span>
      )}
    </section>
  );
}

export function PlannerDaily() {
  const { invocar, escuchar } = useNucleo();
  const densidad = useDensidad(invocar, escuchar);
  const mostrarResultado = useMensajeDeResultado();
  const mostrarError = useMostrarError();
  const [dia, setDia] = useState<PlannerToday | null>(null);
  // RD-39 y PL-01: las etiquetas, para el detalle y la barra de color de cada fila.
  const [etiquetas, setEtiquetas] = useState<ReadonlyMap<string, Label>>(new Map());
  // §3.1: el valor elegido de cada casilla mientras espera su envío, y sus temporizadores.
  const [elegidas, setElegidas] = useState<ReadonlyMap<string, boolean>>(new Map());
  const temporizadores = useRef(new Map<string, ReturnType<typeof setTimeout>>());
  const diaActual = useRef<PlannerToday | null>(null);
  diaActual.current = dia;

  // PL-01b (S11): el día elegido en el mini calendario; `null` es hoy.
  const elegido = useRef<string | null>(null);
  // Solo cuenta la lectura más reciente.
  const turno = useRef(0);
  // El día cuya lectura falló, para reintentarlo; `undefined` si ninguna falló.
  const [fallo, setFallo] = useState<string | null | undefined>(undefined);

  const leerDia = useCallback(
    async (fecha: string | null) => {
      const propio = ++turno.current;
      const [r, e] = await Promise.all([
        invocar('planner_get_today', fecha ? { date: fecha } : {}),
        invocar('label_list', {}),
      ]);
      if (propio !== turno.current) return;
      if (e.ok) setEtiquetas(new Map(e.value.map((l: Label) => [l.id, l])));
      // Si falla, se queda el día que se veía (parte 8).
      if (r.ok) {
        elegido.current = fecha;
        setDia(r.value);
        setFallo(undefined);
      } else setFallo(fecha);
    },
    [invocar],
  );
  const leer = useCallback(() => leerDia(elegido.current), [leerDia]);

  useEffect(() => {
    void leer();
    // §3.1: con una casilla esperando su envío no se vuelve a leer por el evento: la lectura llega tras enviarla.
    const dejarTarjetas = escuchar('cards_changed', () => {
      if (temporizadores.current.size === 0) void leer();
    });
    const dejarEtiquetas = escuchar('labels_changed', () => void leer());
    return () => {
      dejarTarjetas();
      dejarEtiquetas();
    };
  }, [escuchar, leer]);

  const tarjetas = useVentanasDeTarjeta(useCallback(() => void leer(), [leer]));
  // HE-06-HU08-CA01: desde el widget Tareas del día, el Detalle de tarjeta de la tarjeta seleccionada.
  const { abrirDetalle } = tarjetas;
  useParametrosDeNavegacion(
    'planner_daily',
    useCallback(
      ({ card_id }: ScreenParams) => {
        if (card_id) abrirDetalle(card_id);
      },
      [abrirDetalle],
    ),
  );

  // HE-12-HU02: marcar mueve a Hecho y muestra «¡Bien hecho! Tarjeta completada.» (ET07); desmarcar la
  // devuelve a su columna anterior o a Por hacer (IPC-CARD-07). El resumen se actualiza al volver a leer
  // (HE-12-HU03-ET04).
  const enviar = useCallback(
    async (id: string, completada: boolean) => {
      temporizadores.current.delete(id);
      const actual = diaActual.current?.items.find((i) => i.card.id === id)?.card.is_completed;
      // §3.1: si volvió al valor que ya tenía (A → B → A), no hay nada que enviar.
      if (actual !== completada) {
        const r = await invocar('card_set_completed', { card_id: id, completed: completada });
        if (r.ok && r.result_message) mostrarResultado(r.result_message.message);
        if (!r.ok) mostrarError(r.error);
      }
      await leer();
      if (!temporizadores.current.has(id))
        setElegidas((antes) => {
          const nuevas = new Map(antes);
          nuevas.delete(id);
          return nuevas;
        });
    },
    [invocar, leer, mostrarError, mostrarResultado],
  );
  const completar = useCallback(
    (id: string, completada: boolean) => {
      setElegidas((antes) => new Map(antes).set(id, completada));
      clearTimeout(temporizadores.current.get(id));
      temporizadores.current.set(
        id,
        setTimeout(() => void enviar(id, completada), ESPERA_DE_CASILLAS_MS),
      );
    },
    [enviar],
  );
  useEffect(() => {
    const pendientes = temporizadores.current;
    return () => pendientes.forEach((t) => clearTimeout(t));
  }, []);

  // PL-01a (S6): arrastrar empieza al desplazar el puntero unos píxeles, así un clic sigue marcando la tarjeta.
  const arrastre = useArrastreDeLaLista(dia, leer);
  const sensores = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 6 } }));

  // A-32 (PL-01): el esqueleto sale si la carga pasa de 200 ms y, visible, dura al menos 300.
  const cargando = dia === null && fallo === undefined;
  const esqueleto = useEsqueleto(cargando);
  const hoyIso = fechaIso(hoy());
  const esHoy = dia?.date === hoyIso;
  // IPC-CARD-14: no se crean tarjetas en un día pasado.
  const pasado = !!dia && dia.date < hoyIso;

  return (
    <main
      aria-label="Planificador diario"
      aria-busy={cargando}
      className="wg-planificador-diario"
      data-testid="planificador"
      data-densidad={densidad}
    >
      {esqueleto && (
        <div className="wg-planificador__esqueleto" data-testid="planificador-esqueleto">
          <Esqueleto />
        </div>
      )}
      {!esqueleto && fallo !== undefined && (
        <div className="wg-fila wg-planificador__fallo">
          <p role="alert">{textos.PLANIFICADOR_NO_CARGA}</p>
          <Boton onClick={() => void leerDia(fallo)}>Reintentar</Boton>
        </div>
      )}
      {!esqueleto && dia && (
        <div className="wg-planificador__columnas">
          <div className="wg-planificador__principal">
            {/* ET01: la fecha de hoy y la lista de tarjetas. RD-40: la fecha larga, bajo el saludo (PL-01, MB-08).
              ET11, ET12 (D-214): «Nueva tarjeta» abre el Formulario de tarjeta con la fecha límite de hoy, que el
              usuario puede cambiar; se crea con las reglas de HE-07-HU01 y muestra «Tarjeta creada.». También
              acompaña al estado vacío (ET06; HE-12-HU03-ET06). */}
            <div className="wg-fila wg-planificador__cabecera">
              <Saludo fecha={fechaLarga(dia.date)} />
              {/* RD-197 (204:622): «Nueva tarjeta» es el «+» de la línea del título. */}
              <Boton
                variante="icono"
                className="wg-planificador__nueva"
                aria-label="Nueva tarjeta"
                disabled={pasado}
                motivo={pasado ? textos.NO_CREAR_EN_DIAS_PASADOS : undefined}
                onClick={() => tarjetas.abrirNueva(dia.date)}
              >
                <IconoMas />
              </Boton>
            </div>
            {dia.items.length === 0 ? (
              // ET06
              <EstadoVacio
                texto={esHoy ? 'No tienes tarjetas para hoy.' : 'No tienes tarjetas para este día.'}
              />
            ) : (
              <>
                {/* HE-12-HU03-ET06: sin tarjetas no hay resumen. */}
                <Resumen summary={dia.summary} esHoy={esHoy} />
                {/* ET02, ET03: por hora y después las sin hora, como las ordena el Núcleo. */}
                <DndContext
                  sensors={sensores}
                  accessibility={ACCESIBILIDAD_DEL_ARRASTRE}
                  {...arrastre.manejadores}
                >
                  <ul
                    ref={arrastre.lista}
                    className="wg-columna__tarjetas wg-planificador"
                    aria-label={esHoy ? 'Tarjetas de hoy' : 'Tarjetas del día'}
                    data-testid="planificador-lista"
                  >
                    {dia.items.map((item) => (
                      <Elemento
                        key={item.card.id}
                        item={
                          elegidas.has(item.card.id)
                            ? {
                                ...item,
                                card: { ...item.card, is_completed: elegidas.get(item.card.id) === true },
                              }
                            : item
                        }
                        etiquetas={etiquetas}
                        alAbrir={tarjetas.abrirDetalle}
                        alCompletar={completar}
                        retenida={
                          arrastre.retenida?.id === item.card.id ? arrastre.retenida.transform : undefined
                        }
                      />
                    ))}
                    {/* A-19: dónde caería la fila que se arrastra. */}
                    {arrastre.linea !== null && (
                      <li
                        className="wg-planificador__insercion"
                        data-testid="planificador-linea-insercion"
                        aria-hidden="true"
                        style={{ transform: `translateY(${arrastre.linea}px)` }}
                      />
                    )}
                  </ul>
                </DndContext>
              </>
            )}
          </div>
          {/* PL-01c (S12) y PL-01b (S11): la columna derecha. */}
          <div className="wg-planificador__derecha">
            <ProximasAVencer dia={dia} alAbrir={tarjetas.abrirDetalle} />
            <MiniCalendario
              elegido={dia.date}
              alElegir={(fecha) => void leerDia(fecha === hoyIso ? null : fecha)}
            />
          </div>
        </div>
      )}
      {tarjetas.ventanas}
    </main>
  );
}
