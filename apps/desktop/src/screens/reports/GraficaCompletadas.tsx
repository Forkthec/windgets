import { memo, useEffect, useMemo, useState } from 'react';
import { CartesianGrid, Line, LineChart, XAxis, YAxis } from 'recharts';
import type { CompletedReport } from '@/types';
import { fechaCorta, fechaVisible } from '../tarjeta/fechas';
import { Seccion } from './Seccion';

// Sección Tarjetas completadas (HE-13-HU02): gráfica de líneas con las fechas en el eje horizontal y la cantidad
// en el eje vertical (ET03), agrupada por día, semana o mes según el rango (ET06 a ET08). PL-07 (huellas 204-1005 y
// 2160-1449): se ajusta al ancho de su tarjeta, y cada punto recibe el foco y muestra su globo.

/** El ancho de la gráfica en la huella, hasta que se mide su caja. */
const ANCHO = 498;
const ALTO = 128;

/** «4 nov · 2 tarjetas completadas». */
export function textoDelPunto(inicio: string, cantidad: number): string {
  // DUDA: PL-07 solo muestra el plural. Valor usado: con 1, en singular (docs/DUDAS.md).
  const tarjetas = cantidad === 1 ? 'tarjeta completada' : 'tarjetas completadas';
  return `${fechaCorta(inicio)} · ${cantidad} ${tarjetas}`;
}

/** El ancho de la caja de la gráfica. */
function useAncho() {
  const [nodo, medir] = useState<HTMLDivElement | null>(null);
  const [ancho, setAncho] = useState(ANCHO);
  useEffect(() => {
    if (!nodo || typeof ResizeObserver === 'undefined') return;
    const observador = new ResizeObserver(() => {
      if (nodo.clientWidth > 0) setAncho(nodo.clientWidth);
    });
    observador.observe(nodo);
    return () => observador.disconnect();
  }, [nodo]);
  return { ancho, medir };
}

interface Dato {
  periodo: string;
  cantidad: number;
  texto: string;
}

interface Globo {
  x: number;
  y: number;
  texto: string;
}

/**
 * Las líneas, aparte y memorizadas: mostrar el globo no las vuelve a dibujar, así que el punto enfocado sigue siendo
 * el mismo elemento y conserva el foco.
 */
const Lineas = memo(function Lineas({
  ancho,
  datos,
  alSenalar,
}: {
  ancho: number;
  datos: Dato[];
  alSenalar: (globo: Globo | null) => void;
}) {
  return (
    <LineChart
      width={ancho}
      height={ALTO}
      data={datos}
      margin={{ top: 8, right: 8, bottom: 0, left: -28 }}
      aria-label="Gráfica de tarjetas completadas"
    >
      {/* docs/rediseno.md RD-56 (84:397): la línea en el color de selección y la cuadrícula suave. */}
      <CartesianGrid stroke="var(--wgm-linea-agenda, var(--wg-borde))" />
      <XAxis dataKey="periodo" tick={{ fontSize: 11 }} />
      <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
      <Line
        type="linear"
        dataKey="cantidad"
        stroke="var(--wgm-seleccion-texto, var(--wg-accion))"
        strokeWidth={2}
        isAnimationActive={false}
        dot={({ cx, cy, index, payload }) => {
          const { texto } = payload as Dato;
          const mostrar = () => alSenalar({ x: cx ?? 0, y: cy ?? 0, texto });
          return (
            <circle
              key={index}
              className="wg-reportes__punto"
              cx={cx}
              cy={cy}
              r={4}
              tabIndex={0}
              role="img"
              aria-label={texto}
              onMouseEnter={mostrar}
              onFocus={mostrar}
              onMouseLeave={() => alSenalar(null)}
              onBlur={() => alSenalar(null)}
            />
          );
        }}
      />
    </LineChart>
  );
});

export interface GraficaCompletadasProps {
  /** `null` mientras se calcula (ET15). */
  reporte: CompletedReport | null;
  fallo?: boolean;
  alReintentar?: () => void;
}

export function GraficaCompletadas({ reporte, fallo, alReintentar }: GraficaCompletadasProps) {
  const { ancho, medir } = useAncho();
  const [globo, setGlobo] = useState<Globo | null>(null);
  useEffect(() => setGlobo(null), [reporte]);
  // DUDA: HE-13-HU02 no se define la etiqueta de cada período en el eje; se usa su primer día en DD/MM/AAAA.
  const datos = useMemo(
    () =>
      reporte?.points.map((p) => ({
        periodo: fechaVisible(p.period_start),
        cantidad: p.count,
        texto: textoDelPunto(p.period_start, p.count),
      })) ?? [],
    [reporte],
  );
  return (
    <Seccion
      titulo="Tarjetas completadas"
      testId="reportes-completadas"
      vacia={reporte ? reporte.is_empty : null}
      fallo={fallo}
      alReintentar={alReintentar}
    >
      <div ref={medir} className="wg-reportes__lienzo" data-testid="reportes-grafica">
        <Lineas ancho={ancho} datos={datos} alSenalar={setGlobo} />
        {globo && (
          // El texto ya es el nombre accesible del punto.
          <span
            className="wg-reportes__globo"
            data-testid="reportes-globo"
            aria-hidden="true"
            style={{ left: Math.min(Math.max(globo.x, 90), ancho - 90), top: globo.y }}
          >
            {globo.texto}
          </span>
        )}
      </div>
    </Seccion>
  );
}
