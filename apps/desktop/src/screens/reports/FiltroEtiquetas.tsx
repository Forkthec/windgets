import { useEffect, useRef, useState } from 'react';
import { TARJETA_ETIQUETAS_MAX } from '@/reglas/limites';
import type { Label } from '@/types';
import textos from '@/types/messages.es.json';
import { Boton } from '@/ui/Boton/Boton';

// Filtro Etiquetas de la barra de filtros de Reportes (HE-13-HU05-ET01): «Todas las etiquetas» y cada etiqueta con
// su color; se eligen una o varias (ET02). Sin etiquetas, deshabilitado con «Aún no tienes etiquetas.» (ET06).
// Hasta 3 elegidas (RD-96): al llegar, las demás quedan deshabilitadas con el motivo. PL-07 (D-14; huella 204-1766):
// es un desplegable con casillas; lo marcado se aplica con «Aplicar», y las elegidas se ven junto a su botón.

export const SIN_ETIQUETAS = 'Aún no tienes etiquetas.';

export interface FiltroEtiquetasProps {
  etiquetas: readonly Label[];
  elegidas: readonly string[];
  alCambiar: (elegidas: string[]) => void;
  deshabilitado?: boolean;
}

function Muestra({ color }: { color: string }) {
  return <span className="wg-muestra-color" style={{ background: color }} aria-hidden="true" />;
}

export function FiltroEtiquetas({
  etiquetas,
  elegidas,
  alCambiar,
  deshabilitado = false,
}: FiltroEtiquetasProps) {
  const sinEtiquetas = etiquetas.length === 0;
  const apagado = deshabilitado || sinEtiquetas;
  const [abierto, setAbierto] = useState(false);
  // Lo marcado en el desplegable; el reporte no cambia hasta «Aplicar».
  const [borrador, setBorrador] = useState<string[]>([]);
  const caja = useRef<HTMLDivElement>(null);
  const boton = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!abierto) return;
    panel.current?.querySelector('input')?.focus();
    const fuera = (e: MouseEvent) => {
      if (caja.current && !caja.current.contains(e.target as Node)) setAbierto(false);
    };
    const tecla = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      setAbierto(false);
      boton.current?.focus();
    };
    document.addEventListener('mousedown', fuera);
    document.addEventListener('keydown', tecla);
    return () => {
      document.removeEventListener('mousedown', fuera);
      document.removeEventListener('keydown', tecla);
    };
  }, [abierto]);

  // Una etiqueta eliminada mientras está marcada deja de contar.
  const marcadas = borrador.filter((id) => etiquetas.some((e) => e.id === id));
  const alLimite = marcadas.length >= TARJETA_ETIQUETAS_MAX;
  const alternar = (id: string) =>
    setBorrador(marcadas.includes(id) ? marcadas.filter((e) => e !== id) : [...marcadas, id]);
  const aplicar = () => {
    alCambiar(marcadas);
    setAbierto(false);
    boton.current?.focus();
  };

  return (
    <div ref={caja} className="wg-filtro-etiquetas" role="group" aria-label="Etiquetas">
      <button
        ref={boton}
        type="button"
        className="wg-boton"
        disabled={apagado}
        aria-haspopup="dialog"
        aria-expanded={abierto}
        onClick={() => {
          setBorrador([...elegidas]);
          setAbierto((a) => !a);
        }}
      >
        Filtrar etiqueta
      </button>
      {sinEtiquetas && <span className="wg-motivo">{SIN_ETIQUETAS}</span>}
      {!sinEtiquetas && (
        <ul className="wg-filtro-etiquetas__elegidas" aria-label="Etiquetas elegidas">
          {elegidas.length === 0 ? (
            <li>Todas las etiquetas</li>
          ) : (
            etiquetas
              .filter((e) => elegidas.includes(e.id))
              .map((e) => (
                <li key={e.id}>
                  <Muestra color={e.color_hex} />
                  {e.name}
                </li>
              ))
          )}
        </ul>
      )}
      {abierto && !apagado && (
        <div
          ref={panel}
          className="wg-flotante wg-filtro-etiquetas__panel"
          data-testid="reportes-filtro"
          role="dialog"
          aria-label="Filtrar etiqueta"
        >
          <div className="wg-filtro-etiquetas__lista">
            <label>
              <span className="wg-filtro-etiquetas__nombre">Todas las etiquetas</span>
              <input type="checkbox" checked={marcadas.length === 0} onChange={() => setBorrador([])} />
            </label>
            {etiquetas.map((e) => (
              <label key={e.id}>
                <Muestra color={e.color_hex} />
                <span className="wg-filtro-etiquetas__nombre">{e.name}</span>
                <input
                  type="checkbox"
                  checked={marcadas.includes(e.id)}
                  disabled={alLimite && !marcadas.includes(e.id)}
                  onChange={() => alternar(e.id)}
                />
              </label>
            ))}
          </div>
          <div className="wg-filtro-etiquetas__pie">
            <span className={alLimite ? 'wg-motivo' : undefined}>
              {alLimite ? textos.MAXIMO_ETIQUETAS_DEL_FILTRO : 'Hasta 3 etiquetas'}
            </span>
            <Boton principal onClick={aplicar}>
              Aplicar
            </Boton>
          </div>
        </div>
      )}
    </div>
  );
}
