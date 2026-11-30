import type { CSSProperties } from 'react';
import type { WidgetShape } from '@/types';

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

/** PW-13 (R11): el radio de cada forma de los widgets. */
const RADIO: Record<WidgetShape, number> = { rectas: 0, suaves: 9, redondas: 22 };

/** La forma y la sombra dura de 1,3 de los widgets, iguales en el escritorio y en la vista previa. */
/** RD-207: el trazo sólido del tema más una sombra suave, para que el widget parezca un objeto sobre el escritorio. */
const SOMBRA = '1.3px 1.3px 0 var(--wg-borde), 0 8px 22px rgb(0 0 0 / 14%)';

export function formaDelWidget(forma: WidgetShape, sombra: boolean): CSSProperties {
  return {
    borderRadius: RADIO[forma] ?? RADIO.suaves,
    ...(sombra ? { boxShadow: SOMBRA } : {}),
  };
}
