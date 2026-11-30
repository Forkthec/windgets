import type { ScreenId } from '@/types';

// Íconos del menú principal (docs/rediseno.md RD-30, RD-31): los trazos exportados del Figma «Windgets (Copy)»,
// 18 × 18 con trazo de 1,35 px (MB-02, F0b; antes 1,44), en el color del texto (`currentColor`) para que sigan el modo.

/** El trazo de cada opción del menú, con el nodo del Figma de donde sale. */
export const TRAZO_DEL_MENU: Record<ScreenId, string> = {
  // Figma 204:32251: portapapeles con visto
  planner_daily: 'M6.3 3.2H4.1V16.2H13.9V3.2H11.7M6.3 1.8H11.7V4.6H6.3V1.8ZM6.5 10.4L8.3 12.2L11.7 8.6',
  // Figma 85:309 «Icono · Tablero Kanban»
  kanban: 'M6.3 2.7V15.3M10.8 2.7V15.3M1.8 2.7H16.2V15.3H1.8V2.7Z',
  // Figma 204:32251: calendario con sus argollas
  calendar: 'M2.3 3.8H15.7V15.8H2.3V3.8ZM2.3 7.6H15.7M5.9 1.8V5.4M12.1 1.8V5.4',
  // Figma 204:32251: libreta
  agenda: 'M4.4 2.2H15V15.8H4.4V2.2ZM2.6 5.2H6.2M2.6 9H6.2M2.6 12.8H6.2M8.8 5.6H12.2',
  // Figma 204:32251: barras con sus ejes
  reports: 'M2.4 2.2V15.6H16.2M6 12.8V9M9.6 12.8V5.6M13.2 12.8V7.4',
  // Figma 85:317 «Icono · Etiquetas»
  labels: 'M1.8 2.7H9L16.2 9.9L9.9 16.2L1.8 8.1V2.7Z',
  // Figma 85:319 «Icono · Agente de IA»
  windi: 'M1.8 2.7H16.2V12.6H8.1L3.6 16.2V12.6H1.8V2.7Z',
  // Figma 204:32251: monitor
  personalization: 'M2.7 2.7H15.3V13H2.7V2.7ZM6.4 15.8H11.6',
  // Figma 85:323 «Icono · Temas»
  themes: 'M1.8 10.8L9 15.3L16.2 10.8M9 1.8L16.2 6.3L9 10.8L1.8 6.3L9 1.8Z',
  // Figma 85:325 «Icono · Widgets»
  widgets:
    'M1.8 1.8H7.2V7.2H1.8V1.8ZM10.8 1.8H16.2V7.2H10.8V1.8ZM1.8 10.8H7.2V16.2H1.8V10.8ZM10.8 10.8H16.2V16.2H10.8V10.8Z',
  // Figma 204:32251: engranaje
  settings:
    'M7.7 1.8H10.3L10.8 4L11.9 4.5L13.8 3.3L15.7 5.2L14.5 7.1L15 8.2L16.2 8.5V10.5L14 11L13.5 11.9L14.7 13.8L12.8 15.7L10.9 14.5L10.3 14.9L10 16.2H8L7.2 14L6.1 13.5L4.2 14.7L2.3 12.8L3.5 10.9L3 9.8L1.8 9.5V7.5L4 7L4.5 6.1L3.3 4.2L5.2 2.3L7.1 3.5L7.5 3.1L7.7 1.8ZM11.4 9A2.4 2.4 0 1 1 6.6 9A2.4 2.4 0 1 1 11.4 9Z',
};

/** Figma 204:32251 «Ocultar menú» y «Ampliar menú»: la flecha. */
export const TRAZO_CONTRAER = 'M11 5L7 9L11 13';
export const TRAZO_ABRIR = 'M7 5L11 9L7 13';
/** rediseno_final_prototipos.md §3.6: «Cerrar sesión», ícono de salida al pie del menú. */
export const TRAZO_CERRAR_SESION = 'M7.2 2.7H2.7V15.3H7.2M11.7 5.4L15.3 9L11.7 12.6M15.3 9H6.3';

export function IconoDelMenu({ trazo, className = 'wg-menu__icono' }: { trazo: string; className?: string }) {
  return (
    <svg className={className} width="18" height="18" viewBox="0 0 18 18" fill="none" aria-hidden="true">
      <path d={trazo} stroke="currentColor" strokeWidth="1.35" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
