import { IconoDeWidget } from './IconoDeWidget';
import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { escucharResultadoDeLaEdicion } from '@/ipc/resultadoDeLaEdicion';
import { ContextoDePanelCompacto, useRuta } from '@/reglas/ruta';
import type { WidgetItem } from '@/types';
import textos from '@/types/messages.es.json';
import { Aviso } from '@/ui/Aviso/Aviso';
import { Boton } from '@/ui/Boton/Boton';
import { Confirmacion } from '@/ui/Confirmacion/Confirmacion';
import { Esqueleto, useEsqueleto } from '@/ui/Esqueleto/Esqueleto';
import {
  IconoEngranaje,
  IconoLapiz,
  IconoMas,
  IconoOrganizar,
  IconoPapelera,
  IconoRegresar,
} from '@/ui/Iconos/Iconos';
import { Interruptor } from '@/ui/Interruptor/Interruptor';
import { useMensajeDeResultado, useMostrarError } from '@/ui/MensajeResultado/MensajeResultado';
import { useNucleo } from '@/ventana_principal/VentanaPrincipal';
import { AgregarWidget } from './AgregarWidget';
import { AjustesDeWidget } from './AjustesDeWidget';
import { FormularioDeWidget } from './FormularioDeWidget';
import './widgets.css';
import { NombreEmergente } from '@/ui/NombreEmergente/NombreEmergente';

// P-WID-01 Widgets (Menú principal > Personalización > Widgets; HE-04-HU01). La lista sale del Núcleo ya en
// orden: primero los widgets por defecto y luego los agregados (IPC-WID-01 widget_list). «Organizar widgets»
// abre la pantalla de edición con HE-05-HU01; «Eliminar» actúa con HE-04-HU13 y «Configurar» con HE-04-HU12
// (P21) (docs/DUDAS.md).

/** El tipo que muestra la lista (HE-04-HU01-ET03): «Por defecto», «Externo» (Clima y Noticias) o «Local». */
export function tipoDeWidget(widget: WidgetItem): string {
  if (widget.is_default) return 'Por defecto';
  return widget.type === 'weather' || widget.type === 'news' ? 'Externo' : 'Local';
}

/**
 * docs/rediseno.md RD-35: la línea debajo del nombre (81:115 «Widget por defecto», 81:127 «Un paso a la vez.»): en
 * los widgets por defecto, «Widget por defecto»; en los demás, el dato que los distingue o, si no tienen, su tipo.
 */
export function descripcionDeWidget(widget: WidgetItem): string {
  if (widget.is_default) return 'Widget por defecto';
  return widget.distinguishing_value || tipoDeWidget(widget);
}

/** PW-13: las distribuciones predefinidas, en este orden. */
const DISTRIBUCIONES = [
  ['original', 'Original'],
  ['reloj-derecha', 'Reloj a la derecha'],
  ['kanban-centrado', 'Kanban centrado'],
] as const;

export interface WidgetsProps {
  /** PW-01: dentro del paso 4 de Personalización, que ya es el `main` de la ventana. */
  incrustado?: boolean;
  /** RD-204 (203:6607): «Forma de los widgets ›» es una fila de la lista que abre su propia vista. */
  forma?: { valor: string; contenido: ReactNode };
}

type VistaDelPanel = 'lista' | 'forma' | 'distribucion';

export function Widgets({ incrustado = false, forma }: WidgetsProps = {}) {
  const Raiz = incrustado ? 'div' : 'main';
  const { invocar, escuchar } = useNucleo();
  const mostrarResultado = useMensajeDeResultado();
  const mostrarError = useMostrarError();
  const [widgets, setWidgets] = useState<WidgetItem[] | null>(null);
  // rediseno_final_backend.md §3.2 y §3.6-7: si la lista no se puede leer, la pantalla lo dice (RT-04, RD-24); antes
  // quedaba vacía y en silencio.
  const [errorAlLeer, setErrorAlLeer] = useState<string | null>(null);
  // HE-04-HU13: el widget del mensaje de confirmación M-07.
  const [porEliminar, setPorEliminar] = useState<WidgetItem | null>(null);
  // HE-04-HU12: el widget que se está configurando (Formulario de widget).
  const [porConfigurar, setPorConfigurar] = useState<WidgetItem | null>(null);
  // PW-12: el widget cuya apariencia y formato se están ajustando.
  const [porAjustar, setPorAjustar] = useState<WidgetItem | null>(null);
  const [vista, setVista] = useState<VistaDelPanel>('lista');
  // T-064: «Agregar widget» abre la subpantalla Agregar widget (HE-04-HU04-CA01).
  const ruta = useRuta<'widgets' | 'agregar'>('widgets');

  const leer = useCallback(async () => {
    const r = await invocar('widget_list', {});
    if (r.ok) {
      setWidgets(r.value);
      setErrorAlLeer(null);
    } else {
      setErrorAlLeer(textos.WIDGETS_NO_CARGAN);
    }
  }, [invocar]);

  // HE-04-HU02: alterna el widget entre activo e inactivo; el Núcleo lo refleja en el escritorio (EV-12) y la
  // lista vuelve a leer, también si el widget ya no existe (`widget.not_found`).
  const alternar = useCallback(
    async (widget: WidgetItem, activo: boolean) => {
      const r = await invocar('widget_set_active', { widget_id: widget.widget_id, active: activo });
      if (!r.ok) mostrarError(r.error);
      await leer();
    },
    [invocar, leer, mostrarError],
  );

  // HE-04-HU13-CA01, CA04, CA05: lo quita de la cuenta y de todos los temas, con «Widget eliminado.».
  const eliminar = async (widget: WidgetItem) => {
    setPorEliminar(null);
    const r = await invocar('widget_delete', { widget_id: widget.widget_id });
    if (r.ok) mostrarResultado(r.result_message?.message ?? '');
    else mostrarError(r.error);
    await leer();
  };

  const distribuir = async (preset: string) => {
    const r = await invocar('layout_preset_apply', { preset });
    if (r.ok) mostrarResultado(textos.CAMBIOS_GUARDADOS);
    else mostrarError(r.error);
  };

  useEffect(() => {
    void leer();
    // EV-12: al activar, desactivar, agregar, configurar o eliminar un widget la lista vuelve a leer.
    const dejarWidgets = escuchar('widgets_changed', () => void leer());
    // HE-04-HU09-ET07: al pausar o reanudar una animación por alto consumo de recursos (EV-21).
    const dejarPausa = escuchar('animation_pause_changed', () => void leer());
    return () => {
      dejarWidgets();
      dejarPausa();
    };
  }, [escuchar, leer]);

  // HE-05-HU04, HU05: al cerrar la pantalla de edición, el Núcleo vuelve a esta pantalla con «Cambios guardados.»
  // o «No se guardaron cambios.» (sin cambios, sin mensaje).
  useEffect(
    () =>
      escucharResultadoDeLaEdicion((mensaje) => {
        mostrarResultado(mensaje.message);
        void leer();
      }),
    [leer, mostrarResultado],
  );

  // HE-05-HU01-ET05: la pantalla de edición la abre el Núcleo; si no puede, se ve el motivo (RD-83).
  const editarEscritorio = async () => {
    const r = await invocar('layout_edit_open', {});
    if (!r.ok) mostrarError(r.error);
  };

  const esqueleto = useEsqueleto(widgets === null && errorAlLeer === null);

  if (ruta.actual === 'agregar')
    return (
      <ContextoDePanelCompacto.Provider value={incrustado}>
        <AgregarWidget alRegresar={ruta.regresar} />
      </ContextoDePanelCompacto.Provider>
    );

  // RD-204: las dos filas del final abren su vista, con una flecha para volver (203:10717, 223:15683).
  if (vista === 'forma' && forma)
    return (
      <section aria-label="Forma de los widgets" className="wg-widgets-panel wg-widgets-panel--vista">
        <div className="wg-widgets-panel__titulo">
          <Boton variante="icono" aria-label="Volver" onClick={() => setVista('lista')}>
            <IconoRegresar />
          </Boton>
          <h2 className="wg-widgets-panel__nombre">Forma de los widgets</h2>
        </div>
        {forma.contenido}
      </section>
    );
  if (vista === 'distribucion')
    return (
      <section
        aria-label="Distribución predefinida"
        className="wg-widgets-panel wg-widgets-panel--vista"
        data-testid="widgets-distribucion"
      >
        <div className="wg-widgets-panel__titulo">
          <Boton variante="icono" aria-label="Volver" onClick={() => setVista('lista')}>
            <IconoRegresar />
          </Boton>
          <h2 className="wg-widgets-panel__nombre">Distribución predefinida</h2>
        </div>
        <div className="wg-widgets-panel__distribuciones" role="group" aria-label="Distribución predefinida">
          {DISTRIBUCIONES.map(([preset, nombre]) => (
            <Boton
              key={preset}
              data-testid={`distribucion-${preset}`}
              onClick={() => void distribuir(preset)}
            >
              {nombre}
            </Boton>
          ))}
        </div>
      </section>
    );

  return (
    <Raiz
      className="wg-widgets-panel"
      aria-label="Widgets"
      aria-busy={widgets === null}
      data-testid="widgets-panel"
    >
      {/* PW-10 (203:6607): el título con «Organizar widgets» y «Agregar widget» como botones de ícono. */}
      <div className="wg-widgets-panel__titulo">
        <h2 className="wg-widgets-panel__nombre">Widgets del tema</h2>
        {/* HE-05-HU01-ET05: oculta esta ventana y abre la pantalla de edición (IPC-LAY-01). */}
        <NombreEmergente texto="Organizar widgets">
          <Boton variante="icono" data-testid="widgets-organizar" onClick={() => void editarEscritorio()}>
            <IconoOrganizar />
          </Boton>
        </NombreEmergente>
        <NombreEmergente texto="Agregar widget">
          <Boton variante="icono" data-testid="widgets-agregar" onClick={() => ruta.avanzar('agregar')}>
            <IconoMas />
          </Boton>
        </NombreEmergente>
      </div>
      {/* G1j: sin la lista, el motivo y «Reintentar» (D10). */}
      {errorAlLeer && (
        <div className="wg-widgets-panel__error" data-testid="widgets-error-carga">
          <Aviso texto={errorAlLeer} />
          <Boton onClick={() => void leer()}>Reintentar</Boton>
        </div>
      )}
      {esqueleto && <Esqueleto />}
      {!esqueleto && widgets && (
        <ul className="wg-lista wg-lista-widgets" aria-label="Lista de widgets">
          {widgets.map((w) => (
            // HE-04-HU01-ET03: nombre, dato que lo distingue, interruptor y las opciones que aplican.
            <li
              key={w.widget_id}
              className="wg-lista__elemento wg-lista-widgets__fila"
              data-testid={`widget-fila-${w.widget_id}`}
            >
              <IconoDeWidget tipo={w.type} />
              <span className="wg-lista__nombre">{w.display_name}</span>
              <span className="wg-lista-widgets__descripcion">
                {descripcionDeWidget(w)}
                {w.paused_by_load && (
                  <>
                    {' · '}
                    <span>{textos.ANIMACION_EN_PAUSA}</span>
                  </>
                )}
              </span>
              <span className="wg-lista-widgets__estado">
                <Interruptor
                  etiqueta={w.is_active ? 'Activo' : 'Inactivo'}
                  activo={w.is_active}
                  alCambiar={(activo) => void alternar(w, activo)}
                />
              </span>
              {/* PW-12: apariencia, transparencia, tamaño del texto y formato, en todos los widgets. */}
              <NombreEmergente texto="Apariencia">
                <Boton
                  variante="icono"
                  className="wg-lista-widgets__apariencia"
                  onClick={() => setPorAjustar(w)}
                >
                  <IconoEngranaje />
                </Boton>
              </NombreEmergente>
              {w.can_configure && (
                <NombreEmergente texto="Configurar">
                  <Boton
                    variante="icono"
                    className="wg-lista-widgets__configurar"
                    onClick={() => setPorConfigurar(w)}
                  >
                    <IconoLapiz />
                  </Boton>
                </NombreEmergente>
              )}
              {/* HE-04-HU13-ET04: en los widgets por defecto, deshabilitada con su motivo (RT-04); RD-35: el motivo
                  va al pasar el mouse y como descripción accesible. */}
              <NombreEmergente texto={w.can_delete ? 'Eliminar' : textos.WIDGET_POR_DEFECTO_NO_ELIMINABLE}>
                <button
                  type="button"
                  className="wg-boton wg-boton--icono wg-lista-widgets__eliminar"
                  aria-label="Eliminar"
                  disabled={!w.can_delete}
                  aria-describedby={w.can_delete ? undefined : `${w.widget_id}-motivo`}
                  onClick={() => setPorEliminar(w)}
                >
                  <IconoPapelera />
                </button>
              </NombreEmergente>
              {!w.can_delete && (
                <span id={`${w.widget_id}-motivo`} className="wg-oculto">
                  {textos.WIDGET_POR_DEFECTO_NO_ELIMINABLE}
                </span>
              )}
            </li>
          ))}
        </ul>
      )}
      {/* RD-204 (203:6607): «Forma de los widgets ›» y «Distribución predefinida ›», dos filas que abren su vista. */}
      {!esqueleto && (
        <div className="wg-widgets-panel__filas">
          {forma && (
            <button type="button" className="wg-widgets-panel__enlace" onClick={() => setVista('forma')}>
              <span>Forma de los widgets</span>
              <span className="wg-widgets-panel__valor">{`${forma.valor} ›`}</span>
            </button>
          )}
          <button type="button" className="wg-widgets-panel__enlace" onClick={() => setVista('distribucion')}>
            <span>Distribución predefinida</span>
            <span className="wg-widgets-panel__valor">›</span>
          </button>
        </div>
      )}
      {porAjustar && <AjustesDeWidget widget={porAjustar} alCerrar={() => setPorAjustar(null)} />}
      {porConfigurar && (
        <FormularioDeWidget
          widget={porConfigurar}
          alGuardar={() => {
            setPorConfigurar(null);
            void leer();
          }}
          alCancelar={() => setPorConfigurar(null)}
          alDesaparecer={(error) => {
            // RD-92: cierra el formulario, dice por qué y vuelve a leer la lista.
            setPorConfigurar(null);
            mostrarError(error);
            void leer();
          }}
        />
      )}
      {porEliminar && (
        // M-07 (HE-04-HU13-CA06, ET01). DUDA: HE-04-HU13 M-07 no define el título. Valor usado: «Eliminar», como M-08.
        <Confirmacion
          titulo="Eliminar widget"
          destructiva
          texto={textos.CONFIRMAR_ELIMINAR_WIDGET.replace('<nombre del widget>', porEliminar.display_name)}
          opcionPrincipal="Eliminar widget"
          alConfirmar={() => void eliminar(porEliminar)}
          // CA03, ET07: se cierra sin cambios.
          alCancelar={() => setPorEliminar(null)}
        />
      )}
    </Raiz>
  );
}
