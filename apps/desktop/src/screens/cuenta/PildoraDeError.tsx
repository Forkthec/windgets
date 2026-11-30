import { IconoProhibido } from '@/ui/Iconos/Iconos';
import { type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { ATRIBUTO_SIN_INERTE } from '@/ui/MensajeResultado/MensajeResultado';

export interface PildoraDeErrorProps {
  /** El mensaje de la causa y, si las tiene, sus acciones. */
  children: ReactNode;
  alCerrar: () => void;
}

// AC-03 y AC-04 (G4, G5): un error del servidor o de Google en las pantallas de cuenta es una píldora con ícono y
// «×», que no se cierra sola. La franja queda solo para «sin conexión».
export function PildoraDeError({ children, alCerrar }: PildoraDeErrorProps) {
  return createPortal(
    <div className="wg-resultados" {...{ [ATRIBUTO_SIN_INERTE]: '' }}>
      <div className="wg-resultado wg-resultado--error wg-fila" data-testid="login-pildora">
        <span className="wg-resultado__icono" aria-hidden="true" data-testid="login-pildora-icono">
          <IconoProhibido />
        </span>
        <span className="wg-resultado__texto" role="alert" data-testid="login-pildora-texto">
          {children}
        </span>
        <button
          type="button"
          className="wg-resultado__cerrar"
          aria-label="Cerrar mensaje"
          data-testid="login-pildora-cerrar"
          onClick={alCerrar}
        >
          ×
        </button>
      </div>
    </div>,
    document.body,
  );
}
