import {
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type PointerEvent,
} from 'react';
import { desenfoque, formaDelWidget, velo } from '@/capa/ajustesDeImagen';
import { ContenidoDelWidget, NOMBRE_DEL_WIDGET } from '@/capa/Capa';
import type { Escuchar } from '@/ipc/eventos';
import type { Invoke, Monitor, ThemeContent, WidgetRect } from '@/types';
import { tokensDeLosColores } from '@/ui/tema/derivar';
import { variableCss, type NombreToken, type NombreTokenDeWindgets } from '@/ui/tema/tokens';

// Vista previa del escritorio de Personalización del wallpaper (HE-02-HU09): el wallpaper y los widgets activos
// con los cambios del tema en edición, antes de aplicarlos (ET01, ET03). Se pinta con lo que devuelve el Núcleo
// en cada cambio, sin tocar el escritorio (ET04).
// DUDA: HE-02-HU09 ningún contrato da los widgets del tema en edición. Valor usado: los widgets activos y el
// monitor principal que pinta la capa (IPC-DESK-01, el tema aplicado), a escala (docs/DUDAS.md).

export interface VistaPreviaProps {
  contenido: ThemeContent;
  /** La imagen de fondo que se muestra, si la hay. */
  imagen?: string;
  /** Familia CSS y tamaño del texto (HE-02-HU06). */
  fuente?: string;
  tamano: string;
  widgets: WidgetRect[];
  monitor: Monitor | null;
  /** RD-196: con ella, los widgets se arrastran con el mouse o se mueven con las flechas. */
  alMover?: (widgetId: string, x: number, y: number) => Promise<void>;
  /** RD-211: con ella, la esquina inferior derecha de cada widget amplía o reduce su tamaño; también Mayús + flechas. */
  alRedimensionar?: (widgetId: string, ancho: number, alto: number) => Promise<void>;
  /**
   * RD-226 (203:7133): con el Núcleo, cada widget se pinta de verdad (con sus datos) y a escala, como en el
   * escritorio; sin él, una caja con su nombre.
   */
  nucleo?: { invocar: Invoke; escuchar: Escuchar };
}

/** Sin arrastre reenviado: en la miniatura no se suelta nada. */
const SIN_ARRASTRE = () => () => undefined;

/** Cuánto se mueve un widget con una flecha, en píxeles del monitor. */
const PASO_CON_FLECHAS = 20;
const FLECHAS: Record<string, [number, number]> = {
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
};

const porcentaje = (valor: number, total: number) => `${(valor / total) * 100}%`;

export function VistaPrevia({
  contenido,
  imagen,
  fuente,
  tamano,
  widgets,
  monitor,
  alMover,
  alRedimensionar,
  nucleo,
}: VistaPreviaProps) {
  const { colors } = contenido;
  const area = useRef<HTMLElement>(null);
  // RD-226: el ancho de la miniatura, para escalar los widgets reales.
  const [anchoDeLaVista, setAnchoDeLaVista] = useState(0);
  useLayoutEffect(() => {
    const el = area.current;
    if (!el || !nucleo) return;
    const medir = () => setAnchoDeLaVista(el.clientWidth);
    medir();
    if (typeof ResizeObserver === 'undefined') return;
    const observador = new ResizeObserver(medir);
    observador.observe(el);
    return () => observador.disconnect();
  }, [nucleo]);
  // El widget que se está arrastrando y dónde va, en coordenadas del monitor.
  const [arrastre, setArrastre] = useState<{ id: string; x: number; y: number } | null>(null);
  const inicio = useRef<{ puntero: [number, number]; widget: [number, number] } | null>(null);

  // RD-211: el widget que cambia de tamaño y las medidas que lleva, en píxeles del monitor.
  const [cambioDeTamano, setCambioDeTamano] = useState<{ id: string; ancho: number; alto: number } | null>(
    null,
  );
  const inicioTamano = useRef<{ puntero: [number, number]; medidas: [number, number] } | null>(null);
  const medidasDelPuntero = (w: WidgetRect, e: PointerEvent) => {
    const desde = inicioTamano.current;
    const ancho = area.current?.clientWidth;
    if (!desde || !ancho || !monitor) return null;
    const escala = monitor.width / ancho;
    return {
      ancho: Math.round(
        Math.min(
          Math.max(desde.medidas[0] + (e.clientX - desde.puntero[0]) * escala, 1),
          monitor.x + monitor.width - w.x,
        ),
      ),
      alto: Math.round(
        Math.min(
          Math.max(desde.medidas[1] + (e.clientY - desde.puntero[1]) * escala, 1),
          monitor.y + monitor.height - w.y,
        ),
      ),
    };
  };
  const cambiarTamano = (w: WidgetRect, ancho: number, alto: number) => {
    setCambioDeTamano({ id: w.widget_id, ancho, alto });
    void alRedimensionar?.(w.widget_id, ancho, alto).finally(() => setCambioDeTamano(null));
  };
  const alPresionarAsa = (w: WidgetRect) => (e: PointerEvent<HTMLElement>) => {
    if (!alRedimensionar || e.button !== 0) return;
    e.preventDefault();
    e.stopPropagation();
    e.currentTarget.setPointerCapture?.(e.pointerId);
    inicioTamano.current = { puntero: [e.clientX, e.clientY], medidas: [w.width, w.height] };
    setCambioDeTamano({ id: w.widget_id, ancho: w.width, alto: w.height });
  };
  const alArrastrarAsa = (w: WidgetRect) => (e: PointerEvent<HTMLElement>) => {
    e.stopPropagation();
    const medidas = medidasDelPuntero(w, e);
    if (medidas) setCambioDeTamano({ id: w.widget_id, ...medidas });
  };
  const alSoltarAsa = (w: WidgetRect) => (e: PointerEvent<HTMLElement>) => {
    e.stopPropagation();
    const medidas = medidasDelPuntero(w, e);
    inicioTamano.current = null;
    if (!medidas || (medidas.ancho === w.width && medidas.alto === w.height)) setCambioDeTamano(null);
    else cambiarTamano(w, medidas.ancho, medidas.alto);
  };

  const dentro = (w: WidgetRect, x: number, y: number) => {
    if (!monitor) return { x, y };
    return {
      x: Math.round(Math.min(Math.max(x, monitor.x), monitor.x + monitor.width - w.width)),
      y: Math.round(Math.min(Math.max(y, monitor.y), monitor.y + monitor.height - w.height)),
    };
  };
  const mover = (w: WidgetRect, x: number, y: number) => {
    const destino = dentro(w, x, y);
    setArrastre({ id: w.widget_id, ...destino });
    void alMover?.(w.widget_id, destino.x, destino.y).finally(() => setArrastre(null));
  };
  const alPresionar = (w: WidgetRect) => (e: PointerEvent<HTMLDivElement>) => {
    if (!alMover || e.button !== 0) return;
    e.preventDefault();
    e.currentTarget.setPointerCapture?.(e.pointerId);
    inicio.current = { puntero: [e.clientX, e.clientY], widget: [w.x, w.y] };
    setArrastre({ id: w.widget_id, x: w.x, y: w.y });
  };
  const destinoDelPuntero = (w: WidgetRect, e: PointerEvent) => {
    const desde = inicio.current;
    const ancho = area.current?.clientWidth;
    if (!desde || !ancho || !monitor) return null;
    const escala = monitor.width / ancho;
    return dentro(
      w,
      desde.widget[0] + (e.clientX - desde.puntero[0]) * escala,
      desde.widget[1] + (e.clientY - desde.puntero[1]) * escala,
    );
  };
  const alArrastrar = (w: WidgetRect) => (e: PointerEvent) => {
    const destino = destinoDelPuntero(w, e);
    if (destino) setArrastre({ id: w.widget_id, ...destino });
  };
  const alSoltar = (w: WidgetRect) => (e: PointerEvent) => {
    const destino = destinoDelPuntero(w, e);
    inicio.current = null;
    if (!destino) return;
    if (destino.x === w.x && destino.y === w.y) setArrastre(null);
    else mover(w, destino.x, destino.y);
  };
  const alTeclear = (w: WidgetRect) => (e: KeyboardEvent) => {
    const flecha = FLECHAS[e.key];
    // RD-211: con Mayús, las flechas cambian el tamaño en lugar de la posición.
    if (alRedimensionar && flecha && e.shiftKey) {
      e.preventDefault();
      cambiarTamano(w, w.width + flecha[0] * PASO_CON_FLECHAS, w.height + flecha[1] * PASO_CON_FLECHAS);
      return;
    }
    if (!alMover || !flecha) return;
    e.preventDefault();
    mover(w, w.x + flecha[0] * PASO_CON_FLECHAS, w.y + flecha[1] * PASO_CON_FLECHAS);
  };
  const tokens = tokensDeLosColores({
    primary: colors.primary,
    secondary: colors.secondary,
    text: colors.text,
    fuente: fuente ?? '',
    tamano,
  });
  // PW-07: con desenfoque, la imagen va en su propia capa bajo los widgets.
  const variablesDelTema: Record<string, string> = {};
  if (nucleo)
    for (const [nombre, valor] of Object.entries(tokens)) {
      if (nombre === 'fuente' || nombre === 'tamano_fuente' || !valor) continue;
      variablesDelTema[variableCss(nombre as NombreToken | NombreTokenDeWindgets)] = valor;
    }
  const imagenAparte = !!imagen && contenido.background_blur_px > 0;
  const velado = imagen ? velo(contenido.background_dim) : null;
  const estilo: CSSProperties = {
    background: colors.primary,
    color: colors.text,
    fontFamily: fuente,
    fontSize: tamano,
    ...variablesDelTema,
    // HE-02-HU03-ET05: la imagen se ajusta al escritorio sin deformarse.
    ...(imagen && !imagenAparte
      ? { backgroundImage: `url("${imagen}")`, backgroundSize: 'cover', backgroundPosition: 'center' }
      : {}),
  };
  return (
    <section ref={area} aria-label="Vista previa del escritorio" className="wg-vista-previa" style={estilo}>
      {imagenAparte && (
        <div
          data-testid="previa-imagen"
          aria-hidden="true"
          style={{
            position: 'absolute',
            inset: 0,
            backgroundImage: `url("${imagen}")`,
            backgroundSize: 'cover',
            backgroundPosition: 'center',
            ...desenfoque(contenido.background_blur_px),
          }}
        />
      )}
      {velado && <div data-testid="previa-oscurecer" aria-hidden="true" style={velado} />}
      {monitor &&
        widgets
          .filter((w) => w.is_active)
          .map((w) => {
            const en = arrastre?.id === w.widget_id ? arrastre : w;
            const medidas =
              cambioDeTamano?.id === w.widget_id
                ? { width: cambioDeTamano.ancho, height: cambioDeTamano.alto }
                : w;
            return (
              // ET03: los widgets activos, con el fondo y la tinta del tema (interfaz.md, «Tema a tokens»).
              <div
                key={w.widget_id}
                role="img"
                aria-label={NOMBRE_DEL_WIDGET[w.type]}
                className={`wg-vista-previa__widget${alMover ? ' wg-vista-previa__widget--movible' : ''}${nucleo ? ' wg-vista-previa__widget--real' : ''}`}
                tabIndex={alMover ? 0 : undefined}
                onPointerDown={alPresionar(w)}
                onPointerMove={alArrastrar(w)}
                onPointerUp={alSoltar(w)}
                onKeyDown={alTeclear(w)}
                style={{
                  left: porcentaje(en.x - monitor.x, monitor.width),
                  top: porcentaje(en.y - monitor.y, monitor.height),
                  width: porcentaje(medidas.width, monitor.width),
                  height: porcentaje(medidas.height, monitor.height),
                  ...(nucleo
                    ? {}
                    : {
                        background: tokens.superficie,
                        color: tokens.tinta,
                        borderColor: tokens.borde,
                        ...formaDelWidget(contenido.widget_shape, contenido.widget_shadow),
                      }),
                }}
              >
                {nucleo ? (
                  <>
                    <span className="wg-oculto">{NOMBRE_DEL_WIDGET[w.type]}</span>
                    {anchoDeLaVista > 0 && (
                      // RD-226: el widget del escritorio, a su tamaño real y reducido a la escala de la miniatura.
                      <div
                        aria-hidden="true"
                        className="wg-widget wg-vista-previa__contenido"
                        style={{
                          position: 'absolute',
                          left: 0,
                          top: 0,
                          width: medidas.width / monitor.scale_factor,
                          height: medidas.height / monitor.scale_factor,
                          transformOrigin: '0 0',
                          transform: `scale(${anchoDeLaVista / (monitor.width / monitor.scale_factor)})`,
                          pointerEvents: 'none',
                          fontFamily: fuente,
                          fontSize: tamano,
                          ...formaDelWidget(contenido.widget_shape, contenido.widget_shadow),
                        }}
                      >
                        <ContenidoDelWidget
                          w={w}
                          ajustes={undefined}
                          invocar={nucleo.invocar}
                          escuchar={nucleo.escuchar}
                          escucharArrastre={SIN_ARRASTRE}
                        />
                      </div>
                    )}
                  </>
                ) : (
                  NOMBRE_DEL_WIDGET[w.type]
                )}
                {alRedimensionar && (
                  // RD-211: el asa de la esquina inferior derecha; arrastrarla cambia el tamaño del widget.
                  <span
                    className="wg-vista-previa__asa"
                    role="presentation"
                    data-testid={`previa-asa-${w.widget_id}`}
                    onPointerDown={alPresionarAsa(w)}
                    onPointerMove={alArrastrarAsa(w)}
                    onPointerUp={alSoltarAsa(w)}
                  />
                )}
              </div>
            );
          })}
    </section>
  );
}
