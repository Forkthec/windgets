import type { AppError } from '@/types';
import textos from '@/types/messages.es.json';

/** C-6 de `SPEC_Escritorio_y_capa.md`: lo borrado se nombra; cualquier otro fallo al escribir, el aviso general. */
export function avisoDeEscritura(error: AppError): string {
  return error.code === 'card.not_found' || error.code === 'column.not_found'
    ? error.message
    : textos.SERVICIO_NO_DISPONIBLE;
}
