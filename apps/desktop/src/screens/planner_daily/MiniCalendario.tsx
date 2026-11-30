import { useCallback, useEffect, useState } from 'react';
import { useAvisoDeLectura } from '@/ui/MensajeResultado/useAvisoDeLectura';
import type { CalendarMonthDay } from '@/types';
import { useNucleo } from '@/ventana_principal/VentanaPrincipal';
import { nombreDelMes, semanasDelMes } from '../calendar/mes';
import { fechaIso, fechaLarga, hoy } from '../tarjeta/fechas';

// Mini calendario del Planificador diario (docs/implementacion/SPEC_Planificador.md PL-01, S11; huella 204-622; pieza
// PL-01b): el mes actual, sin flechas. Elegir un día cambia el día que muestra el Planificador. Los estados de cada
// día salen de IPC-CARD-12 `calendar_get_month`.

/** Las columnas de la huella. */
const COLUMNAS = ['L', 'M', 'X', 'J', 'V', 'S', 'D'];

/** El resaltado de un día: vencidas, pendientes o, con tarjetas y ninguna de las dos, todas completadas. */
export function estadoDelDia(
  dia: CalendarMonthDay | undefined,
): 'vencida' | 'pendiente' | 'completada' | null {
  if (!dia) return null;
  if (dia.has_overdue) return 'vencida';
  if (dia.has_pending) return 'pendiente';
  return dia.preview.length + dia.extra_count > 0 && dia.pending_count === 0 ? 'completada' : null;
}

export interface MiniCalendarioProps {
  /** El día que se muestra, AAAA-MM-DD. */
  elegido: string;
  alElegir: (fecha: string) => void;
}

export function MiniCalendario({ elegido, alElegir }: MiniCalendarioProps) {
  const { invocar, escuchar } = useNucleo();
  const ahora = hoy();
  const anio = ahora.getFullYear();
  const mes = ahora.getMonth();
  const [dias, setDias] = useState<ReadonlyMap<string, CalendarMonthDay>>(new Map());

  const avisarLectura = useAvisoDeLectura();
  const leer = useCallback(async () => {
    const r = await invocar('calendar_get_month', { year: anio, month: mes + 1 });
    // Sin la lectura, el mes se ve sin resaltados y sus días se pueden elegir igual; el motivo se dice (ER-04).
    if (r.ok) setDias(new Map(r.value.days.map((d) => [d.date, d])));
    else avisarLectura(r.error);
  }, [anio, avisarLectura, invocar, mes]);

  useEffect(() => {
    void leer();
  }, [leer, elegido]);
  useEffect(() => {
    const dejarTarjetas = escuchar('cards_changed', () => void leer());
    const dejarDia = escuchar('day_changed', () => void leer());
    return () => {
      dejarTarjetas();
      dejarDia();
    };
  }, [escuchar, leer]);

  const hoyIso = fechaIso(ahora);
  return (
    <section className="wg-mini" aria-labelledby="wg-mini-titulo" data-testid="planificador-mini-calendario">
      <h3 id="wg-mini-titulo" className="wg-mini__titulo">
        {nombreDelMes(anio, mes)}
      </h3>
      <div className="wg-mini__rejilla">
        {/* Sin lectura propia: cada día ya se nombra con su fecha larga. */}
        {COLUMNAS.map((c) => (
          <span key={c} className="wg-mini__columna" aria-hidden="true">
            {c}
          </span>
        ))}
        {semanasDelMes(anio, mes)
          .flat()
          .map((numero, i) => {
            if (numero === null) return <span key={`hueco-${i}`} />;
            const fecha = fechaIso(new Date(anio, mes, numero));
            const estado = estadoDelDia(dias.get(fecha));
            return (
              <button
                key={fecha}
                type="button"
                className={[
                  'wg-mini__dia',
                  estado && `wg-mini__dia--${estado}`,
                  fecha === hoyIso && 'wg-mini__dia--hoy',
                ]
                  .filter(Boolean)
                  .join(' ')}
                aria-pressed={fecha === elegido}
                aria-label={fechaLarga(fecha)}
                onClick={() => alElegir(fecha)}
              >
                <span className="wg-mini__numero">{numero}</span>
              </button>
            );
          })}
      </div>
    </section>
  );
}
