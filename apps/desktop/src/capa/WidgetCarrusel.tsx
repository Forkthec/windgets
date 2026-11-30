import { useEffect, useState } from 'react';
import { urlDeArchivo } from '@/ipc/archivos';
import type { Escuchar } from '@/ipc/eventos';
import type { CarouselConfig, Invoke } from '@/types';
import { recursoDeImagen } from './WidgetImagen';
import { WidgetNoCarga } from './WidgetNoCarga';

// Widget Carrusel de imágenes en la capa (HE-04-HU08-CA01, ET02, ET04): las imágenes una tras otra, en el orden
// elegido, cambiando cada `interval_seconds` segundos (5 por defecto).

export interface WidgetCarruselProps {
  widgetId: string;
  invocar: Invoke;
  escuchar: Escuchar;
}

export function WidgetCarrusel({ widgetId, invocar, escuchar }: WidgetCarruselProps) {
  const [urls, setUrls] = useState<string[]>([]);
  const [segundos, setSegundos] = useState(5);
  const [actual, setActual] = useState(0);
  const [fallo, setFallo] = useState(false);

  useEffect(() => {
    let vigente = true;
    const leer = async () => {
      const lista = await invocar('widget_list', {});
      if (!lista.ok) {
        if (vigente) setFallo(true);
        return;
      }
      const config = lista.value.find((w) => w.widget_id === widgetId)?.config;
      if (!config || !('items' in config)) return;
      const carrusel = config as CarouselConfig;
      const leidas: string[] = [];
      let alguna = false;
      for (const imagen of carrusel.items) {
        const recurso = recursoDeImagen(imagen);
        if (!recurso) continue;
        const archivo = await invocar('asset_resolve', recurso);
        if (!archivo.ok) alguna = true;
        else if (archivo.value.state === 'ready') leidas.push(urlDeArchivo(archivo.value.url));
      }
      if (!vigente) return;
      // Con al menos una imagen legible se sigue mostrando; sin ninguna y con un fallo, se dice.
      setFallo(alguna && leidas.length === 0);
      setUrls(leidas);
      setSegundos(carrusel.interval_seconds ?? 5);
    };
    void leer();
    const dejar = escuchar('widgets_changed', () => void leer());
    return () => {
      vigente = false;
      dejar();
    };
  }, [escuchar, invocar, widgetId]);

  useEffect(() => {
    if (urls.length < 2) return;
    const id = setInterval(() => setActual((i) => (i + 1) % urls.length), segundos * 1000);
    return () => clearInterval(id);
  }, [segundos, urls.length]);

  const posicion = actual % Math.max(urls.length, 1);
  const url = urls[posicion];
  if (fallo) return <WidgetNoCarga />;
  return url ? (
    <div className="wg-widget-carrusel" data-testid="widget-carrusel">
      <img
        className="wg-widget-imagen"
        src={url}
        alt=""
        style={{ width: '100%', height: '100%', objectFit: 'cover' }}
      />
      {/* EC-09: «2 de 10». */}
      {urls.length > 1 && (
        <span className="wg-widget-carrusel__contador" data-testid="carrusel-contador">
          {`${posicion + 1} de ${urls.length}`}
        </span>
      )}
    </div>
  ) : null;
}
