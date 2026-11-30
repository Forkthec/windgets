import { describe, expect, it } from 'vitest';
import type { WidgetSettings } from '@/types';
import { estiloDeLosAjustes } from './ajustesDeWidget';

const BASE: WidgetSettings = {
  widget_id: 'w',
  appearance_mode: 'theme',
  palette_id: null,
  colors: null,
  opacity_pct: 0,
  font_size: null,
  hour_cycle: null,
  week_start: null,
};

describe('PW-12 · Ajustes de un widget en la capa', () => {
  it('sin ajustes no cambia nada', () => {
    expect(estiloDeLosAjustes(undefined)).toEqual({});
    expect(estiloDeLosAjustes(BASE)).toEqual({});
  });

  it('la transparencia es del fondo y el tamaño cambia la variable del texto', () => {
    const estilo = estiloDeLosAjustes({ ...BASE, opacity_pct: 25, font_size: 'large' });
    expect(estilo).toMatchObject({
      background: 'color-mix(in srgb, var(--wg-superficie) 75%, transparent)',
      fontSize: '18px',
      '--wg-tamano-fuente': '18px',
    });
  });

  it('los colores propios redefinen las variables dentro del widget, sin tocar la fuente', () => {
    const estilo = estiloDeLosAjustes({
      ...BASE,
      appearance_mode: 'free',
      colors: { primary: '#112233', secondary: '#445566', text: '#FFFFFF' },
    }) as Record<string, string>;
    expect(estilo['--wg-marco']).toBe('#112233');
    expect(estilo['--wg-fuente']).toBeUndefined();
    expect(estilo.background).toBe('var(--wg-superficie)');
  });
});
