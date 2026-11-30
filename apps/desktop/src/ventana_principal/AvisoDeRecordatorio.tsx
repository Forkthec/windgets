import { useEffect, useRef } from 'react';
import textos from '@/types/messages.es.json';
import { useMensajeDeResultado } from '@/ui/MensajeResultado/MensajeResultado';
import { useNucleo } from './VentanaPrincipal';

// PL-EV32 (PR-EV32; EV-32 `card_reminder_due`): al empezar el bloque horario de una tarjeta, la ventana principal lo
// avisa con un mensaje de Información. Con la ventana oculta, el Núcleo usa la notificación de Windows (EC-15r).
export function AvisoDeRecordatorio() {
  const { escuchar } = useNucleo();
  const mostrar = useMensajeDeResultado();

  // S10: el aviso de las notificaciones bloqueadas sale una vez por sesión.
  const avisado = useRef(false);
  useEffect(
    () =>
      escuchar('card_reminder_due', ({ title, notifications_blocked }) => {
        mostrar(textos.RECORDATORIO_DE_TARJETA.replace('<título>', title), 'info');
        if (notifications_blocked && !avisado.current) {
          avisado.current = true;
          mostrar(textos.NOTIFICACIONES_BLOQUEADAS, 'advertencia');
        }
      }),
    [escuchar, mostrar],
  );

  return null;
}
