import type { CSSProperties } from 'react';

// PW-07 (docs/implementacion/SPEC_Personalizacion_y_widgets.md; DECISIÓN de Paula, 26-nov): «Oscurecer» (0 a 60 %)
// y «Desenfocar» (0, 2 o 4 px) de la imagen de fondo. Los pintan igual la capa del escritorio y la vista previa.
// DUDA: PW-07 «Oscurecer» usa `tinta` con alfa (C12), que en un tema oscuro aclararía. Valor usado: negro.

/** El velo de «Oscurecer» sobre la imagen; sin él, nada. */
export function velo(porcentaje: number): CSSProperties | null {
  return porcentaje > 0
    ? { position: 'absolute', inset: 0, background: `rgb(0 0 0 / ${porcentaje}%)` }
    : null;
}

/** El desenfoque de la capa de la imagen; se agranda para que el borde no se aclare. */
export function desenfoque(px: number): CSSProperties {
  return px > 0 ? { filter: `blur(${px}px)`, transform: 'scale(1.03)' } : {};
}
