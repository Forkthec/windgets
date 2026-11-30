import { useEffect, useRef, useState } from 'react';
import textos from '@/types/messages.es.json';
import { Boton } from '@/ui/Boton/Boton';

// «Escribir año» (docs/implementacion/SPEC_Planificador.md PL-05; huella 219-14757; pieza PL-05): el campo «Año» con
// un teclado numérico en pantalla. «Listo» o Enter entregan lo escrito; «Cancelar» y Esc lo descartan. El rango de
// años no produce error: lo aplica «Mes y año» dejando sus meses deshabilitados (RD-77).

const DIGITOS = ['1', '2', '3', '4', '5', '6', '7', '8', '9'];
const LARGO = 4;

export interface EscribirAnioProps {
  /** El año con el que se abre. */
  inicial: string;
  alListo: (texto: string) => void;
  alCancelar: () => void;
}

export function EscribirAnio({ inicial, alListo, alCancelar }: EscribirAnioProps) {
  const [texto, setTexto] = useState(inicial);
  const campo = useRef<HTMLInputElement>(null);
  // El foco entra al campo con el año seleccionado: escribirlo con el teclado físico lo reemplaza.
  useEffect(() => {
    campo.current?.focus();
    campo.current?.select();
  }, []);
  // DUDA: PL-05 no define qué hace una tecla con los 4 dígitos escritos. Valor usado: nada (docs/DUDAS.md).
  const escribir = (digito: string) => setTexto((t) => (t.length < LARGO ? t + digito : t));
  const tecla = (digito: string) => (
    <button key={digito} type="button" className="wg-escribir-anio__tecla" onClick={() => escribir(digito)}>
      {digito}
    </button>
  );

  return (
    <div
      className="wg-flotante wg-escribir-anio"
      data-testid="mes-anio-escribir"
      role="dialog"
      aria-label="Elegir año"
    >
      <h3>Elegir año</h3>
      <input
        ref={campo}
        className="wg-campo__entrada wg-escribir-anio__campo"
        data-testid="elegir-anio"
        aria-label="Año"
        aria-describedby="wg-escribir-anio-ayuda"
        inputMode="numeric"
        maxLength={LARGO}
        value={texto}
        onChange={(e) => setTexto(e.target.value.replace(/\D/g, '').slice(0, LARGO))}
        onKeyDown={(e) => {
          if (e.key !== 'Enter') return;
          e.preventDefault();
          alListo(texto);
        }}
      />
      <p id="wg-escribir-anio-ayuda" className="wg-escribir-anio__ayuda">
        {textos.AYUDA_ESCRIBIR_ANIO}
      </p>
      <div className="wg-escribir-anio__teclas">
        {DIGITOS.map(tecla)}
        <button
          type="button"
          className="wg-escribir-anio__tecla"
          onClick={() => setTexto((t) => t.slice(0, -1))}
        >
          Borrar
        </button>
        {tecla('0')}
        <Boton principal className="wg-escribir-anio__listo" onClick={() => alListo(texto)}>
          Listo
        </Boton>
      </div>
      <Boton className="wg-escribir-anio__cancelar" onClick={alCancelar}>
        Cancelar
      </Boton>
    </div>
  );
}
