import { useCallback } from 'react';
import type { AppError } from '@/types';
import { useMostrarError } from './MensajeResultado';

/**
 * ER-04 (V-01): una lectura que falla se dice. La sesión vencida ya la maneja la ventana principal, y los avisos
 * iguales no se repiten (el mismo texto se reemplaza).
 */
export function useAvisoDeLectura(): (error: AppError) => void {
  const mostrarError = useMostrarError();
  return useCallback(
    (error: AppError) => {
      if (error.code !== 'session.expired') mostrarError(error);
    },
    [mostrarError],
  );
}
