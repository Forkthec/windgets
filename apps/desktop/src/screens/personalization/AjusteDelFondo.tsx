import { useCallback, useEffect, useState } from 'react';
import { useAvisoDeLectura } from '@/ui/MensajeResultado/useAvisoDeLectura';
import type { Escuchar } from '@/ipc/eventos';
import type { Invoke, WallpaperFit, WallpaperFitSettings } from '@/types';
import { Selector } from '@/ui/Selector/Selector';
import { textoDelError } from '@/ipc/textoDelError';
import textos from '@/types/messages.es.json';

// HE-02-HU14 (P29) · Ajuste de la imagen de fondo en cada monitor, como en Windows. Es propio de este computador:
// se guarda y se pinta al elegirlo, sin «Guardar» ni «Aplicar» (no es parte del tema). Hasta 6 monitores; los demás
// usan el ajuste del principal (CA06).

export const AJUSTES: { valor: WallpaperFit; texto: string }[] = [
  { valor: 'fill', texto: 'Rellenar' },
  { valor: 'fit', texto: 'Ajustar' },
  { valor: 'stretch', texto: 'Expandir' },
  { valor: 'tile', texto: 'Mosaico' },
  { valor: 'center', texto: 'Centrar' },
  { valor: 'span', texto: 'Extender' },
];

export interface AjusteDelFondoProps {
  invocar: Invoke;
  escuchar: Escuchar;
}

export function AjusteDelFondo({ invocar, escuchar }: AjusteDelFondoProps) {
  const [ajustes, setAjustes] = useState<WallpaperFitSettings | null>(null);
  const [mensaje, setMensaje] = useState<{ monitor: string; texto: string } | null>(null);

  const avisarLectura = useAvisoDeLectura();
  const leer = useCallback(async () => {
    const r = await invocar('wallpaper_fit_get', {});
    if (r.ok) setAjustes(r.value);
    else avisarLectura(r.error);
  }, [avisarLectura, invocar]);

  useEffect(() => {
    void leer();
    // EV-17: al conectar o desconectar un monitor, la lista se actualiza (CA07).
    return escuchar('monitors_changed', () => void leer());
  }, [escuchar, leer]);

  const elegir = async (monitor_id: string, fit: WallpaperFit) => {
    const r = await invocar('wallpaper_fit_set', { monitor_id, fit });
    if (!r.ok) {
      // CA06, CA07: el motivo va junto al monitor y la lista se vuelve a leer.
      setMensaje({ monitor: monitor_id, texto: textoDelError(r.error) });
      void leer();
      return;
    }
    setMensaje(null);
    setAjustes(r.value);
  };

  if (!ajustes || ajustes.monitors.length === 0) return null;
  const varios = ajustes.monitors.length + ajustes.other_monitors > 1;
  return (
    <div role="group" aria-label="Ajuste de la imagen por monitor">
      {ajustes.monitors.map((m) => (
        <Selector
          key={m.monitor_id}
          etiqueta={`Ajuste del monitor ${m.number}${m.is_primary ? ' (principal)' : ''}`}
          valor={m.fit}
          // Extender necesita más de un monitor.
          opciones={AJUSTES.filter((a) => varios || a.valor !== 'span')}
          alCambiar={(fit) => void elegir(m.monitor_id, fit as WallpaperFit)}
          mensaje={mensaje?.monitor === m.monitor_id ? mensaje.texto : undefined}
        />
      ))}
      {ajustes.monitors.some((m) => m.fit === 'span') && (
        <p>Extender pone una sola imagen sobre todos los monitores.</p>
      )}
      {ajustes.other_monitors > 0 && (
        // PW-08 (2180:33358): nota en línea, no un aviso flotante.
        <p className="wg-wallpaper__nota" aria-live="polite">
          {textos.MONITOR_NO_AJUSTABLE}
        </p>
      )}
    </div>
  );
}
