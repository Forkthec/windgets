import { useEffect, useState } from 'react';
import type { CardDetail } from '@/types';
import { Boton } from '@/ui/Boton/Boton';
import { IconoPapelera } from '@/ui/Iconos/Iconos';
import { NombreEmergente } from '@/ui/NombreEmergente/NombreEmergente';
import { VentanaEmergente } from '@/ui/VentanaEmergente/VentanaEmergente';
import { useNucleo } from '@/ventana_principal/VentanaPrincipal';
import { IndicadorDeEstado } from './EstadoDeTarjeta';
import { fechaVisible } from './fechas';
import { NOMBRE_DE_PRIORIDAD, NOMBRE_DE_TIPO } from './nombres';
import { textoDelError } from '@/ipc/textoDelError';

// P-TAR-01 Detalle de tarjeta (HE-07-HU03): ventana emergente sobre la pantalla actual (ET01, RT-02).

export interface DetalleTarjetaProps {
  id: string;
  /** «Cerrar» (o Esc): vuelve a la pantalla desde la que se abrió (CA04, ET08). */
  alCerrar: () => void;
  /** La tarjeta ya no existe (DP-04): la pantalla cierra el detalle y muestra el mensaje. */
  alNoExistir: (mensaje: string) => void;
  /** «Editar» (HE-07-HU04). */
  alEditar?: (detalle: CardDetail) => void;
  /** «Eliminar» (HE-07-HU05). */
  alEliminar?: (detalle: CardDetail) => void;
}

/** Un dato del detalle: su nombre y su valor. */
function Dato({ nombre, parte, children }: { nombre: string; parte: string; children: React.ReactNode }) {
  return (
    // docs/rediseno.md RD-50 (Figma 84:514): cada dato en una fila «Tipo · Tarea».
    <div className="wg-detalle__fila" data-testid={`detalle-${parte}`}>
      <dt className="wg-campo__etiqueta">{nombre}</dt>
      <dd>{children}</dd>
    </div>
  );
}

export function DetalleTarjeta({ id, alCerrar, alNoExistir, alEditar, alEliminar }: DetalleTarjetaProps) {
  const { invocar } = useNucleo();
  const [detalle, setDetalle] = useState<CardDetail | null>(null);

  useEffect(() => {
    let vigente = true;
    void invocar('card_get', { id }).then((r) => {
      if (!vigente) return;
      if (r.ok) setDetalle(r.value);
      // DP-04: «Esta tarjeta ya no existe.»; cualquier otro error también cierra el detalle con su mensaje, para
      // que no quede una ventana vacía sin explicación.
      else alNoExistir(textoDelError(r.error));
    });
    return () => {
      vigente = false;
    };
  }, [alNoExistir, id, invocar]);

  return (
    <VentanaEmergente
      titulo="Detalle de tarjeta"
      alSalir={alCerrar}
      clase="wg-detalle-de-tarjeta"
      acciones={
        // ET04
        <>
          {/* RD-72 (rediseno_final_prototipos.md §6.7): «×» arriba cierra; abajo a la derecha «Eliminar» (papelera de
              44 × 44 en rojo, PL-12) y «Editar» (principal). */}
          <NombreEmergente texto="Eliminar">
            <button
              type="button"
              className="wg-icono-boton wg-detalle__eliminar"
              data-testid="detalle-eliminar"
              aria-label="Eliminar"
              disabled={!detalle}
              onClick={() => detalle && alEliminar?.(detalle)}
            >
              <IconoPapelera />
            </button>
          </NombreEmergente>
          <Boton
            principal
            data-testid="detalle-editar"
            disabled={!detalle}
            onClick={() => detalle && alEditar?.(detalle)}
          >
            Editar
          </Boton>
        </>
      }
    >
      {detalle && (
        // ET03: tipo, título, fecha límite, descripción, prioridad, etiquetas con su color, columna y bloque
        // horario si lo tiene. ET05: «Sin descripción», «Sin prioridad» y «Sin etiquetas».
        <dl className="wg-detalle">
          <Dato nombre="Tipo" parte="tipo">
            {NOMBRE_DE_TIPO[detalle.type]}
          </Dato>
          <Dato nombre="Título" parte="titulo">
            {detalle.title}
          </Dato>
          <Dato nombre="Fecha límite" parte="fecha">
            <span className="wg-fila">
              <span>{fechaVisible(detalle.due_date)}</span>
              {/* ET06, ET07 */}
              <IndicadorDeEstado tarjeta={detalle} />
            </span>
          </Dato>
          <Dato nombre="Descripción" parte="descripcion">
            {detalle.description ?? 'Sin descripción'}
          </Dato>
          <Dato nombre="Prioridad" parte="prioridad">
            {detalle.priority ? NOMBRE_DE_PRIORIDAD[detalle.priority] : 'Sin prioridad'}
          </Dato>
          <Dato nombre="Etiquetas" parte="etiquetas">
            {detalle.labels.length === 0 ? (
              'Sin etiquetas'
            ) : (
              <ul className="wg-fila wg-lista-en-linea">
                {detalle.labels.map((e) => (
                  <li key={e.id} className="wg-fila">
                    <span
                      className="wg-muestra-color"
                      style={{ background: e.color_hex }}
                      aria-hidden="true"
                    />
                    <span>{e.name}</span>
                  </li>
                ))}
              </ul>
            )}
          </Dato>
          <Dato nombre="Columna" parte="columna">
            <span className="wg-fila">
              <span
                className="wg-muestra-color"
                style={{ background: detalle.column.color_hex }}
                aria-hidden="true"
              />
              <span>{detalle.column.name}</span>
            </span>
          </Dato>
          {detalle.time_block && (
            <Dato nombre="Bloque horario" parte="bloque">
              {`${fechaVisible(detalle.time_block.date)} ${detalle.time_block.label}`}
            </Dato>
          )}
        </dl>
      )}
    </VentanaEmergente>
  );
}
