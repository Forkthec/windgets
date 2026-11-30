import { useId } from 'react';

// RD-201 (203:6503, 203:6506): «Oscurecer» y «Desenfocar» son deslizadores como en el Figma: la etiqueta a la izquierda,
// el riel de 136 px y el valor a la derecha. Avanzan por los pasos decididos en PW-07.

export interface DeslizadorProps {
  etiqueta: string;
  /** Los valores posibles, de menor a mayor. */
  pasos: number[];
  valor: number;
  unidad: string;
  alCambiar: (valor: number) => void;
  testId?: string;
}

export function Deslizador({ etiqueta, pasos, valor, unidad, alCambiar, testId }: DeslizadorProps) {
  const id = useId();
  const indice = Math.max(0, pasos.indexOf(valor));
  return (
    <div className="wg-deslizador">
      <label className="wg-deslizador__etiqueta" htmlFor={id}>
        {etiqueta}
      </label>
      <input
        id={id}
        className="wg-deslizador__control"
        type="range"
        min={0}
        max={pasos.length - 1}
        step={1}
        value={indice}
        data-testid={testId}
        aria-valuetext={`${valor} ${unidad}`}
        onChange={(e) => alCambiar(pasos[Number(e.target.value)] ?? valor)}
      />
      <span className="wg-deslizador__valor" aria-hidden="true">
        {valor} {unidad}
      </span>
    </div>
  );
}
