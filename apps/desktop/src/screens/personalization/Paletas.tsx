import { IconoListo } from '@/ui/Iconos/Iconos';
import type { CatalogItem } from '@/types';

// Sección «Paletas» de Personalización del wallpaper (HE-02-HU07-ET01): el catálogo de paletas con el nombre y
// los tres colores de cada una, y la paleta del tema en edición marcada o el texto «Personalizada».

export interface PaletasProps {
  paletas: CatalogItem[];
  /** La paleta del tema en edición; `null` si los colores no son los de una paleta (ET03). */
  actual: string | null;
  alElegir: (id: string) => void;
  /** El error al elegir: la paleta ya no está disponible (docs/rediseno.md RD-87). */
  mensaje?: string;
}

export function Paletas({ paletas, actual, alElegir, mensaje }: PaletasProps) {
  return (
    <>
      {actual === null && <p>Personalizada</p>}
      <ul className="wg-lista wg-paletas" aria-label="Catálogo de paletas">
        {paletas.map((p) => (
          <li key={p.id}>
            <button
              type="button"
              className="wg-fila"
              aria-pressed={p.id === actual}
              onClick={() => alElegir(p.id)}
            >
              <span className="wg-paletas__nombre">
                {/* PW-09: la elegida lleva «✓»; el lector de pantalla ya la oye como presionada. */}
                {p.id === actual && <IconoListo />}
                {p.name}
              </span>
              <span className="wg-paletas__muestras" aria-hidden="true">
                {[p.color_primary, p.color_secondary, p.color_text].map((color, i) => (
                  <span key={i} className="wg-muestra-color" style={{ background: color ?? '' }} />
                ))}
              </span>
            </button>
          </li>
        ))}
      </ul>
      {mensaje && (
        <p role="alert" className="wg-campo__mensaje">
          {mensaje}
        </p>
      )}
    </>
  );
}
