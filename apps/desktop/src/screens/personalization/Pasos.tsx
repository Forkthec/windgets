import { Fragment, useRef, type KeyboardEvent } from 'react';

// PW-01 (docs/implementacion/SPEC_Personalizacion_y_widgets.md; huella 203-6362): los cuatro pasos de
// Personalización en la cabecera, unidos por conectores. Las flechas izquierda y derecha cambian de paso.

export type Paso = 1 | 2 | 3 | 4;

export const NOMBRES: Record<Paso, string> = {
  1: 'Tema',
  2: 'Fondo',
  3: 'Colores y tipografía',
  4: 'Widgets',
};
const PASOS: Paso[] = [1, 2, 3, 4];

/** Las secciones que muestra el panel de cada paso; el 4 lleva además la lista de widgets. */
export const SECCIONES_DEL_PASO = {
  1: ['Mis temas', 'Plantillas'],
  2: ['Imagen de fondo'],
  3: ['Paletas', 'Colores', 'Tipografía'],
  4: ['Forma de los widgets'],
} as const;

export interface PasosDePersonalizacionProps {
  actual: Paso;
  alElegir: (paso: Paso) => void;
}

export function PasosDePersonalizacion({ actual, alElegir }: PasosDePersonalizacionProps) {
  const lista = useRef<HTMLElement>(null);
  const alTeclear = (e: KeyboardEvent) => {
    const salto = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
    const nuevo = PASOS[PASOS.indexOf(actual) + salto];
    if (!salto || !nuevo) return;
    e.preventDefault();
    alElegir(nuevo);
    lista.current?.querySelector<HTMLElement>(`[data-testid="personalizacion-paso-${nuevo}"]`)?.focus();
  };
  return (
    <nav
      ref={lista}
      className="wg-wallpaper__pasos"
      aria-label="Pasos de personalización"
      data-testid="personalizacion-pasos"
      onKeyDown={alTeclear}
    >
      {PASOS.map((paso) => (
        <Fragment key={paso}>
          {paso > 1 && (
            <span
              className="wg-wallpaper__conector"
              aria-hidden="true"
              data-testid={`personalizacion-paso-conector-${paso - 1}`}
            />
          )}
          <button
            type="button"
            className="wg-wallpaper__paso"
            aria-current={paso === actual ? 'step' : undefined}
            data-testid={`personalizacion-paso-${paso}`}
            onClick={() => alElegir(paso)}
          >
            <span className="wg-wallpaper__numero">{paso}</span>{' '}
            <span className="wg-wallpaper__nombre-paso">{NOMBRES[paso]}</span>
          </button>
        </Fragment>
      ))}
    </nav>
  );
}
