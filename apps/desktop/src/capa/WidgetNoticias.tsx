import { useEffect, useState } from 'react';
import type { Escuchar } from '@/ipc/eventos';
import type { Headline, Invoke, WidgetDataStatus } from '@/types';
import textos from '@/types/messages.es.json';
import { textoDelError } from '@/ipc/textoDelError';

// Widget Noticias en la capa (HE-04-HU06-ET02): los 5 titulares más recientes con su fuente. El dato lo trae el
// Núcleo de la caché local (IPC-WID-07) y lo actualiza con EV-20 cada 60 min, al volver la conexión o al fallar
// (ET03, ET05, ET06). Seleccionar un titular lo abre en el navegador predeterminado (HE-06-HU10).

export interface WidgetNoticiasProps {
  widgetId: string;
  invocar: Invoke;
  escuchar: Escuchar;
}

export function WidgetNoticias({ widgetId, invocar, escuchar }: WidgetNoticiasProps) {
  const [estado, setEstado] = useState<WidgetDataStatus>('ok');
  const [titulares, setTitulares] = useState<Headline[]>([]);
  // ER-04 (V-01), EC-08: lo que no se pudo leer o abrir.
  const [noAbre, setNoAbre] = useState('');

  useEffect(() => {
    let vigente = true;
    void invocar('widget_get_data', { widget_id: widgetId }).then((r) => {
      // EC-08 (C-6): si los titulares no se pueden leer, el widget lo dice.
      if (vigente && !r.ok) setNoAbre(textos.NOTICIAS_NO_DISPONIBLES);
      if (!vigente || !r.ok) return;
      setEstado(r.value.status);
      if (r.value.payload && 'headlines' in r.value.payload) setTitulares(r.value.payload.headlines);
    });
    const dejar = escuchar('widget_data_changed', (carga) => {
      if (carga.widget_id !== widgetId) return;
      setEstado(carga.status);
      if (carga.payload && 'headlines' in carga.payload) setTitulares(carga.payload.headlines);
    });
    return () => {
      vigente = false;
      dejar();
    };
  }, [escuchar, invocar, widgetId]);

  const abrir = async (url: string) => {
    const r = await invocar('system_open_url', { url });
    // EC-08: el motivo del Núcleo (el navegador no abre o el enlace no se permite).
    setNoAbre(r.ok ? '' : textoDelError(r.error));
  };

  // CA03, CA04: el aviso según el estado (RT-04).
  const aviso =
    estado === 'error'
      ? textos.NOTICIAS_NO_DISPONIBLES
      : estado === 'offline'
        ? textos.WIDGET_EXTERNO_SIN_CONEXION
        : null;
  return (
    <div className="wg-widget-noticias" data-testid="widget-noticias">
      <p className="wg-widget-noticias__cabecera">Noticias</p>
      <ul aria-label="Titulares">
        {titulares.slice(0, 5).map((t, i) => (
          <li key={t.url}>
            <button
              type="button"
              className="wg-widget-noticias__titular"
              data-testid={`noticias-titular-${i + 1}`}
              onClick={() => void abrir(t.url)}
            >
              <span>{t.title}</span> <span>{t.source}</span>
            </button>
          </li>
        ))}
      </ul>
      {aviso && <p role="status">{aviso}</p>}
      {noAbre && <p role="alert">{noAbre}</p>}
    </div>
  );
}
