import type { CSSProperties } from 'react';
import type { WidgetSettings } from '@/types';
import { tokensDeLosColores } from '@/ui/tema/derivar';
import { PIXELES_DEL_TAMANO } from '@/ui/tema/temaAplicado';
import { variableCss, type NombreToken, type NombreTokenDeWindgets } from '@/ui/tema/tokens';

// PW-12: cómo se pintan en la capa los ajustes de un widget. Cambian las variables del tema solo dentro del widget.

/** El estilo de un widget con sus ajustes; sin ajustes, nada. */
export function estiloDeLosAjustes(ajustes: WidgetSettings | undefined): CSSProperties {
  if (!ajustes) return {};
  const estilo: Record<string, string> = {};
  if (ajustes.colors) {
    const tokens = tokensDeLosColores({ ...ajustes.colors, fuente: '', tamano: '' });
    for (const [nombre, valor] of Object.entries(tokens)) {
      // La tipografía sigue siendo la del tema.
      if (nombre === 'fuente' || nombre === 'tamano_fuente' || !valor) continue;
      estilo[variableCss(nombre as NombreToken | NombreTokenDeWindgets)] = valor;
    }
    estilo.color = 'var(--wg-tinta)';
    estilo.background = 'var(--wg-superficie)';
  }
  if (ajustes.font_size) {
    estilo['--wg-tamano-fuente'] = PIXELES_DEL_TAMANO[ajustes.font_size];
    estilo.fontSize = PIXELES_DEL_TAMANO[ajustes.font_size];
  }
  if (ajustes.opacity_pct > 0) {
    // La transparencia es solo del fondo: el texto se sigue leyendo.
    estilo.background = `color-mix(in srgb, var(--wg-superficie) ${100 - ajustes.opacity_pct}%, transparent)`;
  }
  return estilo as CSSProperties;
}
