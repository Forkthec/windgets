import type { Label, WindiProposal } from '@/types';
import textos from '@/types/messages.es.json';
import { Boton } from '@/ui/Boton/Boton';
import { fechaVisible } from '../tarjeta/fechas';

// HE-14-HU05-ET01: el nombre de cada dato que cambia y cómo se muestra su valor.
const DATOS: Record<string, string> = {
  type: 'Tipo',
  title: 'Título',
  due_date: 'Fecha límite',
  description: 'Descripción',
  priority: 'Prioridad',
  label_ids: 'Etiquetas',
  time_block: 'Bloque horario',
};
// HE-14-HU04-ET10: los datos de una tarjeta nueva, en este orden (el título va arriba).
const DATOS_DE_CREACION = ['type', 'due_date', 'priority', 'label_ids', 'description', 'time_block'];
// HE-14-HU05-ET12: cómo se lee un dato que se quita.
const SIN_VALOR: Record<string, string> = {
  priority: 'Sin prioridad',
  description: 'Sin descripción',
  time_block: 'Sin bloque horario',
  label_ids: 'Sin etiquetas',
};
const VALORES: Record<string, string> = {
  task: 'Tarea',
  reminder: 'Recordatorio',
  event: 'Evento',
  high: 'Alta',
  medium: 'Media',
  low: 'Baja',
};

const hora = (h: number) => `${String(h).padStart(2, '0')}:00`;

/**
 * El bloque horario «10:00 – 11:00», con « del DD/MM/AAAA» cuando es el valor nuevo (HE-14-HU04-CA10; HE-14-HU05-CA11,
 * CA12). DUDA: CA12 muestra el valor actual sin la fecha (docs/DUDAS.md).
 */
export function bloqueVisible(valor: unknown, conFecha: boolean): string | null {
  if (typeof valor !== 'object' || valor === null) return null;
  const { date, start_hour } = valor as { date?: unknown; start_hour?: unknown };
  if (typeof date !== 'string' || typeof start_hour !== 'number') return null;
  const texto = `${hora(start_hour)} – ${hora((start_hour + 1) % 24)}`;
  return conFecha ? `${texto} del ${fechaVisible(date)}` : texto;
}

/** Un valor de la tarjeta como se lee en la propuesta; las etiquetas por su nombre (HE-14-HU05-ET11). */
function valorVisible(dato: string, valor: unknown, etiquetas: Label[] | null, nuevo: boolean): string {
  const vacio =
    valor === null || valor === undefined || valor === '' || (Array.isArray(valor) && !valor.length);
  if (vacio) return SIN_VALOR[dato] ?? 'Sin valor';
  if (dato === 'due_date' && typeof valor === 'string') return fechaVisible(valor);
  if (dato === 'time_block') return bloqueVisible(valor, nuevo) ?? 'Sin bloque horario';
  if (Array.isArray(valor)) {
    // WI-04: sin la lista de etiquetas no se muestran sus ids.
    if (etiquetas === null) return textos.WINDI_ETIQUETAS_NO_DISPONIBLES;
    return valor.map((id) => etiquetas.find((e) => e.id === id)?.name ?? String(id)).join(', ');
  }
  if (typeof valor === 'string') return VALORES[valor] ?? valor;
  return String(valor);
}

// Una propuesta de Windi en el chat (HE-14-HU03): lo que se va a cambiar y las opciones «Confirmar» y «Rechazar»
// (ET02). Una propuesta «Descartada» no las muestra (WI-05, decisión E6); sin conexión quedan deshabilitadas (ET07).
// DUDA: HE-14-HU03 solo «Descartada» tiene texto; una propuesta confirmada o rechazada no muestra estado. Valor
// usado: sus opciones quedan deshabilitadas (docs/DUDAS.md).

export interface PropuestaProps {
  propuesta: WindiProposal;
  /** Si se puede confirmar o rechazar: hay conexión y no se está esperando otra respuesta. */
  habilitada: boolean;
  alConfirmar: () => void;
  alRechazar: () => void;
  /** Las etiquetas del usuario, para mostrarlas por su nombre (HE-14-HU05-ET11). */
  /** `null` si no se pudieron leer. */
  etiquetas?: Label[] | null;
}

export function Propuesta({
  propuesta,
  habilitada,
  alConfirmar,
  alRechazar,
  etiquetas = [],
}: PropuestaProps) {
  const activa = propuesta.state === 'active';
  return (
    // docs/rediseno.md RD-36 (Figma 76:43 «Propuesta de movimiento»): «PROPUESTA», el título de la tarjeta y los datos.
    <section className="wg-windi__propuesta" aria-label="Propuesta" data-testid="windi-propuesta">
      <p className="wg-windi__propuesta-etiqueta" aria-hidden="true">
        PROPUESTA
      </p>
      {propuesta.state === 'discarded' && (
        <p className="wg-indicador" data-testid="windi-propuesta-descartada">
          Descartada
        </p>
      )}
      <ul className="wg-windi__propuesta-tarjetas">
        {propuesta.items.map((item, i) => (
          <li key={item.card_id ?? `nueva-${i}`}>
            {propuesta.action === 'create_label' && item.changes ? (
              // WI-08 (2171:2200): la etiqueta nueva como chip, con su punto del color del catálogo (D3).
              <p className="wg-windi__chip" data-testid="windi-etiqueta-chip">
                <span
                  className="wg-muestra-color"
                  aria-hidden="true"
                  style={{ background: String((item.changes as Record<string, unknown>).hex ?? '') }}
                />
                <span>{item.title}</span>
              </p>
            ) : (
              <p className="wg-windi__propuesta-titulo" data-testid="windi-propuesta-titulo">
                {item.title}
              </p>
            )}
            {propuesta.action === 'edit' && item.changes && (
              <ul aria-label="Cambios">
                {Object.entries(item.changes).map(([dato, nuevo]) => (
                  <li key={dato}>
                    {`${DATOS[dato] ?? dato}: ${valorVisible(dato, (item.current as Record<string, unknown> | null)?.[dato], etiquetas, false)} → ${valorVisible(dato, nuevo, etiquetas, true)}`}
                  </li>
                ))}
              </ul>
            )}
            {propuesta.action === 'create' && item.changes && (
              // HE-14-HU04-ET10: el tipo, la fecha límite, la prioridad, las etiquetas, la descripción y el bloque
              // horario de cada tarjeta, si los tiene.
              <ul aria-label="Datos">
                {DATOS_DE_CREACION.map((dato) => {
                  const valor = (item.changes as Record<string, unknown>)[dato];
                  const vacio =
                    valor === null ||
                    valor === undefined ||
                    valor === '' ||
                    (Array.isArray(valor) && !valor.length);
                  if (vacio && dato !== 'type') return null;
                  return (
                    <li
                      key={dato}
                    >{`${DATOS[dato] ?? dato}: ${valorVisible(dato, valor ?? 'task', etiquetas, true)}`}</li>
                  );
                })}
              </ul>
            )}
            {propuesta.action === 'create_label' && item.changes && (
              // HE-14-HU10-CA01 (P29): el color de cada etiqueta nueva, con su muestra.
              <p data-testid="windi-propuesta-color">
                {`Color: ${String((item.changes as Record<string, unknown>).color_name ?? '')}`}
              </p>
            )}
            {propuesta.action === 'move' && item.changes && (
              // RD-36 (76:46, 76:47): «Columna» y, a su lado, la columna actual → la nueva.
              <p className="wg-windi__dato">
                <span className="wg-windi__dato-nombre">Columna</span>
                <span className="wg-windi__dato-valor">{`${String((item.changes as Record<string, unknown>).from_column)} → ${String((item.changes as Record<string, unknown>).to_column)}`}</span>
              </p>
            )}
          </li>
        ))}
      </ul>
      {propuesta.action === 'delete' && propuesta.items.length > 1 && (
        // DUDA: HE-14-HU07 la cantidad (ET02) no tiene texto literal.
        <p>{`${propuesta.items.length} tarjetas`}</p>
      )}
      {propuesta.warnings.map((w) => (
        <p key={w} className="wg-motivo" data-testid="windi-propuesta-aviso">
          {w}
        </p>
      ))}
      {propuesta.state !== 'discarded' && (
        <div className="wg-fila wg-windi__propuesta-acciones">
          <Boton
            principal
            data-testid="windi-propuesta-confirmar"
            disabled={!activa || !habilitada}
            onClick={alConfirmar}
          >
            Confirmar
          </Boton>
          <Boton
            data-testid="windi-propuesta-rechazar"
            disabled={!activa || !habilitada}
            onClick={alRechazar}
          >
            Rechazar
          </Boton>
        </div>
      )}
    </section>
  );
}
