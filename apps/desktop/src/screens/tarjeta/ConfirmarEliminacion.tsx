import { useCallback } from 'react';
import { useEnvioUnico } from '@/reglas/envio';
import type { CardDetail } from '@/types';
import textos from '@/types/messages.es.json';
import { Confirmacion } from '@/ui/Confirmacion/Confirmacion';
import { useNucleo } from '@/ventana_principal/VentanaPrincipal';
import { useMensajeDeResultado } from '@/ui/MensajeResultado/MensajeResultado';
import { textoDelError } from '@/ipc/textoDelError';

// M-08 Confirmación de eliminar una tarjeta (HE-07-HU05-ET01, ET02): ventana emergente sobre el Detalle de
// tarjeta (RT-02, RT-04). La tarjeta se elimina solo al confirmar (CA01).

export interface ConfirmarEliminacionProps {
  tarjeta: CardDetail;
  /** La tarjeta se eliminó: la pantalla cierra las ventanas y muestra el mensaje (CA02). */
  alEliminar: (mensaje: string) => void;
  /** «Cancelar»: cierra el mensaje y vuelve al detalle sin cambios (CA03). */
  alCancelar: () => void;
  /** La tarjeta ya no existe (DP-04). */
  alNoExistir: (mensaje: string) => void;
}

export function ConfirmarEliminacion({
  tarjeta,
  alEliminar,
  alCancelar,
  alNoExistir,
}: ConfirmarEliminacionProps) {
  const { invocar } = useNucleo();
  const mostrar = useMensajeDeResultado();
  const eliminar = useCallback(async () => {
    const r = await invocar('card_delete', { id: tarjeta.id });
    if (r.ok) alEliminar(r.result_message?.message ?? textos.TARJETA_ELIMINADA);
    else if (r.error.code === 'card.not_found') alNoExistir(textoDelError(r.error));
    // PL-14: otro fallo dice que la tarjeta no se eliminó.
    else if (r.error.code !== 'session.expired') mostrar(textos.TARJETA_NO_ELIMINADA, 'error');
  }, [alEliminar, alNoExistir, invocar, mostrar, tarjeta.id]);
  const { ejecutar } = useEnvioUnico(eliminar);
  return (
    // PL-14 (M-08): título, comillas « » (G8) y botón de la huella 204-25533.
    <Confirmacion
      titulo="Eliminar tarjeta"
      destructiva
      texto={`¿Deseas eliminar la tarjeta «${tarjeta.title}»? Esta acción no se puede deshacer.`}
      opcionPrincipal="Eliminar tarjeta"
      alConfirmar={() => void ejecutar()}
      alCancelar={alCancelar}
    />
  );
}
