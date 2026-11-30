import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type PointerEvent as EventoDePuntero,
} from 'react';
import { aEscala, monitorPrincipal, NOMBRE_DEL_WIDGET, recursoDelFondo } from '@/capa/Capa';
import { urlDeArchivo } from '@/ipc/archivos';
import { invocar as invocarNucleo } from '@/ipc/cliente';
import { escuchar as escucharNucleo, type Escuchar } from '@/ipc/eventos';
import type { Invoke, LayerInitialState, Monitor, WidgetRect } from '@/types';
import textos from '@/types/messages.es.json';
import { Boton } from '@/ui/Boton/Boton';
import { Confirmacion } from '@/ui/Confirmacion/Confirmacion';
import { textoDelError } from '@/ipc/textoDelError';
import { asentar } from '@/ui/movimiento/asentar';

// C-03 Pantalla de edición de la distribución (HE-05): a pantalla completa sobre el escritorio, sin menú principal
// (HE-05-HU01-ET01). Pinta el wallpaper y los widgets activos en su posición y tamaño reales (ET02), cada uno con
// un borde que indica que se puede mover y redimensionar (ET03), y la barra superior (ET04). Las reglas de mover y
// redimensionar (área visible, sin superponerse, el mínimo de cada tipo) viven en el Núcleo (IPC-LAY-02, 03). La pantalla
// representa a escala el monitor principal: las medidas son píxeles físicos y se dibujan divididas por la escala de
// Windows; el puntero se multiplica por ella (HE-05-HU02-ET07, HE-05-HU03-CA06).

const seSuperponen = (a: WidgetRect, b: WidgetRect) =>
  a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;

interface Arrastre {
  widgetId: string;
  modo: 'mover' | 'redimensionar';
  inicioX: number;
  inicioY: number;
  rect: WidgetRect;
}

export interface EdicionProps {
  invocar?: Invoke;
  escuchar?: Escuchar;
}

export function Edicion({ invocar = invocarNucleo, escuchar = escucharNucleo }: EdicionProps) {
  const [estado, setEstado] = useState<{ monitor: Monitor; imagen: string | null; fondo: string } | null>(
    null,
  );
  const [widgets, setWidgets] = useState<WidgetRect[]>([]);
  // HE-05-HU02-ET04, HE-05-HU03-CA04: los widgets que se superponen mientras se mueve o se redimensiona.
  const [choques, setChoques] = useState<string[]>([]);
  const [salida, setSalida] = useState(false);
  // HE-15-HU04-CA08: aviso al recibir una distribución más reciente de otro computador con cambios sin guardar.
  const [avisoRemoto, setAvisoRemoto] = useState(false);
  // HE-05-HU04-ET06: el mensaje de un cambio que no se pudo aplicar; la pantalla de edición no se cierra.
  const [rechazo, setRechazo] = useState('');
  // PW-14: sin conexión se puede organizar, y se avisa.
  const [sinConexion, setSinConexion] = useState(false);
  const [choqueCerrado, setChoqueCerrado] = useState(false);
  const [guardando, setGuardando] = useState(false);
  useEffect(() => {
    let vigente = true;
    void invocar('sync_get_status', {}).then((r) => {
      if (vigente && r.ok) setSinConexion(r.value?.status === 'offline');
    });
    const dejar = escuchar('connectivity_changed', (carga) => setSinConexion(!carga.online));
    return () => {
      vigente = false;
      dejar();
    };
  }, [escuchar, invocar]);
  useEffect(
    () =>
      escuchar('layout_changed', (carga) => {
        if (carga.origin !== 'remote') return;
        void invocar('layout_edit_get_status', {}).then((r) => {
          if (r.ok && r.value.dirty) setAvisoRemoto(true);
        });
      }),
    [escuchar, invocar],
  );
  const arrastre = useRef<Arrastre | null>(null);
  // A-13 (AN-05): el widget que se arrastra sigue al puntero o al Núcleo sin transición.
  const [arrastrado, setArrastrado] = useState<string | null>(null);
  // A-14, A-15: si el Núcleo lo deja en otro sitio u otro tamaño después de soltarlo, se asienta desde donde estaba.
  const raiz = useRef<HTMLElement>(null);
  const porAsentar = useRef<{ desde: WidgetRect; hasta: WidgetRect } | null>(null);
  useLayoutEffect(() => {
    const pendiente = porAsentar.current;
    porAsentar.current = null;
    if (!pendiente || !estado) return;
    const el = Array.from(raiz.current?.querySelectorAll<HTMLElement>('[data-widget-id]') ?? []).find(
      (e) => e.dataset.widgetId === pendiente.hasta.widget_id,
    );
    const { monitor } = estado;
    if (el)
      asentar(el, aEscala(pendiente.desde, monitor, monitor), aEscala(pendiente.hasta, monitor, monitor));
  }, [estado, widgets]);

  useEffect(() => {
    let vigente = true;
    void (async () => {
      const r = await invocar('layer_get_initial_state', {});
      if (!r.ok || !vigente) return;
      const capa: LayerInitialState = r.value;
      const recurso = recursoDelFondo(capa.applied);
      let imagen: string | null = null;
      if (recurso) {
        const archivo = await invocar('asset_resolve', recurso);
        if (archivo.ok && archivo.value.state === 'ready') imagen = urlDeArchivo(archivo.value.url);
      }
      if (!vigente) return;
      setEstado({ monitor: monitorPrincipal(capa.monitors), imagen, fondo: capa.applied.colors.primary });
      setWidgets(capa.widgets.filter((w) => w.is_active));
    })();
    return () => {
      vigente = false;
    };
  }, [invocar]);

  // RD-83: si el Núcleo no puede cerrar la edición, se ve el motivo y la pantalla sigue abierta.
  const descartar = useCallback(async () => {
    const r = await invocar('layout_edit_cancel', {});
    if (!r.ok) {
      setSalida(false);
      setRechazo(textoDelError(r.error));
    }
  }, [invocar]);

  // HE-05-HU05: «Cancelar» o Esc. Con cambios, M-02; sin cambios, cierra sin mensaje (CA05, ET06; D-204).
  const cancelar = useCallback(async () => {
    const r = await invocar('layout_edit_get_status', {});
    if (r.ok && r.value.dirty) setSalida(true);
    else await descartar();
  }, [descartar, invocar]);

  useEffect(() => {
    const alTeclear = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !salida) void cancelar();
    };
    document.addEventListener('keydown', alTeclear);
    return () => document.removeEventListener('keydown', alTeclear);
  }, [cancelar, salida]);

  const empezar = (w: WidgetRect, modo: Arrastre['modo']) => (e: EventoDePuntero<HTMLElement>) => {
    e.stopPropagation();
    e.currentTarget.setPointerCapture?.(e.pointerId);
    setChoqueCerrado(false);
    arrastre.current = { widgetId: w.widget_id, modo, inicioX: e.clientX, inicioY: e.clientY, rect: w };
    setArrastrado(w.widget_id);
  };

  // Una sola petición al Núcleo a la vez: mientras espera, solo se guarda el último movimiento del puntero. Sin
  // esto cada `pointermove` hacía su propia llamada y se acumulaban (arrastre lento en las pruebas manuales, P23).
  const enVuelo = useRef(false);
  const siguiente = useRef<{ a: Arrastre; pedido: WidgetRect } | null>(null);
  // HE-05-HU04-ET05: la cola en curso; «Guardar» la espera para incluir el último cambio.
  const cola = useRef<Promise<void>>(Promise.resolve());

  const enviar = async () => {
    enVuelo.current = true;
    try {
      while (siguiente.current) {
        const { a, pedido } = siguiente.current;
        siguiente.current = null;
        const r =
          a.modo === 'mover'
            ? await invocar('layout_edit_move', { widget_id: a.widgetId, x: pedido.x, y: pedido.y })
            : await invocar('layout_edit_resize', {
                widget_id: a.widgetId,
                x: pedido.x,
                y: pedido.y,
                width: pedido.width,
                height: pedido.height,
              });
        if (!r.ok) {
          setRechazo(textoDelError(r.error));
          continue;
        }
        // Con un movimiento más nuevo esperando, el widget sigue al puntero; si no, queda donde lo dejó el Núcleo.
        if (!siguiente.current) {
          // Ya suelto, pasa de donde se pintó (lo pedido) a donde lo dejó el Núcleo con un asentamiento (AN-05).
          if (arrastre.current?.widgetId !== a.widgetId)
            porAsentar.current = { desde: pedido, hasta: r.value.rect };
          setWidgets((ws) => ws.map((w) => (w.widget_id === a.widgetId ? r.value.rect : w)));
        }
        setChoques(
          r.value.collided && arrastre.current
            ? [
                a.widgetId,
                ...widgets
                  .filter((o) => o.widget_id !== a.widgetId && seSuperponen(pedido, o))
                  .map((o) => o.widget_id),
              ]
            : [],
        );
      }
    } finally {
      enVuelo.current = false;
    }
  };

  const seguir = (e: EventoDePuntero<HTMLElement>) => {
    const a = arrastre.current;
    if (!a) return;
    // ET07: el puntero se mueve en píxeles de pantalla; el Núcleo trabaja en píxeles físicos.
    const escala = estado && estado.monitor.scale_factor > 0 ? estado.monitor.scale_factor : 1;
    const dx = Math.round((e.clientX - a.inicioX) * escala);
    const dy = Math.round((e.clientY - a.inicioY) * escala);
    const pedido: WidgetRect =
      a.modo === 'mover'
        ? { ...a.rect, x: a.rect.x + dx, y: a.rect.y + dy }
        : { ...a.rect, width: a.rect.width + dx, height: a.rect.height + dy };
    // El widget se mueve con el puntero sin esperar al Núcleo; las reglas (área visible, sin superponerse, mínimo
    // 100) las aplica la respuesta del Núcleo.
    setWidgets((ws) => ws.map((w) => (w.widget_id === a.widgetId ? pedido : w)));
    siguiente.current = { a, pedido };
    if (!enVuelo.current) cola.current = enviar();
  };

  // HE-05-HU04-ET05 (CA05): «Guardar» espera los movimientos y redimensionamientos en curso y guarda todos los
  // cambios hechos hasta ese momento. Si un cambio no se puede guardar, se muestra su mensaje y la pantalla de
  // edición sigue abierta (ET06).
  const guardar = async () => {
    arrastre.current = null;
    setArrastrado(null);
    setGuardando(true);
    await cola.current;
    const r = await invocar('layout_edit_save', {});
    setGuardando(false);
    if (!r.ok) setRechazo(textoDelError(r.error));
  };

  // Al soltar, el widget queda donde lo dejó el Núcleo: su última posición libre (HE-05-HU02-ET03).
  const soltar = () => {
    arrastre.current = null;
    setArrastrado(null);
    setChoques([]);
  };

  if (!estado) return null;
  const { monitor } = estado;
  return (
    <main
      ref={raiz}
      aria-label="Pantalla de edición"
      className="wg-edicion"
      data-testid="organizar"
      style={{
        position: 'fixed',
        inset: 0,
        background: estado.fondo,
        ...(estado.imagen
          ? {
              backgroundImage: `url("${estado.imagen}")`,
              backgroundSize: 'cover',
              backgroundPosition: 'center',
            }
          : {}),
      }}
      onPointerMove={seguir}
      onPointerUp={soltar}
    >
      <header className="wg-edicion__encabezado">
        <h1 data-testid="organizar-titulo">Organizar widgets</h1>
        <p data-testid="organizar-instruccion">{textos.INSTRUCCION_DE_EDICION}</p>
      </header>
      {/* PW-14: un aviso a la vez, arriba; el error manda sobre los demás. */}
      {rechazo ? (
        <p role="alert" className="wg-edicion__aviso wg-edicion__aviso--error" data-testid="organizar-aviso">
          {rechazo}
        </p>
      ) : choques.length > 0 && !choqueCerrado ? (
        <p role="status" className="wg-edicion__aviso wg-edicion__aviso--error" data-testid="organizar-aviso">
          {textos.WIDGETS_SUPERPUESTOS}
          <button type="button" onClick={() => setChoqueCerrado(true)}>
            Cerrar
          </button>
        </p>
      ) : avisoRemoto ? (
        <p role="status" className="wg-edicion__aviso" data-testid="organizar-aviso">
          {textos.PERSONALIZACION_REMOTA_CON_CAMBIOS}
        </p>
      ) : sinConexion ? (
        <p
          role="status"
          className="wg-edicion__aviso wg-edicion__aviso--advertencia"
          data-testid="organizar-aviso"
        >
          {textos.ORGANIZAR_SIN_CONEXION}
        </p>
      ) : null}
      {widgets.length === 0 && (
        <div className="wg-edicion__vacio" data-testid="organizar-vacio">
          <h2>{textos.SIN_WIDGETS_ACTIVOS}</h2>
          <p>{textos.SIN_WIDGETS_ACTIVOS_AYUDA}</p>
        </div>
      )}
      {/* PW-14 (S14): la barra flotante; «Listo» guarda y sale. */}
      <div
        className="wg-edicion__barra wg-fila"
        role="toolbar"
        aria-label="Barra de edición"
        data-testid="organizar-barra"
      >
        <Boton onClick={() => void cancelar()}>Cancelar</Boton>
        <Boton principal disabled={guardando} aria-busy={guardando} onClick={() => void guardar()}>
          Listo
        </Boton>
      </div>
      {widgets.map((w) => (
        // ET02, ET03: en su posición y tamaño reales, con el borde que indica que se puede mover y redimensionar.
        <section
          key={w.widget_id}
          aria-label={NOMBRE_DEL_WIDGET[w.type]}
          data-widget-id={w.widget_id}
          data-testid={`organizar-widget-${w.widget_id}`}
          className={[
            'wg-edicion__widget',
            choques.includes(w.widget_id) && 'wg-edicion__widget--choque',
            arrastrado === w.widget_id && 'wg-edicion__widget--arrastrando',
          ]
            .filter(Boolean)
            .join(' ')}
          style={{ position: 'absolute', ...aEscala(w, monitor, monitor) }}
          onPointerDown={empezar(w, 'mover')}
        >
          {NOMBRE_DEL_WIDGET[w.type]}
          {/* HE-05-HU03-ET01: se redimensiona desde la esquina inferior derecha. */}
          <span
            className="wg-edicion__esquina"
            aria-hidden="true"
            data-esquina={w.widget_id}
            onPointerDown={empezar(w, 'redimensionar')}
          />
        </section>
      ))}
      {salida && (
        // M-02 (HE-05-HU05-CA01, CA02; ET02). DUDA: HE-05-HU05 M-02 no define el título. Valor usado: «Salir».
        <Confirmacion
          titulo="Salir"
          texto={textos.SALIR_SIN_GUARDAR}
          opcionPrincipal="Salir sin guardar"
          opcionSalir="Seguir editando"
          destructiva
          // CA03: cada widget vuelve a su posición y tamaño anteriores y se abre la pantalla Widgets.
          alConfirmar={() => void descartar()}
          // CA04: se cierra el mensaje y se conservan los cambios.
          alCancelar={() => setSalida(false)}
        />
      )}
    </main>
  );
}
