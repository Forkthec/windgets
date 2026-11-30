import { IconoListo } from '@/ui/Iconos/Iconos';
import {
  DndContext,
  DragOverlay,
  useDraggable,
  useDroppable,
  type DragEndEvent,
  type DragMoveEvent,
  type DragOverEvent,
} from '@dnd-kit/core';
import {
  type CSSProperties,
  type RefObject,
  createContext,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import type {
  BoardColumn,
  Card,
  CardMoveParams,
  Column,
  Label,
  PreferenceBoardCardView,
  ScreenParams,
} from '@/types';
import { Confirmacion } from '@/ui/Confirmacion/Confirmacion';
import { EstadoVacio } from '@/ui/EstadoVacio/EstadoVacio';
import { MenuDeAcciones } from '@/ui/MenuDeAcciones/MenuDeAcciones';
import { useMensajeDeResultado, useMostrarError } from '@/ui/MensajeResultado/MensajeResultado';
import textos from '@/types/messages.es.json';
import { FormularioColumna } from './FormularioColumna';
import { useNucleo, useParametrosDeNavegacion } from '@/ventana_principal/VentanaPrincipal';
import { IndicadorDeEstado, estadoDeTarjeta } from '../tarjeta/EstadoDeTarjeta';
import { fechaCorta, fechaIso, hoy } from '../tarjeta/fechas';
import { VentanaMoverA } from '../tarjeta/VentanaMoverA';
import { NOMBRE_DE_PRIORIDAD, NOMBRE_DE_TIPO } from '../tarjeta/nombres';
import './kanban.css';
import { Boton } from '@/ui/Boton/Boton';
import { Esqueleto, useEsqueleto } from '@/ui/Esqueleto/Esqueleto';
import { useArrastreDelTablero } from './useArrastreConTeclado';
import { useVentanasDeTarjeta } from '../tarjeta/useVentanasDeTarjeta';
import { ENCABEZADO, type LugarDeSoltar, movimientoDelArrastre, ordenDelArrastre } from './arrastre';
import { type Linea, lineaDeInsercion } from './insercion';
import { asentar, type Caja } from '@/ui/movimiento/asentar';
import { NombreEmergente } from '@/ui/NombreEmergente/NombreEmergente';
import { useDensidad } from '../useDensidad';

// P-KAN-01 Tablero Kanban (Menú principal > Planificador > Tablero Kanban; HE-09-HU01). Las columnas y las
// tarjetas vienen del Núcleo (IPC-CARD-05); la pantalla se vuelve a leer con cards_changed y columns_changed.

/** Acciones del tablero que usan las tarjetas y las columnas. */
interface AccionesDelTablero {
  alAbrir: (id: string) => void;
  /** «Editar» y «Eliminar» del botón de acciones «⋮» de una tarjeta (HE-07-HU04-ET22). */
  alEditarTarjeta: (id: string) => void;
  alEliminarTarjeta: (id: string) => void;
  /** «Mover a» del «⋮» de una tarjeta (PL-13). */
  alMoverA: (tarjeta: Card) => void;
  /** HE-09-HU07: la vista de las tarjetas y las etiquetas para mostrar sus nombres en la vista expandida. */
  vista: PreferenceBoardCardView;
  etiquetas: readonly Label[];
  /** ¿Acaba de terminar un arrastre? Soltar una tarjeta no abre su detalle. */
  recienArrastrada: () => boolean;
  /** D-08: «+» del encabezado de Por hacer. */
  alNuevaTarjeta: () => void;
  /** A-18: lo recién soltado, que sigue pintado donde se soltó hasta que el Núcleo responde. */
  retenida: Retenida | null;
  /** RD-135: la tarjeta soltada que todavía se pinta con su copia, fuera de las listas. */
  enElAire: string | null;
}

/**
 * A-18 (AN-05): la tarjeta o columna soltada (su `data-asentar`) y el `transform` con el que se soltó, que solo pinta
 * la columna: la tarjeta se queda donde se soltó con su copia (RD-135).
 */
interface Retenida {
  clave: string;
  transform: string;
}

/** RD-135: una tarjeta soltada y la caja donde estaba pintada al soltarla. */
interface EnElAire {
  id: string;
  caja: DOMRect;
}

/** El último soltado: el tablero que había entonces y lo que se retiene mientras no cambie. */
interface Soltado {
  vez: number;
  tablero: BoardColumn[] | null;
  retenida: Retenida | null;
}

const asentables = (tablero: HTMLElement | null) =>
  Array.from(tablero?.querySelectorAll<HTMLElement>('[data-asentar]') ?? []);

/** ¿La tarjeta cabe entera en lo que su lista deja ver? */
function aLaVistaEnSuLista(tarjeta: HTMLElement) {
  const lista = tarjeta.parentElement?.getBoundingClientRect();
  const caja = tarjeta.getBoundingClientRect();
  return !!lista && caja.top >= lista.top - 0.5 && caja.bottom <= lista.bottom + 0.5;
}

/** HE-09-HU07-ET04: los primeros 200 caracteres de la descripción. */
const DESCRIPCION_VISIBLE = 200;

/** Filas cortas o filas largas: el ícono de cada vista. */
function IconoDeVista({ expandida }: { expandida: boolean }) {
  return (
    <svg width="18" height="18" viewBox="0 0 18 18" fill="none" aria-hidden="true">
      {expandida ? (
        <path
          d="M2.7 2.7H15.3V7.2H2.7V2.7ZM2.7 10.8H15.3V15.3H2.7V10.8Z"
          stroke="currentColor"
          strokeWidth="1.44"
        />
      ) : (
        <path
          d="M2.7 3.6H15.3M2.7 7.2H15.3M2.7 10.8H15.3M2.7 14.4H15.3"
          stroke="currentColor"
          strokeWidth="1.44"
          strokeLinecap="round"
        />
      )}
    </svg>
  );
}

const ContextoDelTablero = createContext<AccionesDelTablero | null>(null);

function useTablero(): AccionesDelTablero {
  const tablero = useContext(ContextoDelTablero);
  if (!tablero) throw new Error('useTablero necesita el Tablero Kanban');
  return tablero;
}

/** D-11: hasta 3 barras de color, una por etiqueta. */
const BARRAS_MAX = 3;

/** «Hoy · 09:00», «Mañana · 09:00» o «27 nov · 09:00»: el bloque horario en la vista expandida (§6.2). */
function bloqueHorario(tarjeta: Card): string | null {
  if (!tarjeta.scheduled_date || tarjeta.scheduled_hour === null) return null;
  const hora = `${String(tarjeta.scheduled_hour).padStart(2, '0')}:00`;
  const dia = hoy();
  const manana = new Date(dia.getFullYear(), dia.getMonth(), dia.getDate() + 1);
  const fecha =
    tarjeta.scheduled_date === fechaIso(dia)
      ? 'Hoy'
      : tarjeta.scheduled_date === fechaIso(manana)
        ? 'Mañana'
        : fechaCorta(tarjeta.scheduled_date);
  return `${fecha} · ${hora}`;
}

/** Las clases de una tarjeta, con la de su estado (RD-74). */
function claseDeTarjeta(tarjeta: Card) {
  const estado = estadoDeTarjeta(tarjeta);
  return `wg-tarjeta wg-kanban__tarjeta${estado ? ` wg-kanban__tarjeta--${estado}` : ''}`;
}

/**
 * Una tarjeta del tablero (HE-09-HU01-ET05; docs/rediseno.md RD-74, que reemplaza RD-48; rediseno_final_prototipos.md
 * §6.2). Compacta: una barra de color por etiqueta (hasta 3, D-11; sin etiquetas, sin barra), el título en dos
 * líneas, la fecha corta con su estado (D-03) y la prioridad. Expandida (HE-09-HU07): además el tipo, las etiquetas
 * como chips de su color, la descripción en 3 líneas, el bloque horario y la marca de completada. Toda la tarjeta
 * abre el Detalle de tarjeta (HE-07-HU03, P37); el «⋮» y el arrastre no lo abren.
 */
function Tarjeta({ tarjeta }: { tarjeta: Card }) {
  const { alAbrir, recienArrastrada, retenida, enElAire } = useTablero();
  const arrastre = useDraggable({ id: tarjeta.id });
  const lugar: LugarDeSoltar = { columna: tarjeta.column_id, tarjeta: tarjeta.id };
  const soltar = useDroppable({ id: `tarjeta:${tarjeta.id}`, data: lugar });
  const clave = `tarjeta:${tarjeta.id}`;
  const sostenida = retenida?.clave === clave;
  // RD-135: mientras su copia está en el aire, la tarjeta de la lista guarda su sitio sin pintarse.
  const conCopia = arrastre.isDragging || enElAire === tarjeta.id;
  return (
    <li
      ref={(nodo) => {
        arrastre.setNodeRef(nodo);
        arrastre.setActivatorNodeRef(nodo);
        soltar.setNodeRef(nodo);
      }}
      // PL-02 (S7): la tarjeta recibe el foco; Espacio la levanta y Enter abre su detalle.
      tabIndex={0}
      data-asentar={clave}
      className={`${claseDeTarjeta(tarjeta)}${arrastre.isDragging || sostenida ? ' wg-tarjeta--arrastrada' : ''}${
        soltar.isOver && !arrastre.isDragging ? ' wg-tarjeta--destino' : ''
      }`}
      // Con `style` y no con una clase: cambiar `className` le quitaría `wg-asentando`.
      style={conCopia ? { opacity: 0 } : undefined}
      {...arrastre.listeners}
      onKeyDown={(e) => {
        arrastre.listeners?.onKeyDown?.(e);
        if (e.key !== 'Enter' || e.target !== e.currentTarget || arrastre.isDragging) return;
        // Sin la acción propia de la tecla: pulsaría el botón que la ventana enfoca al abrirse.
        e.preventDefault();
        alAbrir(tarjeta.id);
      }}
      onClick={(e) => {
        // El «⋮», su menú y el título (que ya abre) no cuentan; un arrastre que termina tampoco.
        if ((e.target as Element).closest('.wg-menu-acciones, button') || recienArrastrada()) return;
        alAbrir(tarjeta.id);
      }}
    >
      <ContenidoDeTarjeta tarjeta={tarjeta} />
    </li>
  );
}

/**
 * RD-135: la copia de una tarjeta que se pinta fuera de las listas, para que ninguna la recorte: bajo el puntero
 * mientras se arrastra y, ya soltada, hasta que se asienta (A-18). Es solo pintura: el lector de pantalla no la lee.
 */
function CopiaDeTarjeta({
  tarjeta,
  clase,
  nodo,
  estilo,
  asentable,
}: {
  tarjeta: Card;
  clase: string;
  nodo: RefObject<HTMLDivElement>;
  estilo?: CSSProperties;
  asentable?: string;
}) {
  return (
    <div
      ref={nodo}
      className={`${claseDeTarjeta(tarjeta)} ${clase}`}
      style={estilo}
      data-asentar={asentable}
      aria-hidden="true"
    >
      <ContenidoDeTarjeta tarjeta={tarjeta} />
    </div>
  );
}

/** Lo que muestra una tarjeta, en su lista y en su copia. */
function ContenidoDeTarjeta({ tarjeta }: { tarjeta: Card }) {
  const { alAbrir, alEditarTarjeta, alEliminarTarjeta, alMoverA, vista, etiquetas } = useTablero();
  const expandida = vista === 'expanded';
  const suyas = tarjeta.label_ids.flatMap((id) => etiquetas.find((e) => e.id === id) ?? []);
  const estado = estadoDeTarjeta(tarjeta);
  const bloque = expandida ? bloqueHorario(tarjeta) : null;
  return (
    <>
      {suyas.length > 0 && (
        <span className="wg-kanban__barras" aria-hidden="true">
          {suyas.slice(0, BARRAS_MAX).map((e) => (
            <span key={e.id} className="wg-kanban__barra" style={{ background: e.color_hex }} />
          ))}
        </span>
      )}
      {/* HE-07-HU03-ET02: el título es el nombre accesible del botón que abre el Detalle de tarjeta. */}
      <button type="button" className="wg-tarjeta__titulo" onClick={() => alAbrir(tarjeta.id)}>
        {tarjeta.title}
      </button>
      <span className="wg-kanban__detalle">
        {/* HE-07-HU01-ET15: el nombre del tipo, también en la compacta. */}
        <span>{NOMBRE_DE_TIPO[tarjeta.type]}</span>
        {/* HE-09-HU01-ET05 y RD-49: la fecha corta («27 nov») con su estado (RD-73). */}
        <span className={estado ? `wg-kanban__fecha wg-kanban__fecha--${estado}` : 'wg-kanban__fecha'}>
          {fechaCorta(tarjeta.due_date)}
        </span>
        {tarjeta.priority && <span className="wg-chip">{NOMBRE_DE_PRIORIDAD[tarjeta.priority]}</span>}
        {tarjeta.is_completed && expandida && (
          <span className="wg-estado wg-estado--completada">
            <IconoListo />
            Completada
          </span>
        )}
        {/* HE-09-HU01-ET06, ET07 y RD-73: «Vencida» en rojo o la próxima a vencer en amarillo. */}
        <IndicadorDeEstado tarjeta={tarjeta} />
      </span>
      {expandida && suyas.length > 0 && (
        <ul className="wg-fila wg-tarjeta__etiquetas" aria-label="Etiquetas">
          {suyas.map((e) => (
            <li key={e.id} className="wg-chip wg-chip--etiqueta">
              <span className="wg-muestra-color" style={{ background: e.color_hex }} aria-hidden="true" />
              {e.name}
            </li>
          ))}
        </ul>
      )}
      {/* HE-09-HU07-ET04: en la vista expandida, la descripción (200 caracteres; en 3 líneas, §6.2). */}
      {expandida && tarjeta.description && (
        <p className="wg-tarjeta__descripcion">
          {[...tarjeta.description].slice(0, DESCRIPCION_VISIBLE).join('')}
        </p>
      )}
      {bloque && <span className="wg-kanban__bloque">{bloque}</span>}
      {/* HE-07-HU04-ET22 (RT-02-ET10): Editar, Mover a y Eliminar en el «⋮» de la tarjeta. «Mover a» es la
          alternativa sin drag-and-drop (HE-09-HU02-ET10) y abre su ventana (PL-13). */}
      <MenuDeAcciones
        nombre={tarjeta.title}
        opciones={[
          { etiqueta: 'Editar', alElegir: () => alEditarTarjeta(tarjeta.id) },
          { etiqueta: 'Mover a', alElegir: () => alMoverA(tarjeta) },
          // HE-07-HU03-CA05: el detalle también se abre desde el menú.
          { etiqueta: 'Vista detallada', alElegir: () => alAbrir(tarjeta.id) },
          { etiqueta: 'Eliminar', alElegir: () => alEliminarTarjeta(tarjeta.id) },
        ]}
      />
    </>
  );
}

/** Una columna con su nombre, su color y su cantidad de tarjetas (HE-09-HU01-ET01); se suelta al final. */
function Columna({
  columna,
  alEditar,
  alEliminar,
}: {
  columna: BoardColumn;
  alEditar: (columna: Column) => void;
  alEliminar: (columna: Column) => void;
}) {
  const { column, cards } = columna;
  const { alNuevaTarjeta, retenida } = useTablero();
  const lugar: LugarDeSoltar = { columna: column.id };
  const soltar = useDroppable({ id: `columna:${column.id}`, data: lugar });
  // HE-09-HU05-ET01: el encabezado se arrastra para cambiar el orden de las columnas.
  const arrastre = useDraggable({ id: `${ENCABEZADO}${column.id}` });
  const { transform } = arrastre;
  const clave = `columna:${column.id}`;
  const sostenida = retenida?.clave === clave ? retenida.transform : undefined;
  const desplazada = transform ? `translate(${transform.x}px, ${transform.y}px)` : sostenida;
  return (
    <section
      ref={soltar.setNodeRef}
      data-asentar={clave}
      className={`wg-columna${arrastre.isDragging || sostenida ? ' wg-columna--arrastrada' : ''}${
        soltar.isOver ? ' wg-columna--destino' : ''
      }`}
      aria-label={column.name}
      style={desplazada ? { transform: desplazada } : undefined}
    >
      <h2
        ref={(nodo) => {
          arrastre.setNodeRef(nodo);
          arrastre.setActivatorNodeRef(nodo);
        }}
        // PL-02 (S7): el encabezado recibe el foco; Espacio levanta la columna.
        tabIndex={0}
        className="wg-fila wg-columna__encabezado"
        {...arrastre.listeners}
      >
        {/* El color acompaña al nombre: el significado no depende solo del color (interfaz.md). */}
        <span className="wg-muestra-color" style={{ background: column.color_hex }} aria-hidden="true" />
        <span>{column.name}</span>
        <span className="wg-columna__cantidad">{column.card_count}</span>
        {/* D-08 (RD-74): «+» solo en el encabezado de Por hacer; la tarjeta nace allí (HE-07-HU01). */}
        {column.role === 'todo' && (
          <NombreEmergente texto="Nueva tarjeta">
            <button
              type="button"
              className="wg-icono-boton wg-columna__nueva"
              aria-label="Nueva tarjeta"
              onPointerDown={(e) => e.stopPropagation()}
              onClick={alNuevaTarjeta}
            >
              +
            </button>
          </NombreEmergente>
        )}
        {/* HE-09-HU04-ET01, HE-09-HU06-ET01 (RT-02-ET10): «Editar» y «Eliminar» en el botón de acciones «⋮» de
            cada columna. En las por defecto, «Eliminar» está deshabilitada y su motivo aparece al pasar el mouse
            (HE-09-HU06-ET02, RT-04-ET11). */}
        <MenuDeAcciones
          nombre={column.name}
          opciones={[
            { etiqueta: 'Editar', alElegir: () => alEditar(column) },
            {
              etiqueta: 'Eliminar',
              deshabilitada: column.is_default,
              motivo: textos.COLUMNA_POR_DEFECTO_NO_ELIMINABLE,
              alElegir: () => alEliminar(column),
            },
          ]}
        />
      </h2>
      {cards.length === 0 ? (
        // HE-09-HU01-ET04: estado vacío de la columna (RT-04).
        <EstadoVacio texto="No hay tarjetas en esta columna." />
      ) : (
        <ul className="wg-columna__tarjetas">
          {cards.map((t) => (
            <Tarjeta key={t.id} tarjeta={t} />
          ))}
        </ul>
      )}
    </section>
  );
}

export function Kanban() {
  const { invocar, escuchar } = useNucleo();
  const densidad = useDensidad(invocar, escuchar);
  const mostrarResultado = useMensajeDeResultado();
  const mostrarError = useMostrarError();
  const [columnas, setColumnas] = useState<BoardColumn[] | null>(null);
  // Formulario de columna abierto: `null` para crear (HE-09-HU03) o la columna que se edita (HE-09-HU04).
  const [formularioColumna, setFormularioColumna] = useState<{ columna: Column | null } | null>(null);
  // HE-09-HU06: la columna que se va a eliminar con el texto de su confirmación (M-09 o M-13).
  const [porEliminar, setPorEliminar] = useState<{ columna: Column; texto: string } | null>(null);
  // PL-13: la tarjeta que se va a mover desde «Mover a».
  const [moviendo, setMoviendo] = useState<Card | null>(null);

  // La última lectura falló (parte 8): se queda lo que se veía y se ofrece «Reintentar».
  const [fallo, setFallo] = useState(false);
  const leer = useCallback(async () => {
    const r = await invocar('card_list_board', {});
    if (r.ok) setColumnas(r.value.columns);
    setFallo(!r.ok);
  }, [invocar]);
  // A-32: el esqueleto sale si la carga pasa de 200 ms.
  const cargando = columnas === null && !fallo;
  const esqueleto = useEsqueleto(cargando);

  // HE-09-HU07: la vista guardada (compacta por defecto, ET02) y las etiquetas para la vista expandida.
  const [vista, setVista] = useState<PreferenceBoardCardView>('compact');
  const [etiquetas, setEtiquetas] = useState<Label[]>([]);
  useEffect(() => {
    let vigente = true;
    void invocar('preference_get', {}).then((r) => {
      if (vigente && r.ok) setVista(r.value.board_card_view);
    });
    const leerEtiquetas = () =>
      void invocar('label_list', {}).then((r) => {
        if (vigente && r.ok) setEtiquetas(r.value);
      });
    leerEtiquetas();
    const dejarEtiquetas = escuchar('labels_changed', leerEtiquetas);
    const dejarVista = escuchar('preference_changed', (c) => setVista(c.board_card_view));
    return () => {
      vigente = false;
      dejarEtiquetas();
      dejarVista();
    };
  }, [escuchar, invocar]);

  // HE-09-HU07-CA01 a CA03: cambia de vista y la guarda.
  const cambiarVista = async (nueva: PreferenceBoardCardView) => {
    if (nueva === vista) return;
    setVista(nueva);
    const r = await invocar('preference_set', { board_card_view: nueva });
    if (!r.ok) mostrarError(r.error);
  };

  // Un arrastre que termina dispara un clic sobre la tarjeta: durante ese instante no se abre el detalle.
  const arrastrando = useRef(false);
  const recienArrastrada = useCallback(() => arrastrando.current, []);

  // HE-09-HU06-CA01, CA03, CA07: M-09 sin tarjetas o M-13 con la cantidad y el nombre actual de Por hacer.
  const preguntarEliminar = async (columna: Column) => {
    const r = await invocar('column_get_delete_info', { id: columna.id });
    if (!r.ok) {
      mostrarError(r.error);
      void leer();
      return;
    }
    const { name, card_count, destination_name } = r.value;
    const texto =
      card_count === 0
        ? textos.CONFIRMAR_ELIMINAR_COLUMNA.replace('<nombre de la columna>', name)
        : textos.CONFIRMAR_ELIMINAR_COLUMNA_CON_TARJETAS.replace('<nombre de la columna>', name)
            .replace('<cantidad>', String(card_count))
            .replace('<nombre de la columna destino>', destination_name);
    setPorEliminar({ columna, texto });
  };

  // HE-09-HU06-CA02, CA04: las tarjetas pasan al final de Por hacer y la columna se quita.
  const eliminarColumna = async (columna: Column) => {
    setPorEliminar(null);
    const r = await invocar('column_delete', { id: columna.id });
    if (r.ok) mostrarResultado(r.result_message?.message ?? textos.COLUMNA_ELIMINADA);
    // PL-10, parte 8: la columna que ya no existe dice su texto (RD-92); otro fallo, que no se eliminó.
    else if (r.error.code === 'column.not_found') mostrarError(r.error);
    else if (r.error.code !== 'session.expired') mostrarResultado(textos.COLUMNA_NO_ELIMINADA, 'error');
    void leer();
  };

  useEffect(() => {
    void leer();
    const dejarTarjetas = escuchar('cards_changed', () => void leer());
    const dejarColumnas = escuchar('columns_changed', () => void leer());
    return () => {
      dejarTarjetas();
      dejarColumnas();
    };
  }, [escuchar, leer]);

  // Detalle, formulario y confirmación de eliminar de una tarjeta (HE-07-HU01, HU03 a HU05).
  const tarjetas = useVentanasDeTarjeta(useCallback(() => void leer(), [leer]));

  // HE-09-HU02: mover con drag-and-drop o con «Mover a». El tablero se vuelve a leer con la respuesta, que
  // trae las cantidades (ET02), la fecha de completado y el indicador «Vencida» actualizados (ET04 a ET07).
  const mover = useCallback(
    async (movimiento: CardMoveParams) => {
      const r = await invocar('card_move', movimiento);
      if (!r.ok) mostrarError(r.error);
      await leer();
    },
    [invocar, leer, mostrarError],
  );
  // PL-02 (S7): arrastre con el puntero o con el teclado.
  const { sensores, colision, accesibilidad, empezar } = useArrastreDelTablero(
    columnas?.map((c) => ({ id: c.column.id, nombre: c.column.name, tarjetas: c.cards.map((t) => t.id) })) ??
      [],
  );
  // HE-09-HU05: reordenar con el encabezado. Sin mensaje de resultado (DP-05); el tablero se vuelve a leer.
  const reordenar = useCallback(
    async (orden: string[]) => {
      const r = await invocar('column_reorder', { column_ids: orden });
      if (!r.ok) mostrarError(r.error);
      await leer();
    },
    [invocar, leer, mostrarError],
  );
  /** Lo que pide al Núcleo un arrastre soltado, o nada si no cambia el tablero. */
  const pedidoDelArrastre = useCallback(
    ({ active, over }: DragEndEvent) => {
      const id = String(active.id);
      const lugar = over?.data.current as LugarDeSoltar | undefined;
      if (id.startsWith(ENCABEZADO)) {
        const orden = ordenDelArrastre(
          columnas?.map((c) => c.column.id) ?? [],
          id.slice(ENCABEZADO.length),
          lugar,
        );
        return orden ? reordenar(orden) : null;
      }
      const movimiento = movimientoDelArrastre(id, lugar);
      return movimiento ? mover(movimiento) : null;
    },
    [columnas, mover, reordenar],
  );

  // A-18 y A-19 (AN-05): al soltar se miden las cajas pintadas; lo soltado se queda donde está mientras el Núcleo
  // responde y, con el tablero nuevo (o el de antes, si no cambió), cada caja se asienta desde donde estaba.
  const tableroRef = useRef<HTMLDivElement>(null);
  const [soltado, setSoltado] = useState<Soltado | null>(null);
  const medidas = useRef<Map<string, Caja> | null>(null);
  const vez = useRef(0);
  const retenida = soltado && soltado.tablero === columnas ? soltado.retenida : null;
  // RD-135: cada lista desplaza sus tarjetas y recorta lo que sale de ella. La tarjeta que se arrastra, y la ya
  // soltada que aún no está en su sitio, se pintan con una copia fuera de las listas.
  const [arrastrada, setArrastrada] = useState<string | null>(null);
  const [enElAire, setEnElAire] = useState<EnElAire | null>(null);
  const copiaArrastrada = useRef<HTMLDivElement>(null);
  const copiaSoltada = useRef<HTMLDivElement>(null);
  const tarjetaDelTablero = (id: string | undefined) =>
    columnas?.flatMap((c) => c.cards).find((t) => t.id === id);
  const tarjetaArrastrada = tarjetaDelTablero(arrastrada ?? undefined);
  const tarjetaEnElAire = tarjetaDelTablero(enElAire?.id);
  useLayoutEffect(() => {
    const desde = medidas.current;
    if (!desde || retenida) return;
    medidas.current = null;
    const copia = copiaSoltada.current;
    const turno = vez.current;
    let seAsientaLaCopia = false;
    for (const el of asentables(tableroRef.current)) {
      const caja = desde.get(el.dataset.asentar ?? '');
      if (!caja) continue;
      const { left, top, width, height } = el.getBoundingClientRect();
      // Si su sitio quedó fuera de lo que la lista deja ver, se asienta la tarjeta, dentro de la lista.
      if (copia && copia.dataset.asentar === el.dataset.asentar && aLaVistaEnSuLista(el)) {
        seAsientaLaCopia = true;
        Object.assign(copia.style, {
          left: `${left}px`,
          top: `${top}px`,
          width: `${width}px`,
          height: `${height}px`,
        });
        asentar(copia, caja, { left, top }, () => {
          if (vez.current === turno) setEnElAire(null);
        });
      } else asentar(el, caja, { left, top });
    }
    if (!seAsientaLaCopia) setEnElAire(null);
  }, [columnas, soltado, retenida]);

  /** Mide las tarjetas, o las columnas, antes de que dnd-kit quite el desplazamiento. */
  const medir = (id: string) => {
    // RD-135: la tarjeta que se arrastra está donde se pinta su copia.
    const copia = copiaArrastrada.current?.getBoundingClientRect();
    const tipo = id.startsWith(ENCABEZADO) ? 'columna:' : 'tarjeta:';
    medidas.current = new Map(
      asentables(tableroRef.current)
        .filter((el) => el.dataset.asentar?.startsWith(tipo))
        .map((el) => {
          const { left, top } = el.getBoundingClientRect();
          return [el.dataset.asentar ?? '', { left, top }];
        }),
    );
    if (copia) medidas.current.set(`tarjeta:${id}`, { left: copia.left, top: copia.top });
    setEnElAire(copia ? { id, caja: copia } : null);
  };

  const soltar = (evento: DragEndEvent) => {
    const id = String(evento.active.id);
    medir(id);
    const turno = ++vez.current;
    const pedido = pedidoDelArrastre(evento);
    const clave = id.startsWith(ENCABEZADO) ? `columna:${id.slice(ENCABEZADO.length)}` : `tarjeta:${id}`;
    const transform = `translate(${evento.delta.x}px, ${evento.delta.y}px)`;
    setSoltado({ vez: turno, tablero: columnas, retenida: pedido ? { clave, transform } : null });
    void pedido?.finally(() => setSoltado((s) => (s && s.vez === turno ? { ...s, retenida: null } : s)));
  };

  const [insercion, setInsercion] = useState<Linea | null>(null);
  const marcarInsercion = ({ active, over }: DragMoveEvent | DragOverEvent) => {
    const nueva = lineaDeInsercion(
      tableroRef.current,
      String(active.id),
      over?.data.current as LugarDeSoltar | undefined,
    );
    setInsercion((antes) =>
      antes?.x === nueva?.x && antes?.y === nueva?.y && antes?.ancho === nueva?.ancho ? antes : nueva,
    );
  };
  const { abrirDetalle, abrirEdicion, abrirEliminacion } = tarjetas;
  // HE-06-HU08-CA03: desde el widget Kanban, el Detalle de tarjeta de la tarjeta seleccionada.
  useParametrosDeNavegacion(
    'kanban',
    useCallback(
      ({ card_id }: ScreenParams) => {
        if (card_id) abrirDetalle(card_id);
      },
      [abrirDetalle],
    ),
  );
  const { abrirNueva } = tarjetas;
  const acciones = useMemo<AccionesDelTablero>(
    () => ({
      alAbrir: abrirDetalle,
      alEditarTarjeta: abrirEdicion,
      alEliminarTarjeta: abrirEliminacion,
      alMoverA: setMoviendo,
      vista,
      etiquetas,
      recienArrastrada,
      alNuevaTarjeta: () => abrirNueva(),
      retenida,
      enElAire: enElAire?.id ?? null,
    }),
    [
      abrirDetalle,
      abrirEdicion,
      abrirEliminacion,
      abrirNueva,
      enElAire,
      etiquetas,
      recienArrastrada,
      retenida,
      vista,
    ],
  );

  /** Columnas del tablero, contadas las tres por defecto (HE-09-HU03-ET07, D-167). */
  const enElMaximo = (columnas?.length ?? 0) >= 10;

  return (
    <main
      className="wg-kanban"
      aria-label="Tablero Kanban"
      aria-busy={cargando}
      data-testid="kanban"
      data-densidad={densidad}
    >
      {/* HE-09-HU07-ET01 y RD-74 (§3.6): el cambio de vista es un interruptor de dos íconos, con la vista actual
          resaltada (`aria-pressed`). «Nueva tarjeta» va en Por hacer y «Nueva columna» es la columna fantasma. */}
      <div className="wg-fila wg-kanban__barra-superior" data-testid="kanban-vista">
        <div className="wg-segmentado" role="group" aria-label="Vista de las tarjetas">
          <NombreEmergente texto="Vista compacta">
            <button
              type="button"
              className="wg-segmentado__opcion"
              aria-label="Vista compacta"
              aria-pressed={vista === 'compact'}
              onClick={() => void cambiarVista('compact')}
            >
              <IconoDeVista expandida={false} />
            </button>
          </NombreEmergente>
          <NombreEmergente texto="Vista expandida">
            <button
              type="button"
              className="wg-segmentado__opcion"
              aria-label="Vista expandida"
              aria-pressed={vista === 'expanded'}
              onClick={() => void cambiarVista('expanded')}
            >
              <IconoDeVista expandida />
            </button>
          </NombreEmergente>
        </div>
      </div>
      {esqueleto && (
        <div className="wg-kanban__esqueleto" data-testid="kanban-esqueleto">
          <Esqueleto />
        </div>
      )}
      {!esqueleto && fallo && (
        <div className="wg-fila wg-kanban__aviso">
          <p role="alert">{textos.TABLERO_NO_CARGA}</p>
          <Boton onClick={() => void leer()}>Reintentar</Boton>
        </div>
      )}
      {/* RD-84: sin el tablero descargado no hay columnas que mostrar. */}
      {!esqueleto && columnas?.length === 0 && (
        <p className="wg-kanban__aviso">{textos.TABLERO_NO_DESCARGADO}</p>
      )}
      {!esqueleto && columnas && columnas.length > 0 && (
        <ContextoDelTablero.Provider value={acciones}>
          {/* ET09: cuenta el punto donde se suelta (el puntero), no lo que tapa la tarjeta arrastrada. */}
          <DndContext
            sensors={sensores}
            collisionDetection={colision}
            accessibility={accesibilidad}
            onDragStart={({ active }) => {
              arrastrando.current = true;
              empezar();
              const id = String(active.id);
              setArrastrada(id.startsWith(ENCABEZADO) ? null : id);
            }}
            onDragMove={marcarInsercion}
            onDragOver={marcarInsercion}
            onDragEnd={(evento) => {
              setInsercion(null);
              soltar(evento);
              setArrastrada(null);
              setTimeout(() => {
                arrastrando.current = false;
              }, 0);
            }}
            onDragCancel={({ active }) => {
              arrastrando.current = false;
              setInsercion(null);
              // Cancelado con Escape: también vuelve a su sitio con el asentamiento.
              medir(String(active.id));
              setSoltado({ vez: ++vez.current, tablero: columnas, retenida: null });
              setArrastrada(null);
            }}
          >
            {/* D-10: las columnas se estrechan hasta su ancho mínimo; recién ahí el tablero hace scroll horizontal. */}
            {/* PL-02: con más de 5 columnas, cada una mide 201 (Figma 217:13190). */}
            <div
              className={columnas.length > 5 ? 'wg-tablero wg-tablero--muchas' : 'wg-tablero'}
              ref={tableroRef}
              data-testid="kanban-tablero"
            >
              {columnas.map((c) => (
                <Columna
                  key={c.column.id}
                  columna={c}
                  alEditar={(columna) => setFormularioColumna({ columna })}
                  alEliminar={(columna) => void preguntarEliminar(columna)}
                />
              ))}
              {/* D-09 (RD-74): «+» gris tras la última columna. HE-09-HU03-ET01, ET08: con 10 columnas,
                  deshabilitada con su motivo (RT-04). */}
              <NombreEmergente texto={enElMaximo ? textos.MAXIMO_DE_COLUMNAS : 'Nueva columna'}>
                <button
                  type="button"
                  className="wg-columna-fantasma"
                  aria-label="Nueva columna"
                  disabled={enElMaximo}
                  aria-describedby={enElMaximo ? 'wg-motivo-nueva-columna' : undefined}
                  onClick={() => setFormularioColumna({ columna: null })}
                >
                  +
                </button>
              </NombreEmergente>
              {enElMaximo && (
                <span id="wg-motivo-nueva-columna" className="wg-oculto">
                  {textos.MAXIMO_DE_COLUMNAS}
                </span>
              )}
              {/* A-19: dónde quedaría la tarjeta. Es un solo elemento que se mueve con `transform`. */}
              {insercion && (
                <span
                  className="wg-kanban__insercion"
                  data-testid="kanban-linea-insercion"
                  aria-hidden="true"
                  style={{
                    width: insercion.ancho,
                    transform: `translate(${insercion.x}px, ${insercion.y}px)`,
                  }}
                />
              )}
            </div>
            {/* RD-135: fuera del tablero. Sin la animación de dnd-kit al soltar: asienta `asentar` (A-18). */}
            {tarjetaArrastrada && (
              <DragOverlay className="wg-kanban__arrastre" dropAnimation={null}>
                <CopiaDeTarjeta
                  tarjeta={tarjetaArrastrada}
                  clase="wg-tarjeta--arrastrada wg-kanban__copia--arrastrada"
                  nodo={copiaArrastrada}
                />
              </DragOverlay>
            )}
            {enElAire && tarjetaEnElAire && (
              <CopiaDeTarjeta
                // Cada soltado estrena su copia: la anterior ya movió la suya por fuera de React.
                key={soltado?.vez}
                tarjeta={tarjetaEnElAire}
                clase={`wg-kanban__copia--soltada${retenida ? ' wg-tarjeta--arrastrada' : ''}`}
                nodo={copiaSoltada}
                asentable={`tarjeta:${enElAire.id}`}
                estilo={{
                  position: 'fixed',
                  left: enElAire.caja.left,
                  top: enElAire.caja.top,
                  width: enElAire.caja.width,
                  height: enElAire.caja.height,
                }}
              />
            )}
          </DndContext>
        </ContextoDelTablero.Provider>
      )}
      {moviendo && (
        <VentanaMoverA
          columnas={columnas?.map((c) => c.column) ?? []}
          actual={moviendo.column_id}
          alCancelar={() => setMoviendo(null)}
          alGuardar={(columna) => {
            setMoviendo(null);
            void mover({ card_id: moviendo.id, column_id: columna, placement: { kind: 'end' } });
          }}
        />
      )}
      {tarjetas.ventanas}
      {porEliminar && (
        // M-09 o M-13. DUDA: HE-09-HU06 las ventanas no definen título. Valor usado: «Eliminar».
        <Confirmacion
          titulo="Eliminar columna"
          destructiva
          texto={porEliminar.texto}
          opcionPrincipal="Confirmar"
          alConfirmar={() => void eliminarColumna(porEliminar.columna)}
          alCancelar={() => setPorEliminar(null)}
        />
      )}
      {formularioColumna && (
        <FormularioColumna
          columna={formularioColumna.columna ?? undefined}
          alCancelar={() => setFormularioColumna(null)}
          alDesaparecer={(error) => {
            // RD-92: cierra el formulario, dice por qué y vuelve a leer el tablero.
            setFormularioColumna(null);
            mostrarError(error);
            void leer();
          }}
          alGuardar={(_, mensaje) => {
            // HE-09-HU03-CA01, HE-09-HU04-CA01: el tablero muestra la columna nueva o editada y el mensaje.
            setFormularioColumna(null);
            mostrarResultado(mensaje);
            void leer();
          }}
        />
      )}
    </main>
  );
}
