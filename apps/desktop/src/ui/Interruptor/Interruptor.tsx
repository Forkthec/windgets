import { useId } from 'react';

export interface InterruptorProps {
  etiqueta: string;
  activo: boolean;
  alCambiar: (activo: boolean) => void;
  deshabilitado?: boolean;
  /** Texto bajo la etiqueta (MB-13, «Abrir Windgets al iniciar Windows»); el interruptor lo anuncia como descripción. */
  descripcion?: string;
  /** El `data-testid` del interruptor (la tabla «capa → `data-testid`» de cada spec). */
  testId?: string;
}

export function Interruptor({
  etiqueta,
  activo,
  alCambiar,
  deshabilitado = false,
  descripcion,
  testId,
}: InterruptorProps) {
  const id = useId();
  const etiquetaDeLaDescripcion = `${id}-descripcion`;
  const nombre = <label htmlFor={id}>{etiqueta}</label>;
  return (
    <span className="wg-fila">
      <button
        id={id}
        type="button"
        role="switch"
        className="wg-interruptor"
        aria-checked={activo}
        aria-describedby={descripcion ? etiquetaDeLaDescripcion : undefined}
        disabled={deshabilitado}
        data-testid={testId}
        onClick={() => alCambiar(!activo)}
      />
      {descripcion ? (
        <span className="wg-interruptor__textos">
          {nombre}
          <span id={etiquetaDeLaDescripcion} className="wg-interruptor__descripcion">
            {descripcion}
          </span>
        </span>
      ) : (
        nombre
      )}
    </span>
  );
}
