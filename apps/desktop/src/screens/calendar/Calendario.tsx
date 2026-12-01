import { useCallback, useEffect, useRef, useState, type KeyboardEvent as EventoDeTeclado } from 'react';
import textos from '@/types/messages.es.json';
import { Boton } from '@/ui/Boton/Boton';
import { Esqueleto, useEsqueleto } from '@/ui/Esqueleto/Esqueleto';
import { diaDeLaTecla } from './teclado';
import type { CalendarMonth, CalendarMonthDay, CalendarWeek, CalendarWeekDay, ScreenParams } from '@/types';
import { NavegacionDeFecha } from '@/ui/NavegacionDeFecha/NavegacionDeFecha';
import { IconoAlerta, IconoReloj } from '@/ui/Iconos/Iconos';
import { useNucleo, useParametrosDeNavegacion } from '@/ventana_principal/VentanaPrincipal';
import { fechaIso, fechaVisible, hoy } from '../tarjeta/fechas';
import { useVentanasDeTarjeta } from '../tarjeta/useVentanasDeTarjeta';
import { DIAS, nombreDelMes, semanasDelMes } from './mes';
import { PanelDelDia } from './PanelDelDia';
import { SelectorMesAnio } from './SelectorMesAnio';
import './calendario.css';

// P-CAL-01 Calendario (Menú principal > Planificador > Calendario). Al abrir muestra la vista mensual del mes
// actual (HE-10-HU01-ET01); «Semana» cambia a la vista semanal (HE-10-HU02). Los días y sus tarjetas vienen del
// Núcleo (IPC-CARD-12 y 13); la pantalla se vuelve a leer con cards_changed y al cambiar el día.
// DUDA: HE-10-HU02 el encabezado de la vista semanal y de cada día no está definido. Valor usado: «Semana del
// <lunes> al <domingo>» y «<día> <DD/MM/AAAA>» (docs/DUDAS.md).

/** Lo que se muestra: un mes (año y mes de 0 a 11) o una semana (su lunes). */
type Vista = { tipo: 'mes'; anio: number; mes: number } | { tipo: 'semana'; lunes: Date };

function mesDe(fecha: Date): Vista {
  return { tipo: 'mes', anio: fecha.getFullYear(), mes: fecha.getMonth() };
}

/** El lunes de la semana de `fecha` (la semana va de lunes a domingo, HE-10-HU02-ET02). */
function lunesDe(fecha: Date): Date {
  return new Date(fecha.getFullYear(), fecha.getMonth(), fecha.getDate() - ((fecha.getDay() + 6) % 7));
}

function masDias(fecha: Date, dias: number): Date {
  return new Date(fecha.getFullYear(), fecha.getMonth(), fecha.getDate() + dias);
}

/** «14:00»: la hora de inicio del bloque horario (D-169). */
function horaVisible(hora: number): string {
  return `${String(hora).padStart(2, '0')}:00`;
}

/** Vencidas y pendientes de un día (HE-10-HU05): lo que comparten las vistas mensual y semanal (ET08). */
type EstadoDelDia = Pick<CalendarMonthDay, 'overdue_count' | 'has_overdue' | 'has_pending'>;

/** Las clases del día: hoy (HE-10-HU01-ET02), rojo con vencidas (ET03) y amarillo con pendientes (ET04). */
function clasesDelDia(esHoy: boolean, estado: EstadoDelDia | undefined): string {
  return [
    'wg-calendario__dia',
    esHoy && 'wg-calendario__dia--hoy',
    estado?.has_overdue && 'wg-calendario__dia--vencida',
    estado?.has_pending && 'wg-calendario__dia--pendiente',
  ]
    .filter(Boolean)
    .join(' ');
}

/**
 * El número o el nombre del día y el ícono de reloj con pendientes (ET17). El número es un botón para llegar con
 * el teclado; su selección sube a la celda, que abre el Panel del día (HE-10-HU03-ET01, ET08).
 */
function EncabezadoDelDia({
  texto,
  estado,
  fecha,
  enTab = true,
  etiqueta,
}: {
  texto: string;
  etiqueta?: string;
  estado: EstadoDelDia | undefined;
  /** En la rejilla mensual: su fecha, para llevarle el foco con las flechas. */
  fecha?: string;
  /** En la rejilla mensual solo un día está en el orden de Tab (S7). */
  enTab?: boolean;
}) {
  return (
    <span className="wg-fila wg-calendario__encabezado">
      <button
        type="button"
        className="wg-calendario__numero"
        data-fecha={fecha}
        aria-label={etiqueta}
        tabIndex={enTab ? 0 : -1}
      >
        {texto}
      </button>
      {estado?.has_pending && <IconoReloj />}
    </span>
  );
}

/** «1 vencida» o «<cantidad> vencidas» con el ícono de alerta (ET06, ET07, ET13). */
function Vencidas({ estado }: { estado: EstadoDelDia | undefined }) {
  if (!estado?.has_overdue) return null;
  const n = estado.overdue_count;
  return (
    <span className="wg-fila wg-calendario__vencidas">
      <IconoAlerta />
      {`${n} ${n === 1 ? 'vencida' : 'vencidas'}`}
    </span>
  );
}

/** Un día de la vista mensual: su número, hasta 3 títulos y «+N más» (HE-10-HU01-ET03, ET05). */
function DiaDelMes({
  numero,
  dia,
  esHoy,
  fecha,
  enTab,
  alSeleccionar,
}: {
  numero: number;
  dia: CalendarMonthDay | undefined;
  esHoy: boolean;
  fecha: string;
  enTab: boolean;
  alSeleccionar: () => void;
}) {
  return (
    // HE-10-HU03-ET01, ET08: cualquier parte de la celda, con sus títulos y «+N más», abre el Panel del día.
    <td
      role="gridcell"
      data-testid={`calendario-dia-${fecha}`}
      className={`${clasesDelDia(esHoy, dia)} wg-calendario__celda`}
      aria-current={esHoy ? 'date' : undefined}
      onClick={alSeleccionar}
    >
      <EncabezadoDelDia texto={String(numero)} estado={dia} fecha={fecha} enTab={enTab} />
      {dia && dia.preview.length > 0 && (
        <ul className="wg-calendario__tarjetas">
          {dia.preview.map((t) => (
            <li key={t.id} className="wg-calendario__tarjeta">
              {t.title}
            </li>
          ))}
        </ul>
      )}
      {dia && dia.extra_count > 0 && <span className="wg-calendario__mas">{`+${dia.extra_count} más`}</span>}
      {/* HE-10-HU05-ET15: debajo de las tarjetas y de «+N más». */}
      <Vencidas estado={dia} />
    </td>
  );
}

/** Un día de la vista semanal: todas sus tarjetas, con la hora de inicio de su bloque (HE-10-HU02-ET03, ET05). */
const MESES_CORTOS = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
/** RD-228 (204:1249): «23 – 29 nov 2026». */
function rangoCorto(lunes: Date): string {
  const fin = masDias(lunes, 6);
  const mes = (d: Date) => MESES_CORTOS[d.getMonth()];
  const ini = lunes.getMonth() === fin.getMonth() ? `${lunes.getDate()}` : `${lunes.getDate()} ${mes(lunes)}`;
  const anio = lunes.getFullYear() === fin.getFullYear() ? '' : ` ${lunes.getFullYear()}`;
  return `${ini}${anio} – ${fin.getDate()} ${mes(fin)} ${fin.getFullYear()}`;
}

/**
 * RD-258: la fila de la semana de una tarjeta: 0 = «todo el día» y de 1 a 14, de 07:00 a 20:00 (RD-222, 204:1249).
 */
function filaDeLaSemana(horaDeInicio: number | null): number {
  return horaDeInicio === null ? 0 : Math.min(14, Math.max(1, horaDeInicio - 6));
}

/**
 * RD-258: cuántas líneas necesita cada fila de la semana (la mayor cantidad de tarjetas de un día en esa hora, al menos
 * una) y la línea donde empieza. Las tarjetas de una misma hora se apilan en vez de repartirse el ancho del día, y la
 * columna de horas se estira igual para que las horas sigan alineadas con las filas.
 */
function medidasDeLaSemana(semana: CalendarWeek): { altos: number[]; inicios: number[]; total: number } {
  const altos = Array.from({ length: 15 }, () => 1);
  for (const dia of semana.days) {
    const cuenta = Array.from({ length: 15 }, () => 0);
    for (const { start_hour } of dia.cards) {
      const fila = filaDeLaSemana(start_hour);
      cuenta[fila] = (cuenta[fila] ?? 0) + 1;
      altos[fila] = Math.max(altos[fila] ?? 1, cuenta[fila] ?? 1);
    }
  }
  let total = 0;
  const inicios = altos.map((alto) => {
    const inicio = total + 1;
    total += alto;
    return inicio;
  });
  return { altos, inicios, total };
}

function DiaDeLaSemana({
  nombre,
  dia,
  esHoy,
  medidas,
  alSeleccionar,
}: {
  nombre: string;
  dia: CalendarWeekDay;
  esHoy: boolean;
  medidas: { altos: number[]; inicios: number[]; total: number };
  alSeleccionar: () => void;
}) {
  const usadas = Array.from({ length: 15 }, () => 0);
  return (
    // HE-10-HU03-ET08: también en la vista semanal, cualquier parte del día abre el Panel del día.
    <section
      className={`${clasesDelDia(esHoy, dia)} wg-calendario__celda`}
      aria-label={`${nombre} ${fechaVisible(dia.date)}`}
      data-testid={`calendario-semana-dia-${dia.date}`}
      aria-current={esHoy ? 'date' : undefined}
      onClick={alSeleccionar}
    >
      <h3>
        <EncabezadoDelDia
          texto={`${nombre.slice(0, 3)} ${Number(dia.date.slice(8))}`}
          etiqueta={`${nombre} ${fechaVisible(dia.date)}`}
          estado={dia}
          fecha={dia.date}
        />
      </h3>
      <Vencidas estado={dia} />
      {/* RD-258: el cuerpo del día es una cuadrícula de líneas de 22; una guía por hora y las tarjetas encima. */}
      <div className="wg-calendario__cuerpo" style={{ gridTemplateRows: `repeat(${medidas.total}, 22px)` }}>
        {medidas.altos.map((alto, fila) => (
          <i
            key={fila}
            className="wg-calendario__guia"
            aria-hidden="true"
            style={{ gridRow: `${medidas.inicios[fila]} / span ${alto}` }}
          />
        ))}
        {dia.cards.length > 0 && (
          <ul className="wg-calendario__tarjetas wg-calendario__horas">
            {dia.cards.map(({ card, start_hour }) => {
              // RD-222 (204:1249): fila 0 «todo el día»; de la 1 a la 14, las horas 07:00 a 20:00.
              const fila = filaDeLaSemana(start_hour);
              const linea = (medidas.inicios[fila] ?? 1) + (usadas[fila] ?? 0);
              usadas[fila] = (usadas[fila] ?? 0) + 1;
              return (
                <li key={card.id} className="wg-calendario__tarjeta wg-fila" style={{ gridRow: linea }}>
                  {start_hour !== null && <span>{horaVisible(start_hour)}</span>}
                  <span>{card.title}</span>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </section>
  );
}

type Datos = { tipo: 'mes'; mes: CalendarMonth } | { tipo: 'semana'; semana: CalendarWeek };

export function Calendario() {
  const { invocar, escuchar } = useNucleo();
  const [vista, setVista] = useState<Vista>(() => mesDe(hoy()));
  const [datos, setDatos] = useState<Datos | null>(null);
  const [hoyEs, setHoyEs] = useState(() => fechaIso(hoy()));
  // P-CAL-02: el día del Panel del día abierto, o ninguno (HE-10-HU03).
  const [diaAbierto, setDiaAbierto] = useState<string | null>(null);

  // La última lectura falló (parte 8): se ofrece «Reintentar».
  const [fallo, setFallo] = useState(false);
  // Con la rejilla ya leída, cambiar de mes no la quita: el foco del teclado se queda en su día (S7).
  const [leido, setLeido] = useState(false);

  const leer = useCallback(async () => {
    if (vista.tipo === 'mes') {
      const r = await invocar('calendar_get_month', { year: vista.anio, month: vista.mes + 1 });
      if (r.ok) {
        setDatos({ tipo: 'mes', mes: r.value });
        setLeido(true);
      }
      setFallo(!r.ok);
    } else {
      const r = await invocar('calendar_get_week', { week_start: fechaIso(vista.lunes) });
      if (r.ok) setDatos({ tipo: 'semana', semana: r.value });
      setFallo(!r.ok);
    }
  }, [invocar, vista]);
  // A-32: el esqueleto sale si la carga pasa de 200 ms.
  const cargando = datos === null && !fallo;
  const esqueleto = useEsqueleto(cargando && (vista.tipo === 'semana' || !leido));

  useEffect(() => {
    setDatos(null);
    setFallo(false);
    void leer();
    const dejarTarjetas = escuchar('cards_changed', () => void leer());
    // «Hoy» es la fecha del computador: a las 00:00 cambia el día resaltado (EV-22).
    // HE-10-HU05-ET09: también se vuelve a leer, porque las pendientes de ayer pasan a vencidas.
    const dejarDia = escuchar('day_changed', () => {
      setHoyEs(fechaIso(hoy()));
      void leer();
    });
    return () => {
      dejarTarjetas();
      dejarDia();
    };
  }, [escuchar, leer]);

  // Detalle de tarjeta sobre el Calendario (T-090, HE-10-HU03-ET05).
  const tarjetas = useVentanasDeTarjeta(useCallback(() => void leer(), [leer]));

  // HE-06-HU08: desde el widget Calendario, el Panel de un día en la vista mensual de ese mes (CA05) o la vista
  // mensual del mes actual (CA06).
  useParametrosDeNavegacion(
    'calendar',
    useCallback(({ date, calendar_view }: ScreenParams) => {
      if (date) {
        const [anio, mes, dia] = date.split('-').map(Number);
        setVista(mesDe(new Date(anio ?? 0, (mes ?? 1) - 1, dia ?? 1)));
        setDiaAbierto(date);
      } else if (calendar_view === 'month') {
        setVista(mesDe(hoy()));
        setDiaAbierto(null);
      }
    }, []),
  );

  /** «Mes anterior» o «Semana anterior» (n = -1), y «Mes siguiente» o «Semana siguiente» (n = 1). */
  const mover = (n: number) =>
    setVista((v) =>
      v.tipo === 'mes'
        ? mesDe(new Date(v.anio, v.mes + n, 1))
        : // HE-10-HU02-ET06: de a una semana.
          { tipo: 'semana', lunes: masDias(v.lunes, 7 * n) },
    );
  // HE-10-HU01-ET07 y HE-10-HU02-ET08: «Hoy» vuelve al mes o a la semana actual.
  const irAHoy = () =>
    setVista((v) => (v.tipo === 'mes' ? mesDe(hoy()) : { tipo: 'semana', lunes: lunesDe(hoy()) }));
  // HE-10-HU02-ET07, ET09 (D-168): «Mes» muestra el mes que contiene el lunes de la semana consultada.
  const aMes = () => setVista((v) => (v.tipo === 'mes' ? v : mesDe(v.lunes)));
  // HE-10-HU02-ET01: «Semana» abre la semana actual.
  const aSemana = () =>
    setVista((v) => (v.tipo === 'semana' ? v : { tipo: 'semana', lunes: lunesDe(hoy()) }));

  // Parte 6: al cerrar el Panel del día el foco vuelve a su día.
  const cerrarElPanel = () => {
    document.querySelector<HTMLElement>(`.wg-calendario-pantalla [data-fecha="${diaAbierto}"]`)?.focus();
    setDiaAbierto(null);
  };
  const cerrarConEscape = (e: EventoDeTeclado) => {
    if (e.key === 'Escape' && diaAbierto && !e.defaultPrevented) cerrarElPanel();
  };
  const mesSinTarjetas =
    vista.tipo === 'mes' &&
    datos?.tipo === 'mes' &&
    datos.mes.days.every((d) => d.preview.length === 0 && d.extra_count === 0);

  const esMes = vista.tipo === 'mes';
  const titulo =
    vista.tipo === 'mes'
      ? nombreDelMes(vista.anio, vista.mes)
      : `Semana del ${fechaVisible(fechaIso(vista.lunes))} al ${fechaVisible(fechaIso(masDias(vista.lunes, 6)))}`;
  return (
    <main
      className="wg-calendario-pantalla"
      data-testid="calendario"
      aria-label="Calendario"
      aria-busy={cargando}
    >
      {/* docs/rediseno.md RD-76 y RD-77 (rediseno_final_prototipos.md §6.3; reemplaza la disposición de RD-53): toda la
          navegación arriba. El mes es un botón que abre «Mes y año»; flechas ‹ ›, «Ir a hoy» y, a la derecha, Mes | Semana
          siempre visibles (HE-10-HU01-ET04, ET07; HE-10-HU02-ET04, ET06, ET08). */}
      <NavegacionDeFecha
        titulo={
          vista.tipo === 'mes' ? (
            <SelectorMesAnio
              anio={vista.anio}
              mes={vista.mes}
              alElegir={(anio, mes) => setVista({ tipo: 'mes', anio, mes })}
            />
          ) : (
            <h2 className="wg-calendario__titulo wg-calendario__rango" aria-label={titulo}>
              <svg
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                aria-hidden="true"
              >
                <rect x="3" y="5" width="18" height="16" rx="2" />
                <path d="M3 10h18M8 3v4M16 3v4" />
              </svg>
              <span aria-hidden="true">{rangoCorto(vista.lunes)}</span>
            </h2>
          )
        }
        anterior={esMes ? 'Mes anterior' : 'Semana anterior'}
        siguiente={esMes ? 'Mes siguiente' : 'Semana siguiente'}
        alAnterior={() => mover(-1)}
        alSiguiente={() => mover(1)}
        alIrAHoy={irAHoy}
        diaDeHoy={Number(hoyEs.slice(8))}
        derecha={
          <div className="wg-segmentado" role="group" aria-label="Vista del calendario">
            <button type="button" className="wg-segmentado__opcion" aria-pressed={esMes} onClick={aMes}>
              Mes
            </button>
            <button type="button" className="wg-segmentado__opcion" aria-pressed={!esMes} onClick={aSemana}>
              Semana
            </button>
          </div>
        }
      />
      {!esqueleto && fallo && (
        <div className="wg-fila wg-calendario__aviso" data-testid="calendario-aviso">
          <p role="alert">{textos.CALENDARIO_NO_CARGA}</p>
          <Boton onClick={() => void leer()}>Reintentar</Boton>
        </div>
      )}
      {/* E9: un mes sin tarjetas lo dice (PROPUESTA D9). */}
      {!esqueleto && !fallo && mesSinTarjetas && (
        <p className="wg-calendario__aviso">{textos.MES_SIN_TARJETAS}</p>
      )}
      <div
        className={`wg-calendario__cuerpo${diaAbierto ? ' wg-calendario__cuerpo--con-panel' : ''}`}
        onKeyDown={cerrarConEscape}
      >
        {esqueleto && (
          <div data-testid="calendario-esqueleto">
            <Esqueleto />
          </div>
        )}
        {!esqueleto && vista.tipo === 'mes' && (
          <VistaMensual
            vista={vista}
            mes={datos?.tipo === 'mes' ? datos.mes : null}
            hoyEs={hoyEs}
            titulo={titulo}
            alSeleccionar={setDiaAbierto}
            alCambiarDeMes={(anio, mes) => setVista({ tipo: 'mes', anio, mes })}
          />
        )}
        {!esqueleto && vista.tipo === 'semana' && datos?.tipo === 'semana' && (
          <div className="wg-calendario-semana" data-testid="calendario-semana" aria-label={titulo}>
            {/* RD-228 (204:1249): la columna de horas, «Todo el día» y de 07:00 a 20:00. RD-258: cada hora ocupa las
                líneas que pide el día con más tarjetas en esa hora. */}
            <div
              className="wg-calendario-semana__horas"
              aria-hidden="true"
              style={{ gridTemplateRows: `44px repeat(${medidasDeLaSemana(datos.semana).total}, 22px)` }}
            >
              <span className="wg-calendario-semana__cabecera" />
              {Array.from({ length: 15 }, (_, fila) => {
                const medidas = medidasDeLaSemana(datos.semana);
                return (
                  <span
                    key={fila}
                    style={{
                      gridRow: `${(medidas.inicios[fila] ?? 1) + 1} / span ${medidas.altos[fila] ?? 1}`,
                    }}
                  >
                    {fila === 0 ? 'Todo el día' : horaVisible(6 + fila)}
                  </span>
                );
              })}
            </div>
            {datos.semana.days.map((dia, i) => (
              <DiaDeLaSemana
                key={dia.date}
                nombre={DIAS[i] ?? ''}
                dia={dia}
                esHoy={dia.date === hoyEs}
                medidas={medidasDeLaSemana(datos.semana)}
                alSeleccionar={() => setDiaAbierto(dia.date)}
              />
            ))}
          </div>
        )}
        {diaAbierto && (
          <PanelDelDia
            fecha={diaAbierto}
            alAbrirTarjeta={tarjetas.abrirDetalle}
            // HE-10-HU04-ET02: el Formulario de tarjeta con la fecha límite del día ya diligenciada.
            alNuevaTarjeta={(dia) => tarjetas.abrirNueva(dia.date)}
            alCerrar={cerrarElPanel}
          />
        )}
      </div>
      {tarjetas.ventanas}
    </main>
  );
}

interface VistaMensualProps {
  vista: { anio: number; mes: number };
  mes: CalendarMonth | null;
  hoyEs: string;
  titulo: string;
  alSeleccionar: (fecha: string) => void;
  alCambiarDeMes: (anio: number, mes: number) => void;
}

function VistaMensual({ vista, mes, hoyEs, titulo, alSeleccionar, alCambiarDeMes }: VistaMensualProps) {
  const porFecha = new Map((mes?.days ?? []).map((d) => [d.date, d]));
  const delMes = (fecha: string) =>
    fecha.startsWith(fechaIso(new Date(vista.anio, vista.mes, 1)).slice(0, 8));
  // S7: un solo día en el orden de Tab; las flechas mueven el foco.
  const [activo, setActivo] = useState<string | null>(null);
  const [anuncio, setAnuncio] = useState('');
  const porEnfocar = useRef<string | null>(null);
  const rejilla = useRef<HTMLTableElement>(null);
  const enTab =
    activo && delMes(activo) ? activo : delMes(hoyEs) ? hoyEs : fechaIso(new Date(vista.anio, vista.mes, 1));
  useEffect(() => {
    if (!porEnfocar.current) return;
    const boton = rejilla.current?.querySelector<HTMLElement>(`[data-fecha="${porEnfocar.current}"]`);
    if (!boton) return;
    porEnfocar.current = null;
    boton.focus();
  });
  const alTeclear = (e: EventoDeTeclado) => {
    const origen = (e.target as HTMLElement).dataset.fecha;
    if (!origen) return;
    const [a = 0, m = 1, d = 1] = origen.split('-').map(Number);
    const destino = diaDeLaTecla(new Date(a, m - 1, d), e.key);
    if (!destino) return;
    e.preventDefault();
    const fecha = fechaIso(destino);
    porEnfocar.current = fecha;
    setActivo(fecha);
    if (!delMes(fecha)) {
      setAnuncio(nombreDelMes(destino.getFullYear(), destino.getMonth()));
      alCambiarDeMes(destino.getFullYear(), destino.getMonth());
    }
  };
  return (
    <>
      <span className="wg-oculto" aria-live="polite" data-testid="calendario-anuncio">
        {anuncio}
      </span>
      <table
        ref={rejilla}
        className="wg-calendario"
        data-testid="calendario-mes"
        role="grid"
        aria-label={titulo}
        onKeyDown={alTeclear}
      >
        <thead>
          <tr>
            {DIAS.map((d) => (
              // RD-53 (84:188 «Lun»): el día abreviado; el nombre completo queda como nombre accesible.
              <th key={d} scope="col" aria-label={d}>
                {d.slice(0, 3)}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {semanasDelMes(vista.anio, vista.mes).map((semana, i) => (
            <tr key={i}>
              {semana.map((numero, j) => {
                // HE-10-HU03-ET09: las celdas que no son de un día del mes no abren el Panel del día.
                if (numero === null) return <td key={j} role="gridcell" />;
                const fecha = fechaIso(new Date(vista.anio, vista.mes, numero));
                return (
                  <DiaDelMes
                    key={j}
                    numero={numero}
                    dia={porFecha.get(fecha)}
                    esHoy={fecha === hoyEs}
                    fecha={fecha}
                    enTab={fecha === enTab}
                    alSeleccionar={() => alSeleccionar(fecha)}
                  />
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </>
  );
}
