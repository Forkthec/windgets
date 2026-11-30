import { useEffect, useState, type ReactNode } from 'react';
import { IconoListo, IconoRegresar } from '@/ui/Iconos/Iconos';
import type { CatalogItem, FontSize, ThemeColors, ThemeContentFont } from '@/types';
import { CampoTexto } from '@/ui/CampoTexto/CampoTexto';
import { SelectorColores } from '@/ui/SelectorColores/SelectorColores';
import { familia } from '@/ui/tema/temaAplicado';
import { CAMPOS_DE_COLOR, type CampoDeColor } from './Colores';
import { Paletas } from './Paletas';

// RD-203 (203:6520, 203:10565, 203:10640): el paso 3 «Colores y tipografía» es un solo panel que entra y vuelve. La
// vista principal trae las paletas, la fila «Colores del tema ›» con su leyenda, la fila «Tipografía ›» y los dos
// «Restablecer»; cada fila abre su vista («Selector de color», «Tipografía») con una flecha para volver. Es la
// misma funcionalidad de HE-02-HU05, HE-02-HU06, HE-02-HU07 y HE-02-HU08, reorganizada.

type Vista = 'inicio' | 'colores' | 'tipografia';

const NOMBRE_CORTO: Record<CampoDeColor, string> = {
  primary: 'Principal',
  secondary: 'Secundario',
  text: 'Texto',
};
const TAMANOS: ReadonlyArray<readonly [FontSize, string]> = [
  ['small', 'Pequeño'],
  ['medium', 'Mediano'],
  ['large', 'Grande'],
];

export interface PanelDeColoresProps {
  paletas: CatalogItem[];
  paletaActual: string | null;
  alElegirPaleta: (id: string) => void;
  mensajeDePaleta?: string;
  colores: ThemeColors;
  mensajesDeColor: Partial<Record<CampoDeColor, string>>;
  alCambiarColor: (campo: CampoDeColor, valor: string) => void;
  fuentes: CatalogItem[];
  tipografia: ThemeContentFont;
  alElegirFuente: (id: string) => void;
  alElegirTamano: (tamano: FontSize) => void;
  restablecerColores: ReactNode;
  restablecerTipografia: ReactNode;
}

function Atras({ alVolver }: { alVolver: () => void }) {
  return (
    <button type="button" className="wg-panel-colores__atras" aria-label="Volver" onClick={alVolver}>
      <IconoRegresar />
    </button>
  );
}

/** Un color: se elige en la lista y se edita con su valor hexadecimal y el selector (ET03, ET04). */
function Editor({
  nombre,
  valor,
  mensaje,
  alCambiar,
}: {
  nombre: string;
  valor: string;
  mensaje?: string;
  alCambiar: (valor: string) => void;
}) {
  // El valor que se diligencia se envía al salir del campo o con Enter.
  const [texto, setTexto] = useState(valor);
  useEffect(() => setTexto(valor), [valor]);
  return (
    <div className="wg-panel-colores__editor">
      <CampoTexto
        etiqueta={nombre}
        valor={texto}
        alCambiar={setTexto}
        mensaje={mensaje}
        maxLength={7}
        onBlur={() => {
          if (texto !== valor || mensaje) alCambiar(texto);
        }}
        onKeyDown={(e) => {
          if (e.key === 'Enter') alCambiar(texto);
        }}
      />
      <SelectorColores etiqueta={nombre} valor={valor} alCambiar={alCambiar} />
    </div>
  );
}

export function PanelDeColores(p: PanelDeColoresProps) {
  const [vista, setVista] = useState<Vista>('inicio');
  const [elegido, setElegido] = useState<CampoDeColor>('primary');
  const nombreDeLaFuente = p.fuentes.find((f) => f.id === p.tipografia.id)?.name ?? '';
  const tamano = TAMANOS.find(([t]) => t === p.tipografia.size)?.[1] ?? '';

  if (vista === 'colores') {
    const nombre = CAMPOS_DE_COLOR.find(([c]) => c === elegido)?.[1] ?? '';
    return (
      <section aria-label="Colores" className="wg-wallpaper__seccion wg-panel-colores">
        <div className="wg-panel-colores__cabeza">
          <Atras alVolver={() => setVista('inicio')} />
          <h2 className="wg-wallpaper__encabezado-seccion">Selector de color</h2>
        </div>
        <div className="wg-panel-colores__lista" role="group" aria-label="Colores del tema">
          {CAMPOS_DE_COLOR.map(([campo]) => (
            <button
              key={campo}
              type="button"
              className="wg-panel-colores__fila"
              aria-pressed={campo === elegido}
              onClick={() => setElegido(campo)}
            >
              {`${NOMBRE_CORTO[campo]} · ${p.colores[campo]}`}
            </button>
          ))}
        </div>
        <Editor
          key={elegido}
          nombre={nombre}
          valor={p.colores[elegido]}
          mensaje={p.mensajesDeColor[elegido]}
          alCambiar={(valor) => p.alCambiarColor(elegido, valor)}
        />
      </section>
    );
  }

  if (vista === 'tipografia') {
    return (
      <section aria-label="Tipografía" className="wg-wallpaper__seccion wg-panel-colores">
        <div className="wg-panel-colores__cabeza">
          <Atras alVolver={() => setVista('inicio')} />
          <h2 className="wg-wallpaper__encabezado-seccion">Tipografía</h2>
        </div>
        {/* ET03: solo el catálogo de tipografías. */}
        <ul className="wg-panel-colores__lista" aria-label="Catálogo de tipografías">
          {/* PW-09 (T13): Rubik sale de la lista; si es la del tema en edición, sigue para verla elegida. */}
          {p.fuentes
            .filter((f) => f.name !== 'Rubik' || f.id === p.tipografia.id)
            .map((f) => (
              <li key={f.id}>
                <button
                  type="button"
                  className="wg-panel-colores__fila"
                  aria-pressed={f.id === p.tipografia.id}
                  style={{ fontFamily: familia(f.name) }}
                  onClick={() => p.alElegirFuente(f.id)}
                >
                  {f.id === p.tipografia.id && <IconoListo />}
                  {f.name}
                </button>
              </li>
            ))}
        </ul>
        <div className="wg-panel-colores__tamanos" role="group" aria-label="Tamaño">
          {TAMANOS.map(([t, nombre]) => (
            <button
              key={t}
              type="button"
              className="wg-panel-colores__tamano"
              aria-pressed={t === p.tipografia.size}
              onClick={() => p.alElegirTamano(t)}
            >
              {t === p.tipografia.size && <IconoListo />}
              {nombre}
            </button>
          ))}
        </div>
      </section>
    );
  }

  return (
    <section aria-label="Paletas" className="wg-wallpaper__seccion wg-panel-colores">
      <h2 className="wg-wallpaper__encabezado-seccion">Paletas</h2>
      <Paletas
        paletas={p.paletas}
        actual={p.paletaActual}
        alElegir={p.alElegirPaleta}
        mensaje={p.mensajeDePaleta}
      />
      <button type="button" className="wg-panel-colores__enlace" onClick={() => setVista('colores')}>
        <span>Colores del tema</span>
        <span className="wg-panel-colores__valor">3 colores ›</span>
      </button>
      <ul className="wg-panel-colores__leyenda" aria-label="Colores del tema">
        {CAMPOS_DE_COLOR.map(([campo]) => (
          <li key={campo}>
            <span className="wg-muestra-color" aria-hidden="true" style={{ background: p.colores[campo] }} />
            {NOMBRE_CORTO[campo]}
          </li>
        ))}
      </ul>
      <button type="button" className="wg-panel-colores__enlace" onClick={() => setVista('tipografia')}>
        <span>Tipografía</span>
        <span className="wg-panel-colores__valor">{`${nombreDeLaFuente} · ${tamano} ›`}</span>
      </button>
      <div className="wg-panel-colores__restablecer">
        {p.restablecerColores}
        {p.restablecerTipografia}
      </div>
    </section>
  );
}
