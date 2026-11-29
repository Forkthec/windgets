import { useCallback, useEffect, useState } from 'react';
import type { Card, PlannerToday } from '@/types';
import textos from '@/types/messages.es.json';
import { Boton } from '@/ui/Boton/Boton';
import { IconoReloj } from '@/ui/Iconos/Iconos';
import { useNucleo } from '@/ventana_principal/VentanaPrincipal';

// «Próximas a vencer» del Planificador diario (docs/implementacion/SPEC_Planificador.md PL-01, S12; huella 204-622;
// pieza PL-01c): hasta 3 tarjetas pendientes (IPC-CARD-16, RD-98); cada fila abre su Detalle sin cambiar de pantalla.

/** RD-98: el tope del panel. */
const TOPE = 3;

export interface ProximasAVencerProps {
  /** El día leído: al cambiar (por ejemplo, tras completar una tarjeta) el panel se vuelve a leer. */
  dia: PlannerToday;
  alAbrir: (id: string) => void;
}

export function ProximasAVencer({ dia, alAbrir }: ProximasAVencerProps) {
  const { invocar, escuchar } = useNucleo();
  // `null`: aún no se ha leído; `'fallo'`: la lectura falló.
  const [tarjetas, setTarjetas] = useState<Card[] | 'fallo' | null>(null);

  const leer = useCallback(async () => {
    const r = await invocar('card_list_upcoming', { limit: TOPE });
    setTarjetas(r.ok ? r.value : 'fallo');
  }, [invocar]);

  useEffect(() => {
    void leer();
  }, [dia, leer]);
  useEffect(() => escuchar('cards_changed', () => void leer()), [escuchar, leer]);

  return (
    <section className="wg-proximas" aria-labelledby="wg-proximas-titulo" data-testid="planificador-proximas">
      <h3 id="wg-proximas-titulo" className="wg-proximas__titulo">
        Próximas a vencer
      </h3>
      {tarjetas === 'fallo' ? (
        <div className="wg-proximas__aviso">
          <p role="alert">{textos.PROXIMAS_NO_CARGAN}</p>
          <Boton onClick={() => void leer()}>Reintentar</Boton>
        </div>
      ) : tarjetas?.length === 0 ? (
        <p className="wg-proximas__aviso">{textos.PROXIMAS_VACIAS}</p>
      ) : (
        <ul className="wg-proximas__lista">
          {tarjetas?.map((t) => (
            <li key={t.id}>
              <button type="button" className="wg-proximas__fila" onClick={() => alAbrir(t.id)}>
                <span className="wg-proximas__nombre">{t.title}</span>
                <IconoReloj />
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
