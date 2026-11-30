import { useCallback, useEffect, useRef, useState } from 'react';
import type { CalendarDay } from '@/types';
import { Boton } from '@/ui/Boton/Boton';
import { EstadoVacio } from '@/ui/EstadoVacio/EstadoVacio';
import textos from '@/types/messages.es.json';
import { useNucleo } from '@/ventana_principal/VentanaPrincipal';
import { Esqueleto, useEsqueleto } from '@/ui/Esqueleto/Esqueleto';
import { fechaLarga } from '../tarjeta/fechas';
import { NOMBRE_DE_PRIORIDAD, NOMBRE_DE_TIPO } from '../tarjeta/nombres';
import { NombreEmergente } from '@/ui/NombreEmergente/NombreEmergente';

// P-CAL-02 Panel del día (Menú principal > Planificador > Calendario > Panel del día; HE-10-HU03). Subpantalla de
// la pantalla Calendario: la fecha del día, sus tarjetas (IPC-CARD-14) y las opciones «Nueva tarjeta» y
// «Cerrar» (ET02, ET03). El título de una tarjeta abre el Detalle de tarjeta sobre el Calendario y el panel sigue
// abierto al cerrarlo (ET05, ET06).

export interface PanelDelDiaProps {
  /** El día, AAAA-MM-DD. */
  fecha: string;
  alAbrirTarjeta: (id: string) => void;
  /** «Nueva tarjeta» lleva a HE-10-HU04 (ET07). */
  alNuevaTarjeta: (dia: CalendarDay) => void;
  alCerrar: () => void;
}

export function PanelDelDia({ fecha, alAbrirTarjeta, alNuevaTarjeta, alCerrar }: PanelDelDiaProps) {
  const { invocar, escuchar } = useNucleo();
  const [dia, setDia] = useState<CalendarDay | null>(null);

  // La última lectura falló (PL-04, parte 8): se ofrece «Reintentar».
  const [fallo, setFallo] = useState(false);

  const leer = useCallback(async () => {
    const r = await invocar('calendar_get_day', { date: fecha });
    if (r.ok) setDia(r.value);
    setFallo(!r.ok);
  }, [fecha, invocar]);
  // A-32: el esqueleto sale si la carga pasa de 200 ms.
  const cargando = dia === null && !fallo;
  const esqueleto = useEsqueleto(cargando);

  useEffect(() => {
    setDia(null);
    setFallo(false);
    void leer();
    return escuchar('cards_changed', () => void leer());
  }, [escuchar, leer]);

  // PL-04, parte 6: al abrirse, el foco entra al encabezado del panel.
  const titulo = useRef<HTMLHeadingElement>(null);
  useEffect(() => titulo.current?.focus(), [fecha]);

  return (
    <section
      className="wg-panel-del-dia"
      data-testid="panel-del-dia"
      aria-label="Panel del día"
      aria-busy={cargando}
    >
      {/* RD-78 (rediseno_final_prototipos.md §6.3): panel lateral derecho junto al calendario, con «×» arriba, la fecha
          y «+ Nueva tarjeta». */}
      <div className="wg-fila wg-panel-del-dia__cabecera" data-testid="panel-del-dia-encabezado">
        {/* ET02: la fecha del día. */}
        <h3 ref={titulo} tabIndex={-1}>
          {fechaLarga(fecha)}
        </h3>
        <NombreEmergente texto="Cerrar">
          <button
            type="button"
            className="wg-icono-boton wg-panel-del-dia__cerrar"
            aria-label="Cerrar"
            onClick={alCerrar}
          >
            ×
          </button>
        </NombreEmergente>
      </div>
      <div className="wg-fila">
        {/* HE-10-HU04-ET01, ET07: abre el Formulario de tarjeta; en un día pasado va deshabilitada con su texto. */}
        {/* docs/rediseno.md RD-53 (84:334): «Nueva tarjeta» es la acción principal. */}
        <Boton
          principal
          className="wg-boton--mas"
          data-testid="panel-del-dia-nueva"
          disabled={dia?.can_create === false}
          motivo={dia?.can_create === false ? textos.NO_CREAR_EN_DIAS_PASADOS : undefined}
          onClick={() => dia && alNuevaTarjeta(dia)}
        >
          Nueva tarjeta
        </Boton>
      </div>
      {!esqueleto && fallo && (
        <div className="wg-fila wg-calendario__aviso">
          <p role="alert">{textos.PANEL_DIA_NO_CARGA}</p>
          <Boton onClick={() => void leer()}>Reintentar</Boton>
        </div>
      )}
      {esqueleto && (
        <div data-testid="panel-del-dia-esqueleto">
          <Esqueleto />
        </div>
      )}
      {!esqueleto &&
        dia &&
        (dia.cards.length === 0 ? (
          // ET04: estado vacío (RT-04).
          <EstadoVacio texto="No tienes tarjetas para este día." />
        ) : (
          <ul
            className="wg-columna__tarjetas wg-panel-del-dia__lista"
            data-testid="panel-del-dia-lista"
            aria-label="Tarjetas del día"
          >
            {dia.cards.map((t) => (
              // ET03: tipo, título, prioridad y columna.
              <li key={t.id} className="wg-tarjeta wg-fila" data-testid={`panel-del-dia-fila-${t.id}`}>
                <span>{NOMBRE_DE_TIPO[t.type]}</span>
                <button type="button" className="wg-tarjeta__titulo" onClick={() => alAbrirTarjeta(t.id)}>
                  {t.title}
                </button>
                {t.priority && <span>{NOMBRE_DE_PRIORIDAD[t.priority]}</span>}
                <span>{t.column_name}</span>
              </li>
            ))}
          </ul>
        ))}
    </section>
  );
}
