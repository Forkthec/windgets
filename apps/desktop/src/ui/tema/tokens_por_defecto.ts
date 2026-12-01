import type { NombreToken, NombreTokenDeWindgets, Tokens } from './tokens';

// Tokens del tema por defecto (interfaz.md, «Tema a tokens»): la plantilla «Windgets» con los colores de la marca
// (P29, 0008; decisión de Paula, 23-nov-2026): principal #201B2B, secundario #DC026C, texto #FFFFFF, tipografía
// Rubik, tamaño mediano. Antes de P29 eran los de WG-MK-01 (#96B2B2, #829890, #14201C, Nunito). Son el resultado
// de las fórmulas de la tabla, calculado una vez. La ventana arranca con estos (y los usa sin sesión, en las
// pantallas de cuenta); con la sesión iniciada toma los del tema aplicado (HE-03-HU06, `temaAplicado.ts`).
// `derivar.ts` da estos mismos valores.
export const TOKENS_POR_DEFECTO: Tokens = {
  marco: '#201B2B',
  sobre_marco: '#FFFFFF',
  superficie: '#630C38',
  superficie_alta: '#590C34',
  superficie_baja: '#810945',
  linea: '#1F1A29',
  tinta: '#FFFFFF',
  texto: '#E8DBE1',
  accion: '#E74E98',
  sobre_accion: '#121216',
  borde: '#A6A4AA',
  estado_vencida: '#DD473C',
  estado_pendiente: '#D9AC26',
  estado_completada: '#26D962',
  relleno_vencida: '#B8353B',
  relleno_pendiente: '#B67C2B',
  relleno_completada: '#389B55',
  fuente: "'Rubik', 'Segoe UI', sans-serif",
  tamano_fuente: '14px', // «Mediano» = 14 px (TK-05, P4; docs/rediseno.md RD-107)
};

// docs/rediseno.md RD-94 (IM-01): «Windgets claro» y «Windgets oscuro» no derivan sus colores; usan esta tabla.
type NombreFijo =
  | Exclude<NombreToken, `estado_${string}` | `relleno_${string}` | 'fuente' | 'tamano_fuente'>
  | NombreTokenDeWindgets;

export interface TemaDeWindgets {
  /** Los tres colores de la plantilla y de la paleta del mismo nombre (0007, 0008). */
  colores: { primary: string; secondary: string; text: string };
  tokens: Record<NombreFijo, string>;
  /** TK-02: Rosa y Enfoque fijan también los colores de estado; claro y oscuro los derivan (coinciden con la tabla). */
  estados?: Record<`estado_${'vencida' | 'pendiente' | 'completada'}`, string>;
  /** TK-05, Q1: los rellenos de estado son los de la tabla 1 de TEMAS_Y_TOKENS.md, sin fórmula. */
  rellenos: Record<`relleno_${'vencida' | 'pendiente' | 'completada'}`, string>;
}

export const TEMAS_DE_WINDGETS: Record<'claro' | 'oscuro' | 'rosa' | 'enfoque', TemaDeWindgets> = {
  claro: {
    colores: { primary: '#F5F0FF', secondary: '#B6A560', text: '#17131D' },
    tokens: {
      principal: '#00D9E2',
      secundario: '#6604E6',
      marco: '#F5F0FF',
      sobre_marco: '#17131D',
      superficie: '#FFFFFF',
      superficie_alta: '#FFFBEA',
      superficie_baja: '#EDE3FF',
      linea: '#D9D0E6',
      tinta: '#17131D',
      texto: '#554F5E',
      accion: '#00D9E2',
      sobre_accion: '#0B2A2E', // TK-05, P3: texto sobre relleno cian
      borde: '#241C30',
      sombra: '3px 5px 0 #241C30',
      error: '#B3261E',
      // TK-01: las 11 variables nuevas, columna «claro» de TEMAS_Y_TOKENS.md §1.
      seleccion: '#6604E6',
      velo: '#17131D66',
      borde_campo: '#766B81',
      burbuja_propia: '#BFF5F8',
      fondo: '#FFFFFF',
      detalle: '#6604E6',
      sobre_detalle: '#17131D',
      principal_legible: '#6604E6',
      sobre_seleccion: '#FFFFFF',
      perilla: '#FFFFFF',
      informacion: '#00D9E2',
    },
    rellenos: { relleno_vencida: '#F4C2BE', relleno_pendiente: '#E8DDBC', relleno_completada: '#BBE5C9' },
  },
  oscuro: {
    colores: { primary: '#201B2B', secondary: '#5D566B', text: '#F8F5FF' },
    tokens: {
      principal: '#00D9E2',
      secundario: '#D3B2FF',
      marco: '#201B2B',
      sobre_marco: '#F8F5FF',
      superficie: '#2B2534',
      superficie_alta: '#302D38',
      superficie_baja: '#433258',
      linea: '#5D566B',
      tinta: '#F8F5FF',
      texto: '#CEC7D6',
      accion: '#00D9E2',
      sobre_accion: '#0B2A2E', // TK-05, P3: texto sobre relleno cian
      borde: '#AFA1C0',
      sombra: '3px 5px 0 #100D15',
      error: '#FF8A80',
      // TK-01: las 11 variables nuevas, columna «oscuro» de TEMAS_Y_TOKENS.md §1.
      seleccion: '#00D9E2',
      velo: '#0000008C',
      borde_campo: '#948B9E',
      burbuja_propia: '#0E4A4D',
      fondo: '#201B2B',
      detalle: '#D3B2FF',
      sobre_detalle: '#17131D',
      principal_legible: '#00D9E2',
      sobre_seleccion: '#0B2A2E',
      perilla: '#FFFFFF',
      informacion: '#00D9E2',
    },
    rellenos: { relleno_vencida: '#5F2930', relleno_pendiente: '#5F4E30', relleno_completada: '#2A5B42' },
  },
  // TK-02 (TEMAS_Y_TOKENS.md §8.1.1): se reconocen por sus tres colores; el catálogo de la nube no cambia.
  rosa: {
    colores: { primary: '#F2B3CB', secondary: '#6B3550', text: '#3A1528' },
    tokens: {
      principal: '#F2B3CB',
      secundario: '#6B3550',
      marco: '#F2B3CB',
      sobre_marco: '#3A1528',
      superficie: '#FBEFF3',
      superficie_alta: '#FBEFF3',
      superficie_baja: '#F2B3CB',
      linea: '#F2B3CB',
      tinta: '#3A1528',
      texto: '#6B3550',
      accion: '#F2B3CB',
      sobre_accion: '#3A1528',
      borde: '#B04F7D',
      sombra: '3px 5px 0 #B04F7D',
      error: '#B3261E',
      seleccion: '#F2B3CB',
      velo: '#3A152866',
      borde_campo: '#B04F7D',
      burbuja_propia: '#FADCE7',
      fondo: '#FBEFF3',
      detalle: '#6B3550',
      sobre_detalle: '#FFFFFF',
      principal_legible: '#905F75',
      sobre_seleccion: '#3A1528',
      perilla: '#FFFFFF',
      informacion: '#F2B3CB',
    },
    estados: { estado_vencida: '#D93226', estado_pendiente: '#A9861E', estado_completada: '#1CA048' },
    rellenos: { relleno_vencida: '#F1B6B6', relleno_pendiente: '#E2D0B3', relleno_completada: '#B8D7C0' },
  },
  enfoque: {
    colores: { primary: '#C4414B', secondary: '#C9C4BE', text: '#FFFFFF' },
    tokens: {
      principal: '#C4414B',
      secundario: '#C9C4BE',
      marco: '#C4414B',
      sobre_marco: '#FFFFFF',
      superficie: '#1E1D22',
      superficie_alta: '#1E1D22',
      superficie_baja: '#2B2A30',
      linea: '#6E2A2E',
      tinta: '#FFFFFF',
      texto: '#C9C4BE',
      accion: '#C4414B',
      sobre_accion: '#FFFFFF',
      borde: '#E0565B',
      sombra: '3px 5px 0 #E0565B',
      error: '#FF8A80',
      seleccion: '#C4414B',
      velo: '#0000008C',
      borde_campo: '#E0565B',
      burbuja_propia: '#4A1B22',
      fondo: '#1E1D22',
      detalle: '#C9C4BE',
      sobre_detalle: '#141316',
      principal_legible: '#E16E78',
      sobre_seleccion: '#FFFFFF',
      perilla: '#FFFFFF',
      informacion: '#C4414B',
    },
    estados: { estado_vencida: '#D93226', estado_pendiente: '#D9AC26', estado_completada: '#26D962' },
    rellenos: { relleno_vencida: '#562323', relleno_pendiente: '#564823', relleno_completada: '#205535' },
  },
};

/**
 * El tema de Windgets cuyos tres colores son estos, si lo hay: con cualquier color cambiado ya no es ninguno y todos
 * los tokens se vuelven a derivar (RD-94).
 */
export const temaDeWindgets = (colores: TemaDeWindgets['colores']): TemaDeWindgets | undefined =>
  Object.values(TEMAS_DE_WINDGETS).find((tema) =>
    (['primary', 'secondary', 'text'] as const).every((c) => {
      const valor = colores[c].toUpperCase();
      // RD-220: «Enfoque» suavizó su rojo (#D1202F → #C4414B); los temas ya guardados con el anterior siguen valiendo.
      return (
        tema.colores[c] === valor ||
        (c === 'primary' && tema === TEMAS_DE_WINDGETS.enfoque && valor === '#D1202F')
      );
    }),
  );
