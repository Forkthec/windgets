import { useEffect, useRef, useState, type KeyboardEvent as EventoDeTeclado } from 'react';
import { MESES, nombreDelMes } from './mes';
import { NombreEmergente } from '@/ui/NombreEmergente/NombreEmergente';
import { EscribirAnio } from './EscribirAnio';

// Selector «Mes y año» del Calendario (docs/rediseno_final_prototipos.md §6.3; rediseno_final_backend.md §4.6;
// docs/rediseno.md RD-77): el título del mes es un botón que abre una cuadrícula de 12 meses con el año, que se
// cambia con ‹ › o se escribe en «Escribir año» (PL-05; A-09: de 1970 a 2100). Elegir un mes lo abre en la vista
// mensual. Es solo navegación: usa el mismo `calendar_get_month`. Las flechas recorren los meses y Esc cierra.

export const ANIO_MINIMO = 1970;
export const ANIO_MAXIMO = 2100;

const MESES_CORTOS = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];

/** Cuántos meses avanza cada flecha en la cuadrícula de 4 columnas. */
const PASOS: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -4, ArrowDown: 4 };

export interface SelectorMesAnioProps {
  anio: number;
  mes: number;
  alElegir: (anio: number, mes: number) => void;
}

export function SelectorMesAnio({ anio, mes, alElegir }: SelectorMesAnioProps) {
  const [abierto, setAbierto] = useState(false);
  const [escribiendo, setEscribiendo] = useState(false);
  const [texto, setTexto] = useState(String(anio));
  const caja = useRef<HTMLDivElement>(null);
  const botonTitulo = useRef<HTMLButtonElement>(null);
  const botonAnio = useRef<HTMLButtonElement>(null);
  // Al volver de «Escribir año» el foco regresa al campo del año.
  const volver = useRef(false);
  useEffect(() => setTexto(String(anio)), [anio, abierto]);
  useEffect(() => {
    if (escribiendo || !volver.current) return;
    volver.current = false;
    botonAnio.current?.focus();
  }, [escribiendo]);
  const cerrarEscritura = () => {
    volver.current = true;
    setEscribiendo(false);
  };
  useEffect(() => {
    if (!abierto) return;
    const cerrar = () => {
      setAbierto(false);
      setEscribiendo(false);
    };
    const fuera = (e: MouseEvent) => {
      if (caja.current && !caja.current.contains(e.target as Node)) cerrar();
    };
    const tecla = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      // Esc sale primero de «Escribir año»; en «Mes y año», cierra y devuelve el foco a su botón.
      e.preventDefault();
      if (escribiendo) {
        cerrarEscritura();
        return;
      }
      cerrar();
      botonTitulo.current?.focus();
    };
    document.addEventListener('mousedown', fuera);
    document.addEventListener('keydown', tecla);
    return () => {
      document.removeEventListener('mousedown', fuera);
      document.removeEventListener('keydown', tecla);
    };
  }, [abierto, escribiendo]);

  const numero = Number(texto);
  // A-09: solo años de 1970 a 2100; con otro valor los meses quedan deshabilitados.
  const valido = /^\d{4}$/.test(texto) && numero >= ANIO_MINIMO && numero <= ANIO_MAXIMO;
  const mover = (paso: number) => {
    const base = valido ? numero : anio;
    setTexto(String(Math.min(ANIO_MAXIMO, Math.max(ANIO_MINIMO, base + paso))));
  };
  const recorrer = (e: EventoDeTeclado<HTMLDivElement>) => {
    const paso = PASOS[e.key];
    if (paso === undefined) return;
    const meses = Array.from(e.currentTarget.querySelectorAll('button'));
    const destino = meses[meses.indexOf(e.target as HTMLButtonElement) + paso];
    if (!destino) return;
    e.preventDefault();
    destino.focus();
  };

  return (
    <div ref={caja} className="wg-selector-mes">
      <h2 className="wg-calendario__titulo">
        <NombreEmergente texto="Elegir mes y año">
          <button
            ref={botonTitulo}
            type="button"
            className="wg-boton-titulo"
            aria-expanded={abierto}
            aria-haspopup="dialog"
            onClick={() => {
              setAbierto((a) => !a);
              setEscribiendo(false);
            }}
          >
            {nombreDelMes(anio, mes)}
          </button>
        </NombreEmergente>
      </h2>
      {abierto && escribiendo && (
        <EscribirAnio
          inicial={texto}
          alListo={(escrito) => {
            // Sin nada escrito se queda el año que había.
            if (escrito) setTexto(escrito);
            cerrarEscritura();
          }}
          alCancelar={cerrarEscritura}
        />
      )}
      {abierto && !escribiendo && (
        <div
          className="wg-flotante wg-selector-mes__flotante"
          data-testid="mes-anio"
          role="dialog"
          aria-label="Mes y año"
        >
          <div className="wg-fila wg-selector-mes__anio" data-testid="mes-anio-anio">
            <span id="wg-selector-mes-anio" className="wg-selector-mes__rotulo">
              Año
            </span>
            <NombreEmergente texto="Año anterior">
              <button
                type="button"
                className="wg-icono-boton"
                aria-label="Año anterior"
                disabled={valido && numero <= ANIO_MINIMO}
                onClick={() => mover(-1)}
              >
                ‹
              </button>
            </NombreEmergente>
            <button
              ref={botonAnio}
              id="wg-selector-mes-valor"
              type="button"
              className="wg-selector-mes__valor"
              aria-haspopup="dialog"
              aria-labelledby="wg-selector-mes-anio wg-selector-mes-valor"
              onClick={() => setEscribiendo(true)}
            >
              {texto}
            </button>
            <NombreEmergente texto="Año siguiente">
              <button
                type="button"
                className="wg-icono-boton"
                aria-label="Año siguiente"
                disabled={valido && numero >= ANIO_MAXIMO}
                onClick={() => mover(1)}
              >
                ›
              </button>
            </NombreEmergente>
          </div>
          <div className="wg-selector-mes__meses" data-testid="mes-anio-meses" onKeyDown={recorrer}>
            {MESES_CORTOS.map((corto, i) => (
              <button
                key={corto}
                type="button"
                className="wg-segmentado__opcion"
                aria-label={MESES[i]}
                aria-pressed={valido && numero === anio && i === mes}
                disabled={!valido}
                onClick={() => {
                  alElegir(numero, i);
                  setAbierto(false);
                  botonTitulo.current?.focus();
                }}
              >
                {corto}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
