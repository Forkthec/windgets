import { useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from 'react';
import { desenfoque, formaDelWidget, velo } from '@/capa/ajustesDeImagen';
import { NOMBRE_DEL_WIDGET } from '@/capa/Capa';
import type { Monitor, ThemeContent, WidgetRect } from '@/types';
import { tokensDeLosColores } from '@/ui/tema/derivar';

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
}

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
}: VistaPreviaProps) {
  const { colors } = contenido;
  const area = useRef<HTMLElement>(null);
  // El widget que se está arrastrando y dónde va, en coordenadas del monitor.
  const [arrastre, setArrastre] = useState<{ id: string; x: number; y: number } | null>(null);
  const inicio = useRef<{ puntero: [number, number]; widget: [number, number] } | null>(null);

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
  const imagenAparte = !!imagen && contenido.background_blur_px > 0;
  const velado = imagen ? velo(contenido.background_dim) : null;
  const estilo: CSSProperties = {
    background: colors.primary,
    color: colors.text,
    fontFamily: fuente,
    fontSize: tamano,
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
            return (
              // ET03: los widgets activos, con el fondo y la tinta del tema (interfaz.md, «Tema a tokens»).
              <div
                key={w.widget_id}
                role="img"
                aria-label={NOMBRE_DEL_WIDGET[w.type]}
                className={`wg-vista-previa__widget${alMover ? ' wg-vista-previa__widget--movible' : ''}`}
                tabIndex={alMover ? 0 : undefined}
                onPointerDown={alPresionar(w)}
                onPointerMove={alArrastrar(w)}
                onPointerUp={alSoltar(w)}
                onKeyDown={alTeclear(w)}
                style={{
                  left: porcentaje(en.x - monitor.x, monitor.width),
                  top: porcentaje(en.y - monitor.y, monitor.height),
                  width: porcentaje(w.width, monitor.width),
                  height: porcentaje(w.height, monitor.height),
                  background: tokens.superficie,
                  color: tokens.tinta,
                  borderColor: tokens.borde,
                  ...formaDelWidget(contenido.widget_shape, contenido.widget_shadow),
                }}
              >
                {NOMBRE_DEL_WIDGET[w.type]}
              </div>
            );
          })}
    </section>
  );
}
