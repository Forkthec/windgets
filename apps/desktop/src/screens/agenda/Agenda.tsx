import {
  DndContext,
  MeasuringStrategy,
  pointerWithin,
  PointerSensor,
  useDraggable,
  useDroppable,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core';
import { useCallback, useEffect, useRef, useState } from 'react';
import textos from '@/types/messages.es.json';
import { Programar } from './Programar';
import type { AgendaBlock, AgendaDay, Card, CardAssignTimeBlockParams } from '@/types';
import { EstadoVacio } from '@/ui/EstadoVacio/EstadoVacio';
import { Esqueleto, useEsqueleto } from '@/ui/Esqueleto/Esqueleto';
import { useMensajeDeResultado, useMostrarError } from '@/ui/MensajeResultado/MensajeResultado';
import { useNucleo } from '@/ventana_principal/VentanaPrincipal';
import { IndicadorDeEstado } from '../tarjeta/EstadoDeTarjeta';
import { fechaIso, hoy } from '../tarjeta/fechas';
import { NavegacionDeLaAgenda } from './NavegacionDeLaAgenda';
import './agenda.css';
import { useVentanasDeTarjeta } from '../tarjeta/useVentanasDeTarjeta';
import { asignacionDelArrastre, type BloqueDeSoltar } from './arrastre';
import { avisoDelArrastre } from '../planner_daily/arrastre';

// P-AGE-01 Agenda diaria (Menú principal > Planificador > Agenda diaria; HE-11-HU01). Los bloques y las tarjetas
// vienen del Núcleo (IPC-CARD-09), que lee solo la base local: sin conexión muestra lo guardado (ET08). El
// indicador «Sin conexión» de CA06 es de HE-15-HU02. Las tarjetas se asignan a un bloque con drag-and-drop
// (HE-11-HU02) o, con el teclado, desde «Programar» (PL-06t).

/** «10:00 – 11:00» (contratos.md, `CardDetail.time_block.label`). */
export function textoDelBloque(hora: number): string {
  const dos = (n: number) => String(n).padStart(2, '0');
  return `${dos(hora)}:00 – ${dos((hora + 1) % 24)}:00`;
}

/**
 * Una tarjeta de la agenda: su título abre el Detalle de tarjeta (HE-07-HU03, T-090) y se arrastra a un bloque
 * horario (HE-11-HU02-ET01).
 */
function TarjetaDeLaAgenda({
  tarjeta,
  alAbrir,
  alQuitar,
  alProgramar,
}: {
  tarjeta: Card;
  alAbrir: (id: string) => void;
  /** Enter sobre la tarjeta (PL-06t). */
  alProgramar: (tarjeta: Card) => void;
  /** Solo en un bloque horario: «Quitar del horario» (HE-11-HU03-ET01). */
  alQuitar?: (id: string) => void;
}) {
  const arrastre = useDraggable({ id: tarjeta.id, data: { hora: tarjeta.scheduled_hour } });
  const { transform } = arrastre;
  return (
    <li
      ref={arrastre.setNodeRef}
      data-testid={`agenda-tarjeta-${tarjeta.id}`}
      className={`wg-tarjeta${arrastre.isDragging ? ' wg-tarjeta--arrastrada' : ''}`}
      style={transform ? { transform: `translate(${transform.x}px, ${transform.y}px)` } : undefined}
      {...arrastre.listeners}
      tabIndex={0}
      onKeyDown={(e) => {
        // El Enter de sus botones sigue siendo de ellos (el título abre el Detalle).
        if (e.key !== 'Enter' || e.target !== e.currentTarget) return;
        e.preventDefault();
        alProgramar(tarjeta);
      }}
    >
      <button type="button" className="wg-tarjeta__titulo" onClick={() => alAbrir(tarjeta.id)}>
        {tarjeta.title}
      </button>
      {/* RD-79 (§6.4, D-03): vencida en rojo y próxima a vencer en amarillo. */}
      <IndicadorDeEstado tarjeta={tarjeta} />
      {alQuitar && (
        <button type="button" className="wg-boton" onClick={() => alQuitar(tarjeta.id)}>
          Quitar del horario
        </button>
      )}
    </li>
  );
}

/** Un bloque horario con sus tarjetas, una debajo de otra (HE-11-HU02-ET05). */
function Bloque({
  bloque,
  actual,
  arrastrando,
  alAbrir,
  alQuitar,
  alProgramar,
  alUbicar,
}: {
  bloque: AgendaBlock;
  actual: boolean;
  arrastrando: boolean;
  alAbrir: (id: string) => void;
  alQuitar: (id: string) => void;
  alProgramar: (tarjeta: Card) => void;
  alUbicar: (nodo: HTMLElement | null) => void;
}) {
  const lugar: BloqueDeSoltar = { hora: bloque.hour };
  const soltar = useDroppable({ id: `bloque:${bloque.hour}`, data: lugar });
  // HE-11-HU02-ET07: durante el arrastre, un bloque que ya terminó se ve deshabilitado.
  const deshabilitado = arrastrando && bloque.is_past;
  const clases = [
    'wg-agenda__bloque',
    actual ? 'wg-agenda__bloque--actual' : '',
    bloque.is_past ? 'wg-agenda__bloque--pasado' : '',
    deshabilitado ? 'wg-deshabilitado' : '',
    soltar.isOver && !deshabilitado ? 'wg-columna--destino' : '',
  ]
    .filter(Boolean)
    .join(' ');
  return (
    <li
      ref={(nodo) => {
        soltar.setNodeRef(nodo);
        alUbicar(nodo);
      }}
      className={clases}
      data-testid={`agenda-bloque-${bloque.hour}`}
    >
      <section aria-label={textoDelBloque(bloque.hour)} aria-disabled={deshabilitado || undefined}>
        {/* RD-52 (93:45): se ve la hora de inicio; el bloque conserva «HH:00 – HH:00» como nombre accesible. */}
        <h3 className="wg-agenda__hora" aria-label={textoDelBloque(bloque.hour)}>
          {textoDelBloque(bloque.hour).slice(0, 5)}
        </h3>
        {bloque.cards.length > 0 && (
          <ul className="wg-columna__tarjetas">
            {bloque.cards.map((t) => (
              <TarjetaDeLaAgenda
                key={t.id}
                tarjeta={t}
                alAbrir={alAbrir}
                alQuitar={alQuitar}
                alProgramar={alProgramar}
              />
            ))}
          </ul>
        )}
        {/* PL-06 (huella 217-15662): un bloque que ya terminó lo dice; no recibe tarjetas. */}
        {bloque.is_past && <span className="wg-agenda__pasado">Bloque pasado</span>}
      </section>
    </li>
  );
}

export function Agenda() {
  const { invocar, escuchar } = useNucleo();
  const mostrarResultado = useMensajeDeResultado();
  const mostrarError = useMostrarError();
  const [dia, setDia] = useState(() => fechaIso(hoy()));
  const [agenda, setAgenda] = useState<AgendaDay | null>(null);
  const [arrastrando, setArrastrando] = useState(false);
  // ET01, ET07: al abrir y con «Hoy», la vista se ubica en el bloque de la hora actual.
  const [ubicar, setUbicar] = useState(true);
  const bloques = useRef<Array<HTMLElement | null>>([]);

  // DUDA: PL-06 no define el fallo de lectura. Valor usado: sin aviso, como hasta ahora (docs/DUDAS.md).
  const [fallo, setFallo] = useState(false);
  const leer = useCallback(async () => {
    const r = await invocar('agenda_get_day', { date: dia });
    if (r.ok) setAgenda(r.value);
    setFallo(!r.ok);
  }, [dia, invocar]);
  // A-32: el esqueleto sale si la primera carga pasa de 200 ms.
  const cargando = agenda === null && !fallo;
  const esqueleto = useEsqueleto(cargando);

  useEffect(() => {
    void leer();
    return escuchar('cards_changed', () => void leer());
  }, [escuchar, leer]);

  useEffect(() => {
    if (!ubicar || !agenda || agenda.date !== dia) return;
    if (agenda.current_hour !== null && agenda.current_hour >= 7) {
      // RD-79: solo se desplaza la cuadrícula de horas; la cabecera queda a la vista.
      bloques.current[agenda.current_hour]?.scrollIntoView?.({ block: 'nearest' });
    } else {
      // RD-243: de madrugada o en otro día, la cuadrícula abre una hora antes de la primera tarjeta del día o, si no
      // hay, a las 7:00 (la jornada), y no en las 00:00.
      const primera = agenda.blocks.find((b) => b.cards.length > 0)?.hour;
      const nodo = bloques.current[Math.max((primera ?? 8) - 1, 0)];
      if (nodo?.parentElement) nodo.parentElement.scrollTop = nodo.offsetTop - nodo.parentElement.offsetTop;
    }
    setUbicar(false);
  }, [agenda, dia, ubicar]);

  const tarjetas = useVentanasDeTarjeta(useCallback(() => void leer(), [leer]));

  // HE-11-HU02: al soltar sobre un bloque, el Núcleo asigna la tarjeta (ET09) o explica por qué no (ET10, ET11);
  // en ese caso la tarjeta vuelve a su lugar de origen al volver a leer la agenda.
  const sensores = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 6 } }));
  const asignar = useCallback(
    async (asignacion: CardAssignTimeBlockParams) => {
      const r = await invocar('card_assign_time_block', asignacion);
      if (r.ok) mostrarResultado(r.result_message?.message ?? '');
      else {
        // PL-06, parte 8: las reglas del bloque salen como Advertencia.
        const aviso = avisoDelArrastre(r.error);
        if (aviso?.tipo === 'advertencia') mostrarResultado(aviso.texto, aviso.tipo);
        else mostrarError(r.error);
      }
      await leer();
    },
    [invocar, leer, mostrarError, mostrarResultado],
  );
  const soltada = useCallback(
    async ({ active, over }: DragEndEvent) => {
      setArrastrando(false);
      const desde = (active.data.current as { hora: number | null } | undefined)?.hora ?? null;
      const asignacion = asignacionDelArrastre(
        String(active.id),
        desde,
        over?.data.current as BloqueDeSoltar | undefined,
        dia,
      );
      if (asignacion) await asignar(asignacion);
    },
    [asignar, dia],
  );

  // HE-11-HU03: quitar la tarjeta del bloque la devuelve a Tarjetas sin horario con «Tarjeta quitada del
  // horario.» (ET02, ET03); DP-04 si ya no existe.
  const quitar = useCallback(
    async (id: string) => {
      const r = await invocar('card_unassign_time_block', { card_id: id });
      if (r.ok) mostrarResultado(r.result_message?.message ?? '');
      else mostrarError(r.error);
      await leer();
    },
    [invocar, leer, mostrarError, mostrarResultado],
  );

  // PL-06t: la tarjeta que se está programando y, al terminar, la que recupera el foco en su lugar nuevo.
  const [programando, setProgramando] = useState<Card | null>(null);
  const porEnfocar = useRef<string | null>(null);
  useEffect(() => {
    if (!porEnfocar.current) return;
    const nodo = document.querySelector<HTMLElement>(`[data-testid="agenda-tarjeta-${porEnfocar.current}"]`);
    porEnfocar.current = null;
    nodo?.focus();
  }, [agenda]);
  const libres = (agenda?.blocks ?? [])
    .filter((b) => !b.is_past && b.cards.length === 0)
    .map((b) => ({ hora: b.hour, texto: textoDelBloque(b.hour) }));
  const programar = (tarjeta: Card) => {
    // DUDA: PL-06t no define qué pasa sin bloques que ofrecer (un día pasado). Valor usado: el aviso de bloque pasado.
    if (libres.length === 0 && tarjeta.scheduled_hour === null)
      mostrarResultado(textos.BLOQUE_YA_PASO, 'advertencia');
    else setProgramando(tarjeta);
  };

  return (
    <main className="wg-agenda-diaria" data-testid="agenda" aria-label="Agenda diaria" aria-busy={cargando}>
      {/* ET02: la fecha del día consultado y la navegación entre días (ET06, ET07). RD-79 (D-26): fija arriba, con el
          mini calendario, las flechas, «Ir a hoy» y la tira semanal. */}
      <NavegacionDeLaAgenda
        dia={dia}
        alCambiar={setDia}
        alIrAHoy={() => {
          setDia(fechaIso(hoy()));
          setUbicar(true);
        }}
      />
      {esqueleto && (
        <div data-testid="agenda-esqueleto">
          <Esqueleto />
        </div>
      )}
      {!esqueleto && agenda && (
        <DndContext
          sensors={sensores}
          collisionDetection={pointerWithin}
          onDragStart={() => setArrastrando(true)}
          onDragCancel={() => setArrastrando(false)}
          onDragEnd={(e) => void soltada(e)}
          // RD-79: la cuadrícula de horas tiene su propio desplazamiento: los bloques se vuelven a medir durante el
          // arrastre para que soltar caiga en el bloque que está bajo el puntero.
          measuring={{ droppable: { strategy: MeasuringStrategy.Always } }}
          // Sin compensar el desplazamiento del diseño al empezar a arrastrar: movía la cuadrícula bajo el puntero.
          autoScroll={{ layoutShiftCompensation: false, threshold: { x: 0, y: 0.05 } }}
        >
          <div className="wg-agenda">
            {/* ET01, ET03: 24 bloques de una hora con sus tarjetas. */}
            <ol className="wg-agenda__bloques" data-testid="agenda-bloques" aria-label="Bloques horarios">
              {agenda.blocks.map((bloque) => (
                <Bloque
                  key={bloque.hour}
                  bloque={bloque}
                  actual={bloque.hour === agenda.current_hour}
                  arrastrando={arrastrando}
                  alAbrir={tarjetas.abrirDetalle}
                  alQuitar={(id) => void quitar(id)}
                  alProgramar={programar}
                  alUbicar={(nodo) => {
                    bloques.current[bloque.hour] = nodo;
                  }}
                />
              ))}
            </ol>
            {/* ET04, ET05: las tarjetas que no están en Hecho ni tienen bloque horario. */}
            <section
              className="wg-agenda__sin-horario"
              data-testid="agenda-sin-horario"
              aria-label="Tarjetas sin horario"
            >
              <h3>Tarjetas sin horario</h3>
              {agenda.unscheduled.length === 0 ? (
                <EstadoVacio texto="No tienes tarjetas pendientes por programar." />
              ) : (
                <ul className="wg-columna__tarjetas">
                  {agenda.unscheduled.map((t) => (
                    <TarjetaDeLaAgenda
                      key={t.id}
                      tarjeta={t}
                      alAbrir={tarjetas.abrirDetalle}
                      alProgramar={programar}
                    />
                  ))}
                </ul>
              )}
            </section>
          </div>
        </DndContext>
      )}
      {programando && (
        <Programar
          bloques={libres}
          conBloque={programando.scheduled_hour !== null}
          alAsignar={(hora) => {
            porEnfocar.current = programando.id;
            setProgramando(null);
            void asignar({ card_id: programando.id, date: dia, hour: hora });
          }}
          alQuitar={() => {
            porEnfocar.current = programando.id;
            setProgramando(null);
            void quitar(programando.id);
          }}
          alCerrar={() => setProgramando(null)}
        />
      )}
      {tarjetas.ventanas}
    </main>
  );
}
