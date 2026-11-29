import { useCallback, useEffect, useState } from 'react';
import { useEnvioUnico } from '@/reglas/envio';
import type { PreferenceAppDensity } from '@/types';
import textos from '@/types/messages.es.json';
import { Boton } from '@/ui/Boton/Boton';
import { Interruptor } from '@/ui/Interruptor/Interruptor';
import { Segmentado, type OpcionSegmentada } from '@/ui/Segmentado/Segmentado';
import { useMensajeDeResultado } from '@/ui/MensajeResultado/MensajeResultado';
import { useNucleo } from '@/ventana_principal/VentanaPrincipal';
import { CerrarSesion } from './CerrarSesion';
import './configuracion.css';

// P-CFG-01 Configuración (Menú principal > Configuración).
// - HE-16-HU02 (inicio automático): el interruptor muestra siempre el estado que tiene Windows (ET06) y al
//   alternarlo muestra el resultado o el aviso de CA05.
// - HE-16-HU03 (cerrar sesión): el botón «Cerrar sesión» abre M-11 o, con cambios sin sincronizar, M-12 (ET01, ET02,
//   ET05).
// - HE-16-HU01 (indicador de sincronización): es el de la ventana principal, junto al menú (D-203).
// - CF-02 (densidad, RD-132): «Compacta» o «Cómoda», de la cuenta y sincronizada (IPC-DESK-12/13, EV-26).

const OPCIONES_DE_DENSIDAD: ReadonlyArray<OpcionSegmentada<PreferenceAppDensity>> = [
  { valor: 'compact', texto: 'Compacta', testId: 'configuracion-densidad-compacta' },
  { valor: 'comfortable', texto: 'Cómoda', testId: 'configuracion-densidad-comoda' },
];

export function Settings() {
  const { invocar, escuchar } = useNucleo();
  const mostrar = useMensajeDeResultado();
  const [inicio, setInicio] = useState<boolean | null>(null);

  // IPC-DESK-10: el estado real de Windows, al abrir la pantalla (CA03). El Núcleo no declara errores, pero el
  // transporte puede fallar (CF-03, ruta R06): sale el aviso de Error con su propio texto, la pantalla deja de esperar y
  // no se muestra un estado inventado.
  const [sinLectura, setSinLectura] = useState(false);
  const leerInicio = useCallback(async () => {
    const r = await invocar('autostart_get', {});
    if (r.ok) {
      setSinLectura(false);
      setInicio(r.value.enabled);
      return;
    }
    setSinLectura(true);
    mostrar(textos.NO_PUDIMOS_LEER_EL_INICIO_AUTOMATICO, 'error');
  }, [invocar, mostrar]);
  // Al volver a la ventana se lee de nuevo: la persona pudo cambiarlo en las aplicaciones de arranque de Windows.
  useEffect(() => {
    void leerInicio();
    const alVolver = () => void leerInicio();
    window.addEventListener('focus', alVolver);
    return () => window.removeEventListener('focus', alVolver);
  }, [leerInicio]);

  // IPC-DESK-11: guarda la preferencia en Windows (ET03). Si falla, el interruptor vuelve al estado que tiene Windows y
  // sale el aviso de Error de CA05 (ET09). CF-03: el texto es el de la acción (`autostart.failed`,
  // `INICIO_AUTOMATICO_FALLIDO` en G1l) también si lo que falla es el transporte, nunca el genérico.
  const alternarInicio = useCallback(
    async (enabled: boolean) => {
      const r = await invocar('autostart_set', { enabled });
      if (r.ok) {
        setInicio(r.value.enabled);
        if (r.result_message) mostrar(r.result_message.message);
        return;
      }
      mostrar(textos.NO_PUDIMOS_CAMBIAR_EL_INICIO_AUTOMATICO, 'error');
      await leerInicio();
    },
    [invocar, leerInicio, mostrar],
  );
  const cambiarInicio = useEnvioUnico(alternarInicio);

  // CF-02 (CA-D1, CA-D3): la densidad guardada de la cuenta; EV-26 la trae si cambia en otro lado.
  const [densidad, setDensidad] = useState<PreferenceAppDensity | null>(null);
  useEffect(() => {
    let vigente = true;
    void invocar('preference_get', {}).then((r) => {
      if (!vigente) return;
      if (r.ok) setDensidad(r.value.app_density);
      // DUDA: CF-02 la lectura fallida no está definida: no se inventa una densidad y sale el aviso de G1h.
      else if (r.error.code !== 'session.expired') mostrar(textos.SERVICIO_NO_DISPONIBLE, 'error');
    });
    const dejar = escuchar('preference_changed', (carga) => setDensidad(carga.app_density));
    return () => {
      vigente = false;
      dejar();
    };
  }, [escuchar, invocar, mostrar]);
  // CA-D2, CA-D4 y CA-D5: guarda solo la densidad. Mientras guarda, el selector se deshabilita (E3); si falla, vuelve a
  // la opción anterior y sale el aviso de Error de G1h.
  const guardarDensidad = useCallback(
    async (nueva: PreferenceAppDensity) => {
      const anterior = densidad;
      if (anterior === null || nueva === anterior) return;
      setDensidad(nueva);
      const r = await invocar('preference_set', { app_density: nueva });
      if (r.ok) return;
      setDensidad(anterior);
      if (r.error.code !== 'session.expired') mostrar(textos.SERVICIO_NO_DISPONIBLE, 'error');
    },
    [densidad, invocar, mostrar],
  );
  const cambiarDensidad = useEnvioUnico(guardarDensidad);

  return (
    // CF-01 (RD-133; Figma 204:3109 y 204:3159): la tarjeta «Preferencias de la cuenta» de 842 × 326 con tres filas,
    // cada control anclado a 20 px del borde derecho. La miga y el título son los del marco (MB-03).
    <main
      aria-label="Configuración"
      aria-busy={inicio === null && !sinLectura}
      className="wg-configuracion"
      data-testid="configuracion-pantalla"
    >
      <section
        aria-label="Preferencias de la cuenta"
        className="wg-configuracion__tarjeta"
        data-testid="configuracion-tarjeta"
      >
        {/* CF-02 (RD-132): «Densidad» con su descripción y el selector segmentado de MB-14. */}
        <div
          className="wg-configuracion__fila wg-configuracion__densidad"
          data-testid="configuracion-fila-densidad"
        >
          <span className="wg-configuracion__textos">
            <span className="wg-configuracion__nombre" aria-hidden="true">
              Densidad
            </span>
            <span className="wg-configuracion__descripcion">
              Cambia el espacio entre filas, no el tamaño de letra.
            </span>
          </span>
          {densidad !== null && (
            <Segmentado
              etiqueta="Densidad"
              etiquetaOculta
              testId="configuracion-densidad"
              opciones={OPCIONES_DE_DENSIDAD}
              valor={densidad}
              deshabilitado={cambiarDensidad.enCurso}
              alCambiar={(valor) => void cambiarDensidad.ejecutar(valor)}
            />
          )}
        </div>
        {/* ET01 (HE-16-HU02) y CF-03: «Inicio automático» con su descripción y el interruptor de MB-13. */}
        <div
          className="wg-configuracion__fila wg-configuracion__inicio"
          data-testid="configuracion-fila-inicio"
        >
          {inicio !== null && (
            <Interruptor
              etiqueta="Inicio automático"
              descripcion="Abrir Windgets al iniciar Windows"
              testId="configuracion-inicio-interruptor"
              activo={inicio}
              deshabilitado={cambiarInicio.enCurso}
              alCambiar={(activo) => void cambiarInicio.ejecutar(activo)}
            />
          )}
        </div>
        {/* HE-16-HU03 y CF-04: «Sesión» con «Cerrar sesión» (MB-10 Secundario). */}
        <section
          className="wg-configuracion__fila wg-configuracion__sesion"
          aria-labelledby="wg-configuracion-sesion"
          data-testid="configuracion-fila-sesion"
        >
          <h2 id="wg-configuracion-sesion" className="wg-configuracion__nombre">
            Sesión
          </h2>
          <CerrarSesion
            // CF-04: los fallos de cerrar sesión salen en el aviso de Error de la ventana (MB-06), no en la pantalla.
            alFallar={(mensaje) => mostrar(mensaje, 'error')}
            disparador={(abrir, enCurso) => (
              <Boton disabled={enCurso} onClick={abrir} data-testid="configuracion-cerrar-sesion">
                Cerrar sesión
              </Boton>
            )}
          />
        </section>
      </section>
    </main>
  );
}
