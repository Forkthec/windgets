import { useState } from 'react';
import { VentanaEmergente } from '@/ui/VentanaEmergente/VentanaEmergente';

// «Programar» (docs/implementacion/SPEC_Planificador.md PL-06, parte 6, S7, RNF-30; pieza PL-06t): el camino con
// teclado para poner una tarjeta en un bloque. Una lista de los bloques libres que no han pasado: ↑ y ↓ eligen, Enter
// asigna y Esc cierra sin escribir. Una tarjeta con bloque ofrece además «Quitar del horario». Los errores son los
// mismos del arrastre.

/** La opción que no es un bloque: quitar la tarjeta del horario (IPC-CARD-11). */
const QUITAR = 'quitar';

export interface ProgramarProps {
  /** Los bloques libres y no pasados: su hora y su texto «HH:00 – HH:00». */
  bloques: { hora: number; texto: string }[];
  /** La tarjeta ya está en un bloque. */
  conBloque: boolean;
  alAsignar: (hora: number) => void;
  alQuitar: () => void;
  alCerrar: () => void;
}

export function Programar({ bloques, conBloque, alAsignar, alQuitar, alCerrar }: ProgramarProps) {
  const opciones = [
    ...bloques.map((b) => ({ valor: String(b.hora), texto: b.texto })),
    ...(conBloque ? [{ valor: QUITAR, texto: 'Quitar del horario' }] : []),
  ];
  const [elegida, setElegida] = useState(opciones[0]?.valor ?? '');
  const aplicar = (valor: string) => {
    if (valor === QUITAR) alQuitar();
    else if (valor) alAsignar(Number(valor));
  };
  return (
    <VentanaEmergente titulo="Programar" alSalir={alCerrar} clase="wg-programar">
      {/* Una lista nativa: la ventana le da el foco y trae el recorrido con las flechas. Con 1 fila sería un
          desplegable. */}
      <select
        className="wg-programar__lista"
        data-testid="agenda-programar"
        aria-label="Bloques libres"
        size={Math.max(2, Math.min(8, opciones.length))}
        value={elegida}
        onChange={(e) => setElegida(e.target.value)}
        onKeyDown={(e) => {
          if (e.key !== 'Enter') return;
          e.preventDefault();
          aplicar(e.currentTarget.value);
        }}
        onDoubleClick={(e) => aplicar(e.currentTarget.value)}
      >
        {opciones.map((o) => (
          <option key={o.valor} value={o.valor}>
            {o.texto}
          </option>
        ))}
      </select>
    </VentanaEmergente>
  );
}
