import { useEffect, useState } from 'react';
import type { Invoke } from '@/types';
import textos from '@/types/messages.es.json';
import { useMensajeDeResultado } from '@/ui/MensajeResultado/MensajeResultado';
import { useNucleo } from '@/ventana_principal/VentanaPrincipal';

// Saludo del Planificador diario (docs/implementacion/SPEC_Marco_y_componentes_base.md MB-08; huella 204-622; pieza
// PL-01): «Hola, <alias>» y debajo la fecha larga. Sin alias dice «Hola»; si el perfil no se puede leer, además lo
// avisa una sola vez.

/** Los clientes del Núcleo que ya avisaron: uno por apertura de la ventana. DUDA: PL-01 «una vez por sesión». */
const yaAvisaron = new WeakSet<Invoke>();

/** El alias de la sesión (IPC-AUTH-12), o vacío mientras no se conozca. */
function useAlias(): string {
  const { invocar } = useNucleo();
  const mostrar = useMensajeDeResultado();
  const [alias, setAlias] = useState('');
  useEffect(() => {
    let vigente = true;
    void invocar('auth_get_session', {}).then((r) => {
      if (!vigente) return;
      if (r.ok && r.value.alias) {
        setAlias(r.value.alias);
        return;
      }
      // Una sesión vencida ya tiene su propio aviso (AC-10).
      if (!r.ok && r.error.code === 'session.expired') return;
      if (yaAvisaron.has(invocar)) return;
      yaAvisaron.add(invocar);
      mostrar(textos.PERFIL_NO_DISPONIBLE, 'info');
    });
    return () => {
      vigente = false;
    };
  }, [invocar, mostrar]);
  return alias;
}

export function Saludo({ fecha }: { fecha: string }) {
  const alias = useAlias();
  return (
    <div className="wg-planificador__saludo" data-testid="planificador-saludo">
      <p className="wg-planificador__hola" data-testid="saludo-titulo">
        {alias ? `Hola, ${alias}` : 'Hola'}
      </p>
      <h2 className="wg-planificador__fecha" data-testid="saludo-fecha">
        {fecha}
      </h2>
    </div>
  );
}
