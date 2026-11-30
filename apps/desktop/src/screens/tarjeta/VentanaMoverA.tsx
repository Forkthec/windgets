import { useId, useState, type FormEvent } from 'react';
import type { Column } from '@/types';
import { Boton } from '@/ui/Boton/Boton';
import { Selector } from '@/ui/Selector/Selector';
import { VentanaEmergente } from '@/ui/VentanaEmergente/VentanaEmergente';

// «Mover a» del Tablero Kanban (docs/implementacion/SPEC_Planificador.md PL-13; huella 204-2239): la ventana con el
// desplegable de columnas, que reemplaza el submenú del «⋮» de la tarjeta. La tarjeta va al final de la columna
// elegida (HE-09-HU02-ET12); con la columna en la que ya está, «Guardar» no mueve nada.

export interface VentanaMoverAProps {
  columnas: readonly Column[];
  /** Columna en la que está la tarjeta: sale elegida. */
  actual: string;
  alGuardar: (columna: string) => void;
  alCancelar: () => void;
}

export function VentanaMoverA({ columnas, actual, alGuardar, alCancelar }: VentanaMoverAProps) {
  const [elegida, setElegida] = useState(actual);
  const formulario = useId();
  return (
    <VentanaEmergente
      titulo="Mover a"
      alSalir={alCancelar}
      clase="wg-formulario-catalogo"
      acciones={
        <>
          <Boton data-testid="mover-a-cancelar" onClick={alCancelar}>
            Cancelar
          </Boton>
          <Boton principal type="submit" form={formulario} data-testid="mover-a-guardar">
            Guardar
          </Boton>
        </>
      }
    >
      <form
        id={formulario}
        className="wg-formulario"
        data-testid="mover-a"
        aria-label="Mover a"
        onSubmit={(e: FormEvent) => {
          e.preventDefault();
          // DUDA: PL-13 la columna actual no está medida. Valor usado: elegida y sin mover (docs/DUDAS.md).
          if (elegida === actual) alCancelar();
          else alGuardar(elegida);
        }}
      >
        <Selector
          etiqueta="Columna"
          opciones={columnas.map((c) => ({ valor: c.id, texto: c.name }))}
          valor={elegida}
          alCambiar={setElegida}
        />
      </form>
    </VentanaEmergente>
  );
}
