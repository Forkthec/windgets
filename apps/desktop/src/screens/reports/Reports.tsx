import { useCallback, useEffect, useRef, useState } from 'react';
import type {
  CompletedReport,
  ComplianceReport,
  Label,
  ReportMeta,
  ResolvedRange,
  StatusBreakdown,
} from '@/types';
import textos from '@/types/messages.es.json';
import { Boton } from '@/ui/Boton/Boton';
import { EstadoVacio } from '@/ui/EstadoVacio/EstadoVacio';
import { useNucleo } from '@/ventana_principal/VentanaPrincipal';
import { fechaVisible } from '../tarjeta/fechas';
import { useVentanasDeTarjeta } from '../tarjeta/useVentanasDeTarjeta';
import { EstadosTarjetas } from './EstadosTarjetas';
import { FiltroEtiquetas } from './FiltroEtiquetas';
import { GraficaCompletadas } from './GraficaCompletadas';
import { MasReportes } from './MasReportes';
import { NombreEmergente } from '@/ui/NombreEmergente/NombreEmergente';
import { SelectorRango } from './SelectorRango';
import { TasaCumplimiento } from './TasaCumplimiento';
import './reportes.css';

// P-REP-01 Reportes (Menú principal > Planificador > Reportes; HE-13). Arriba la barra de filtros y debajo las
// secciones (HE-13-HU02-ET01); el rango de fechas aplica a todas (HE-13-HU01-ET09). Cada sección pide su cálculo
// al Núcleo por separado y se muestra apenas llega (HE-13-HU02-ET16).

const SIN_TARJETAS = 'Aún no tienes tarjetas. Tus reportes aparecerán cuando crees la primera.';

const SECCIONES = ['completadas', 'cumplimiento', 'estados'] as const;
type SeccionDelReporte = (typeof SECCIONES)[number];
/** Lo que se puede leer: una sección o lo que se necesita para abrir la pantalla. */
type Parte = SeccionDelReporte | 'inicio';

export function Reports() {
  const { invocar, escuchar } = useNucleo();
  const [meta, setMeta] = useState<ReportMeta | null>(null);
  const [rango, setRango] = useState<ResolvedRange | null>(null);
  const [completadas, setCompletadas] = useState<CompletedReport | null>(null);
  const [cumplimiento, setCumplimiento] = useState<ComplianceReport | null>(null);
  const [estados, setEstados] = useState<StatusBreakdown | null>(null);
  // PL-07, parte 8: las lecturas que fallaron, para decirlo con «Reintentar» donde van sus datos.
  const [fallos, setFallos] = useState<Partial<Record<Parte, boolean>>>({});
  const fallar = useCallback(
    (parte: Parte, fallo: boolean) => setFallos((antes) => ({ ...antes, [parte]: fallo })),
    [],
  );
  // HE-13-HU05: las etiquetas del filtro y las elegidas (vacío = «Todas las etiquetas», ET05).
  const [etiquetas, setEtiquetas] = useState<Label[]>([]);
  const [elegidas, setElegidas] = useState<string[]>([]);
  // D-12: «Más reportes» es otra vista de la misma pantalla, así que conserva los filtros al ir y volver.
  const [masReportes, setMasReportes] = useState(false);
  const [calculo, setCalculo] = useState(0);
  const botonVerMas = useRef<HTMLButtonElement>(null);
  const botonRegresar = useRef<HTMLButtonElement>(null);
  const cambiada = useRef(false);
  useEffect(() => {
    if (!cambiada.current) return;
    cambiada.current = false;
    (masReportes ? botonRegresar : botonVerMas).current?.focus();
  }, [masReportes]);
  const verMas = (ver: boolean) => {
    cambiada.current = true;
    setMasReportes(ver);
  };
  // El rango y las etiquetas elegidas sin volver a crear `aplicar` (que dispara «Últimos 30 días» al abrir).
  const elegidasRef = useRef<string[]>([]);
  elegidasRef.current = elegidas;

  const leerMeta = useCallback(async () => {
    fallar('inicio', false);
    const r = await invocar('report_get_meta', {});
    if (r.ok) setMeta(r.value);
    else fallar('inicio', true);
  }, [fallar, invocar]);
  useEffect(() => void leerMeta(), [leerMeta]);

  /** El cálculo de una sección con el rango y las etiquetas dados (HE-13-HU03-ET05, HE-13-HU04-ET06). */
  const pedir = useCallback(
    (seccion: SeccionDelReporte, nuevo: ResolvedRange, etiquetasElegidas: string[]) => {
      const filter = {
        range: { kind: 'custom' as const, start: nuevo.start, end: nuevo.end },
        label_ids: etiquetasElegidas,
      };
      fallar(seccion, false);
      if (seccion === 'completadas') {
        setCompletadas(null);
        void invocar('report_get_completed', { filter }).then((r) =>
          r.ok ? setCompletadas(r.value) : fallar(seccion, true),
        );
      } else if (seccion === 'cumplimiento') {
        setCumplimiento(null);
        void invocar('report_get_compliance', { filter }).then((r) =>
          r.ok ? setCumplimiento(r.value) : fallar(seccion, true),
        );
      } else {
        setEstados(null);
        void invocar('report_get_status_breakdown', { filter }).then((r) =>
          r.ok ? setEstados(r.value) : fallar(seccion, true),
        );
      }
    },
    [fallar, invocar],
  );

  // HE-13-HU01-ET09: cada rango aplicado recalcula las secciones; mientras, su indicador de carga (ET15).
  // HE-13-HU05-ET04: el filtro de etiquetas aplica a todas las secciones.
  const aplicar = useCallback(
    (nuevo: ResolvedRange, etiquetasElegidas: string[] = elegidasRef.current) => {
      setRango(nuevo);
      setCalculo((n) => n + 1);
      for (const seccion of SECCIONES) pedir(seccion, nuevo, etiquetasElegidas);
    },
    [pedir],
  );
  const reintentar = (seccion: SeccionDelReporte) => () => {
    if (rango) pedir(seccion, rango, elegidas);
  };

  const cambiarEtiquetas = (nuevas: string[]) => setElegidas(nuevas);

  // HE-13-HU05-ET07, ET08: al eliminar una etiqueta elegida, se quita del filtro; si era la única, vuelve a «Todas
  // las etiquetas» y los reportes se recalculan.
  useEffect(() => {
    let vigente = true;
    const leer = () =>
      void invocar('label_list', {}).then((r) => {
        if (!vigente || !r.ok) return;
        setEtiquetas(r.value);
        setElegidas((actuales) => {
          const quedan = actuales.filter((id) => r.value.some((e) => e.id === id));
          return quedan.length === actuales.length ? actuales : quedan;
        });
      });
    leer();
    const dejar = escuchar('labels_changed', leer);
    return () => {
      vigente = false;
      dejar();
    };
  }, [escuchar, invocar]);

  // Cada cambio del filtro (elegido o por una etiqueta eliminada) recalcula los reportes con el rango actual.
  const elegidasAplicadas = useRef(elegidas);
  useEffect(() => {
    if (elegidasAplicadas.current === elegidas) return;
    elegidasAplicadas.current = elegidas;
    if (rango) aplicar(rango, elegidas);
  }, [aplicar, elegidas, rango]);

  // HE-13-HU01-ET16: al abrir, «Últimos 30 días».
  const abrirConElRango = useCallback(async () => {
    fallar('inicio', false);
    const r = await invocar('report_resolve_range', { range: { kind: 'last_30' } });
    if (r.ok) aplicar(r.value);
    else fallar('inicio', true);
  }, [aplicar, fallar, invocar]);
  useEffect(() => {
    if (meta?.has_cards) void abrirConElRango();
  }, [abrirConElRango, meta?.has_cards]);

  // HE-13-HU04-ET09: el Detalle de tarjeta sobre Reportes (RT-02); al cambiar una tarjeta, se recalcula.
  const tarjetas = useVentanasDeTarjeta(
    useCallback(() => {
      if (rango) aplicar(rango);
    }, [aplicar, rango]),
  );

  const sinTarjetas = meta !== null && !meta.has_cards;
  const falloAlAbrir = fallos.inicio === true && rango === null;
  return (
    <main
      className={`wg-reportes${masReportes ? ' wg-reportes--mas' : ''}`}
      data-testid="reportes"
      aria-label="Reportes"
      aria-busy={meta === null && !falloAlAbrir}
    >
      {/* HE-13-HU02-ET12: sin tarjetas, la barra de filtros deshabilitada y el mensaje en lugar de las secciones.
          docs/rediseno.md RD-56 (Figma 84:397): los filtros arriba, en una fila. */}
      <div className="wg-reportes__filtros">
        <SelectorRango alAplicar={(nuevo) => aplicar(nuevo)} deshabilitado={meta === null || sinTarjetas} />
        <FiltroEtiquetas
          etiquetas={etiquetas}
          elegidas={elegidas}
          alCambiar={cambiarEtiquetas}
          deshabilitado={meta === null || sinTarjetas}
        />
        {!masReportes && (
          <button
            ref={botonVerMas}
            type="button"
            className="wg-reportes__ver-mas"
            disabled={rango === null || sinTarjetas}
            onClick={() => verMas(true)}
          >
            Ver más reportes <span aria-hidden="true">›</span>
          </button>
        )}
      </div>
      {masReportes && (
        <div className="wg-fila wg-reportes__titulo">
          <NombreEmergente texto="Regresar a Reportes">
            <button
              ref={botonRegresar}
              type="button"
              className="wg-icono-boton"
              aria-label="Regresar a Reportes"
              onClick={() => verMas(false)}
            >
              ←
            </button>
          </NombreEmergente>
          <h2>Más reportes</h2>
        </div>
      )}
      {rango?.clipped_start && (
        // HE-13-HU02-ET14
        <p className="wg-reportes__recorte" data-testid="reportes-aviso-recorte">
          Mostrando datos desde el {fechaVisible(rango.clipped_start)}, cuando creaste tu primera tarjeta.
        </p>
      )}
      {sinTarjetas ? (
        <div className="wg-reportes__sin-tarjetas">
          <EstadoVacio texto={SIN_TARJETAS} />
        </div>
      ) : falloAlAbrir ? (
        <div className="wg-reportes__sin-tarjetas wg-reportes__fallo">
          <p role="alert">{textos.REPORTE_NO_CARGA}</p>
          <Boton onClick={() => void (meta ? abrirConElRango() : leerMeta())}>Reintentar</Boton>
        </div>
      ) : masReportes ? (
        <>
          <MasReportes
            rango={rango}
            etiquetas={elegidas}
            calculo={calculo}
            estados={estados}
            cumplimiento={cumplimiento}
          />
          {tarjetas.ventanas}
        </>
      ) : (
        meta && (
          // RD-80 (rediseno_final_prototipos.md §6.5): todo de un vistazo, sin scroll de página. PL-07 (huella
          // 204-1005): la gráfica y la tasa de cumplimiento en una fila y los estados debajo.
          <div className="wg-reportes__tarjetas">
            <GraficaCompletadas
              reporte={completadas}
              fallo={fallos.completadas}
              alReintentar={reintentar('completadas')}
            />
            <TasaCumplimiento
              reporte={cumplimiento}
              fallo={fallos.cumplimiento}
              alReintentar={reintentar('cumplimiento')}
            />
            <EstadosTarjetas
              reporte={estados}
              rango={rango}
              alAbrir={tarjetas.abrirDetalle}
              fallo={fallos.estados}
              alReintentar={reintentar('estados')}
            />
          </div>
        )
      )}
      {tarjetas.ventanas}
    </main>
  );
}
