import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { Cell, Pie, PieChart } from 'recharts';
import type { ComplianceReport, MoreReport, ResolvedRange, StatusBreakdown } from '@/types';
import { IconoAlerta, IconoReloj, IconoReportes } from '@/ui/Iconos/Iconos';
import { useNucleo } from '@/ventana_principal/VentanaPrincipal';
import { fechaCorta } from '../tarjeta/fechas';
import { NOMBRE_DE_PRIORIDAD, NOMBRE_DE_TIPO } from '../tarjeta/nombres';
import { Seccion } from './Seccion';

// «Planificador › Reportes › Más reportes» (D-12, HE-13-HU06; docs/implementacion/SPEC_Planificador.md PL-08, huella
// 204-1581): el detalle del mismo reporte, con los mismos filtros. Cuatro cifras (de IPC-REP-04 y 05) y seis
// secciones (IPC-REP-06).

const DIAS_CORTOS = ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb'];

/** «mar 24 nov» (E-20: los días, con su fecha). */
export function diaConFecha(iso: string): { semana: string; fecha: string } {
  const [anio = 0, mes = 1, dia = 1] = iso.split('-').map(Number);
  return { semana: DIAS_CORTOS[new Date(anio, mes - 1, dia).getDay()] ?? '', fecha: fechaCorta(iso) };
}

interface Barra {
  clave: string;
  nombre: ReactNode;
  /** Lo que se lee: «Tarea: 8». */
  texto: string;
  valor: number;
  color: string;
}

/** Barras de una sección: horizontales (prioridad, columna) o verticales (tipo, próximos días). */
function Barras({ datos, forma }: { datos: Barra[]; forma: 'horizontales' | 'verticales' | 'dias' }) {
  const mayor = Math.max(1, ...datos.map((d) => d.valor));
  const horizontal = forma === 'horizontales';
  return (
    <ul className={`wg-mas__barras wg-mas__barras--${forma}`}>
      {datos.map((d) => {
        const parte = `${(d.valor / mayor) * 100}%`;
        return (
          <li key={d.clave}>
            <span className="wg-oculto">{d.texto}</span>
            <span className="wg-mas__nombre" aria-hidden="true">
              {d.nombre}
            </span>
            <span className="wg-mas__pista" aria-hidden="true">
              <span
                className="wg-mas__barra"
                style={{ background: d.color, ...(horizontal ? { width: parte } : { height: parte }) }}
              />
            </span>
            <span className="wg-mas__valor" aria-hidden="true">
              {d.valor}
            </span>
          </li>
        );
      })}
    </ul>
  );
}

function Cifra({ nombre, valor, icono }: { nombre: string; valor: string; icono: ReactNode }) {
  return (
    <li className="wg-mas__cifra">
      <span className="wg-mas__icono">{icono}</span>
      <strong>{valor}</strong>
      <span>{nombre}</span>
    </li>
  );
}

export interface MasReportesProps {
  rango: ResolvedRange | null;
  etiquetas: readonly string[];
  /** Cambia cada vez que el reporte se vuelve a calcular. */
  calculo: number;
  estados: StatusBreakdown | null;
  cumplimiento: ComplianceReport | null;
}

export function MasReportes({ rango, etiquetas, calculo, estados, cumplimiento }: MasReportesProps) {
  const { invocar } = useNucleo();
  const [dato, setDato] = useState<MoreReport | null>(null);
  const [fallo, setFallo] = useState(false);

  const leer = useCallback(() => {
    if (!rango) return () => {};
    let vigente = true;
    setDato(null);
    setFallo(false);
    void invocar('report_get_more', {
      filter: { range: { kind: 'custom', start: rango.start, end: rango.end }, label_ids: [...etiquetas] },
    }).then((r) => {
      if (!vigente) return;
      if (r.ok) setDato(r.value);
      else setFallo(true);
    });
    return () => {
      vigente = false;
    };
  }, [etiquetas, invocar, rango]);
  // `calculo` vuelve a leer cuando cambia una tarjeta sin que cambien los filtros.
  useEffect(() => leer(), [leer, calculo]);

  const seccion = (
    titulo: string,
    tema: string,
    vacia: (d: MoreReport) => boolean,
    contenido: (d: MoreReport) => ReactNode,
  ) => (
    <Seccion
      titulo={titulo}
      testId={`reportes-mas-tarjeta-${tema}`}
      vacia={dato ? vacia(dato) : null}
      fallo={fallo}
      alReintentar={() => void leer()}
    >
      {dato && contenido(dato)}
    </Seccion>
  );
  const cifra = (n: number | undefined) => (n === undefined ? '–' : String(n));
  const suma = (numeros: number[]) => numeros.reduce((a, b) => a + b, 0);

  return (
    <div className="wg-mas" data-testid="reportes-mas">
      <ul className="wg-mas__cifras" data-testid="reportes-mas-cifras" aria-label="Cifras del periodo">
        <Cifra nombre="Vencidas" valor={cifra(estados?.overdue)} icono={<IconoAlerta />} />
        <Cifra nombre="Pendientes" valor={cifra(estados?.pending)} icono={<IconoReloj />} />
        <Cifra
          nombre="Completadas"
          valor={cifra(estados?.completed)}
          icono={<span aria-hidden="true">✓</span>}
        />
        <Cifra
          nombre="A tiempo"
          valor={cumplimiento ? `${cumplimiento.on_time} de ${cumplimiento.total}` : '–'}
          icono={<IconoReportes />}
        />
      </ul>
      <div className="wg-mas__tarjetas">
        {seccion(
          'Completadas por etiqueta',
          'etiqueta',
          (d) => d.completed_by_label.length === 0,
          (d) => (
            <div className="wg-mas__reparto">
              <PieChart width={96} height={96} aria-label="Gráfica de completadas por etiqueta">
                <Pie
                  data={d.completed_by_label.map((e) => ({ nombre: e.name, valor: e.count }))}
                  dataKey="valor"
                  nameKey="nombre"
                  cx={48}
                  cy={48}
                  innerRadius={34}
                  outerRadius={48}
                  isAnimationActive={false}
                >
                  {d.completed_by_label.map((e) => (
                    <Cell key={e.id} fill={e.color_hex} />
                  ))}
                </Pie>
                <text x={48} y={43} textAnchor="middle" dominantBaseline="middle" className="wg-cifra">
                  {d.completed}
                </text>
                <text
                  x={48}
                  y={61}
                  textAnchor="middle"
                  dominantBaseline="middle"
                  className="wg-reportes__unidad"
                >
                  {d.completed === 1 ? 'tarjeta' : 'tarjetas'}
                </text>
              </PieChart>
              <ul className="wg-mas__leyenda">
                {d.completed_by_label.map((e) => (
                  <li key={e.id}>
                    <span
                      className="wg-reportes__punto-estado"
                      style={{ background: e.color_hex }}
                      aria-hidden="true"
                    />
                    {`${e.name} · ${e.count}`}
                  </li>
                ))}
              </ul>
            </div>
          ),
        )}
        {seccion(
          'Completadas por tipo',
          'tipo',
          (d) => d.completed === 0,
          (d) => (
            <Barras
              forma="verticales"
              datos={(['task', 'reminder', 'event'] as const).map((tipo) => ({
                clave: tipo,
                nombre: NOMBRE_DE_TIPO[tipo],
                texto: `${NOMBRE_DE_TIPO[tipo]}: ${d.completed_by_type[tipo]}`,
                valor: d.completed_by_type[tipo],
                color: 'var(--wg-accion)',
              }))}
            />
          ),
        )}
        {seccion(
          'Vencidas por prioridad',
          'prioridad',
          (d) => suma(Object.values(d.overdue_by_priority)) === 0,
          (d) => (
            <Barras
              forma="horizontales"
              datos={(['high', 'medium', 'low', 'none'] as const).map((p) => {
                const nombre = p === 'none' ? 'Sin prioridad' : NOMBRE_DE_PRIORIDAD[p];
                return {
                  clave: p,
                  nombre,
                  texto: `${nombre}: ${d.overdue_by_priority[p]}`,
                  valor: d.overdue_by_priority[p],
                  color: 'var(--wg-estado-vencida)',
                };
              })}
            />
          ),
        )}
        {seccion(
          'Tarjetas por columna',
          'columna',
          (d) => suma(d.cards_by_column.map((c) => c.count)) === 0,
          (d) => (
            <Barras
              forma="horizontales"
              datos={d.cards_by_column.map((c) => ({
                clave: c.id,
                nombre: c.name,
                texto: `${c.name}: ${c.count}`,
                valor: c.count,
                color: c.color_hex,
              }))}
            />
          ),
        )}
        {seccion(
          'Próximos 7 días',
          'proximos',
          (d) => suma(d.next_days.map((x) => x.count)) === 0,
          (d) => (
            <Barras
              forma="dias"
              datos={d.next_days.map((x, i) => {
                const { semana, fecha } = diaConFecha(x.date);
                return {
                  clave: x.date,
                  nombre: (
                    <>
                      <span>{semana}</span>
                      <span>{fecha}</span>
                    </>
                  ),
                  texto: `${semana} ${fecha}: ${x.count}`,
                  valor: x.count,
                  // D-03: hoy y mañana son las próximas a vencer, en amarillo.
                  color: i < 2 ? 'var(--wg-estado-pendiente)' : 'var(--wg-accion)',
                };
              })}
            />
          ),
        )}
        {seccion(
          'Tiempo medio de completado',
          'tiempo',
          (d) => d.average_days === null,
          (d) => (
            // DUDA: PL-08 la unidad no está en el Figma. Valor usado: días (docs/DUDAS.md).
            <p className="wg-mas__tiempo">
              <span>{d.average_days}</span> {d.average_days === 1 ? 'día' : 'días'}
            </p>
          ),
        )}
      </div>
    </div>
  );
}
