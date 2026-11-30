import { useEffect, useState } from 'react';
import type { Escuchar } from '@/ipc/eventos';
import type { Invoke } from '@/types';
import textos from '@/types/messages.es.json';

// Widget Texto en la capa (HE-04-HU10-CA01, CA04; ET04, D-041): el texto con la tipografía del tema (fuente y
// tamaño) y el color del texto del tema, que la capa aplica a todos los widgets como variables CSS (HE-03-HU06-ET04).

export interface WidgetTextoProps {
  widgetId: string;
  invocar: Invoke;
  escuchar: Escuchar;
}

export function WidgetTexto({ widgetId, invocar, escuchar }: WidgetTextoProps) {
  // `null` mientras no se ha leído; EC-10 distingue la nota vacía de la lectura que falla.
  const [texto, setTexto] = useState<string | null>(null);
  const [fallo, setFallo] = useState(false);

  useEffect(() => {
    let vigente = true;
    const leer = async () => {
      const lista = await invocar('widget_list', {});
      if (!vigente) return;
      setFallo(!lista.ok);
      if (!lista.ok) return;
      const config = lista.value.find((w) => w.widget_id === widgetId)?.config;
      setTexto(config && 'text' in config ? config.text : '');
    };
    void leer();
    // EV-12: al configurar el texto (HE-04-HU12).
    const dejar = escuchar('widgets_changed', () => void leer());
    return () => {
      vigente = false;
      dejar();
    };
  }, [escuchar, invocar, widgetId]);

  return (
    <div className="wg-widget-texto" data-testid="widget-texto">
      <h2 className="wg-widget__rotulo" data-testid="texto-rotulo">
        Texto personal
      </h2>
      {fallo && <p role="alert">{textos.WIDGET_NO_CARGA}</p>}
      {texto !== null && (
        <p className="wg-widget-texto__cuerpo" data-testid="texto-cuerpo">
          {texto || textos.NOTA_VACIA}
        </p>
      )}
    </div>
  );
}
