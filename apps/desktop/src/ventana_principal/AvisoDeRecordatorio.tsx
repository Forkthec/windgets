import { useEffect } from 'react';
import textos from '@/types/messages.es.json';
import { useMensajeDeResultado } from '@/ui/MensajeResultado/MensajeResultado';
import { useNucleo } from './VentanaPrincipal';

// PL-EV32 (PR-EV32; EV-32 `card_reminder_due`): al empezar el bloque horario de una tarjeta, la ventana principal lo
// avisa con un mensaje de Información. La notificación de Windows es EC-15.
export function AvisoDeRecordatorio() {
  const { escuchar } = useNucleo();
  const mostrar = useMensajeDeResultado();

  useEffect(
    () =>
      escuchar('card_reminder_due', ({ title }) => {
        mostrar(textos.RECORDATORIO_DE_TARJETA.replace('<título>', title), 'info');
      }),
    [escuchar, mostrar],
  );

  return null;
}
