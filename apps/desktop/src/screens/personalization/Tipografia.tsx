import { IconoListo } from '@/ui/Iconos/Iconos';
import type { ReactNode } from 'react';
import type { CatalogItem, FontSize, ThemeContentFont } from '@/types';
import { familia } from '@/ui/tema/temaAplicado';

// Sección «Tipografía» de Personalización del wallpaper (HE-02-HU06-ET01): el catálogo de tipografías, con el
// nombre de cada fuente escrito en esa fuente, los tamaños «Pequeño», «Mediano» y «Grande», y «Restablecer
// tipografía» (HE-02-HU08).

/** Los tamaños del texto (ET04), en este orden. */
const TAMANOS: ReadonlyArray<readonly [FontSize, string]> = [
  ['small', 'Pequeño'],
  ['medium', 'Mediano'],
  ['large', 'Grande'],
];

export interface TipografiaProps {
  fuentes: CatalogItem[];
  tipografia: ThemeContentFont;
  alElegirFuente: (id: string) => void;
  alElegirTamano: (tamano: FontSize) => void;
  /** La opción «Restablecer tipografía» (HE-02-HU08). */
  restablecer: ReactNode;
}

export function Tipografia({
  fuentes,
  tipografia,
  alElegirFuente,
  alElegirTamano,
  restablecer,
}: TipografiaProps) {
  return (
    <>
      {/* ET03: solo el catálogo de tipografías. */}
      <ul className="wg-lista" aria-label="Catálogo de tipografías">
        {/* PW-09 (T13): Rubik sale de la lista; si es la del tema en edición, sigue para verla elegida. */}
        {fuentes
          .filter((f) => f.name !== 'Rubik' || f.id === tipografia.id)
          .map((f) => (
            <li key={f.id}>
              <button
                type="button"
                className="wg-fila"
                aria-pressed={f.id === tipografia.id}
                style={{ fontFamily: familia(f.name) }}
                onClick={() => alElegirFuente(f.id)}
              >
                {f.id === tipografia.id && <IconoListo />}
                {f.name}
              </button>
            </li>
          ))}
      </ul>
      <div className="wg-fila" role="group" aria-label="Tamaño">
        {TAMANOS.map(([tamano, nombre]) => (
          <button
            key={tamano}
            type="button"
            className="wg-boton"
            aria-pressed={tamano === tipografia.size}
            onClick={() => alElegirTamano(tamano)}
          >
            {nombre}
          </button>
        ))}
      </div>
      {restablecer}
    </>
  );
}
