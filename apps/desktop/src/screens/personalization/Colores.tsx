import type { ThemeColors } from '@/types';

// Los tres colores del tema (HE-02-HU05-ET01, ET02). Su edición está en `PanelDeColores.tsx` (RD-203).

export type CampoDeColor = keyof ThemeColors;

/** Los tres colores del tema (ET02), en este orden. */
export const CAMPOS_DE_COLOR: ReadonlyArray<readonly [CampoDeColor, string]> = [
  ['primary', 'Color principal'],
  ['secondary', 'Color secundario'],
  ['text', 'Color del texto'],
];
