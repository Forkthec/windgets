import type { Hex, ThemeDraftPatch } from '@/types';

// docs/rediseno.md RD-193 (Figma 203:6362): los cuatro temas de «Mis temas». Mientras la cuenta no los tenga, se
// ofrecen en la lista y al elegirlos se crean con «Guardar como tema». «Rosa pastel» y «Enfoque rojo y negro» usan
// las plantillas `claro` y `oscuro` con sus tres colores, que la aplicación ya reconoce (RD-165).

export interface TemaDeWindgets {
  nombre: string;
  /** La plantilla del catálogo de la que parte. */
  plantilla: 'claro' | 'oscuro';
  /** Los dos colores de su muestra. */
  muestra: readonly [string, string];
  cambios: ThemeDraftPatch;
}

export const TEMAS_DE_WINDGETS: readonly TemaDeWindgets[] = [
  {
    nombre: 'Windgets claro',
    plantilla: 'claro',
    muestra: ['#00D9E2', '#F5F0FF'],
    cambios: { template_id: 'claro', palette_id: 'claro', font_id: 'rubik' },
  },
  {
    nombre: 'Windgets oscuro',
    plantilla: 'oscuro',
    muestra: ['#00D9E2', '#201B2B'],
    cambios: { template_id: 'oscuro', palette_id: 'oscuro', font_id: 'rubik' },
  },
  {
    nombre: 'Rosa pastel',
    plantilla: 'claro',
    muestra: ['#F2B3CB', '#FBE9F0'],
    cambios: {
      template_id: 'claro',

      colors: { primary: '#F2B3CB' as Hex, secondary: '#6B3550' as Hex, text: '#3A1528' as Hex },
      font_id: 'nunito',
    },
  },
  {
    nombre: 'Enfoque rojo y negro',
    plantilla: 'oscuro',
    muestra: ['#C4414B', '#1D1A1B'],
    cambios: {
      template_id: 'oscuro',

      colors: { primary: '#C4414B' as Hex, secondary: '#C9C4BE' as Hex, text: '#FFFFFF' as Hex },
      font_id: 'inter',
    },
  },
];

export const muestraDelTema = (nombre: string) => TEMAS_DE_WINDGETS.find((t) => t.nombre === nombre)?.muestra;

/** RD-193: aviso al elegir un tema por crear con cambios sin guardar en la vista previa. */
export const GUARDA_O_CANCELA_ANTES = 'Guarda o cancela tus cambios antes de elegir otro tema.';
