import { useCallback, useEffect, useState } from 'react';
import { useEnvioUnico } from '@/reglas/envio';
import textos from '@/types/messages.es.json';
import { Boton } from '@/ui/Boton/Boton';
import { Interruptor } from '@/ui/Interruptor/Interruptor';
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

export function Settings() {
  const { invocar } = useNucleo();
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

  return (
    <main aria-label="Configuración" aria-busy={inicio === null && !sinLectura} className="wg-configuracion">
      {/* ET01 (HE-16-HU02): el interruptor «Inicio automático». docs/rediseno.md RD-41 (Figma 81:200, 81:201): el
          nombre a la izquierda y el interruptor a la derecha. */}
      <div className="wg-configuracion__fila wg-configuracion__inicio" data-testid="configuracion-inicio">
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
      <hr className="wg-configuracion__divisor" />
      {/* RD-41 (81:204, 81:205): la sección «Sesión» con «Cerrar sesión» a la derecha. */}
      <section className="wg-configuracion__fila" aria-labelledby="wg-configuracion-sesion">
        <h2 id="wg-configuracion-sesion" className="wg-configuracion__nombre">
          Sesión
        </h2>
        <CerrarSesion
          // CF-04: los fallos de cerrar sesión salen en el aviso de Error de la ventana (MB-06), no en la pantalla.
          alFallar={(mensaje) => mostrar(mensaje, 'error')}
          disparador={(abrir, enCurso) => (
            <Boton disabled={enCurso} onClick={abrir}>
              Cerrar sesión
            </Boton>
          )}
        />
      </section>
    </main>
  );
}
