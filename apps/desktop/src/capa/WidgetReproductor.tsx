import { IconoAnterior, IconoNota, IconoPausa, IconoReproducir, IconoSiguiente } from '@/ui/Iconos/Iconos';
import { useEffect, useState } from 'react';
import type { Escuchar } from '@/ipc/eventos';
import type { Invoke, MediaSession } from '@/types';
import textos from '@/types/messages.es.json';
import { avisoDeEscritura } from './avisoDeEscritura';

// Widget Reproductor de música en la capa (HE-04-HU11-ET03; D-175): el título, el artista y la carátula (o un ícono
// genérico, CA05) de la sesión actual de Windows, con reproducir/pausar, anterior y siguiente. Se actualiza con
// EV-19 en menos de 5 s (ET08). Es un widget local: no muestra avisos de conexión (CA06).

export interface WidgetReproductorProps {
  invocar: Invoke;
  escuchar: Escuchar;
}

export function WidgetReproductor({ invocar, escuchar }: WidgetReproductorProps) {
  const [sesion, setSesion] = useState<MediaSession | null>(null);

  // EC-11, parte 8 (C-6): si la sesión no se puede leer, el widget lo dice.
  const [fallo, setFallo] = useState(false);
  // ER-04 (V-01): un control que no responde lo dice en el widget.
  const [aviso, setAviso] = useState('');
  const controlar = async (orden: 'media_skip_previous' | 'media_toggle_play_pause' | 'media_skip_next') => {
    const r = await invocar(orden, {});
    setAviso(r.ok ? '' : avisoDeEscritura(r.error));
  };

  useEffect(() => {
    let vigente = true;
    void invocar('media_get_session', {}).then((r) => {
      if (!vigente) return;
      if (r.ok) setSesion(r.value);
      setFallo(!r.ok);
    });
    const dejar = escuchar('media_session_changed', (nueva) => {
      setSesion(nueva);
      setFallo(false);
    });
    return () => {
      vigente = false;
      dejar();
    };
  }, [escuchar, invocar]);

  const hay = sesion?.has_session ?? false;
  return (
    <div
      className={`wg-widget-reproductor${hay ? '' : ' wg-widget-reproductor--sin-musica'}`}
      data-testid="widget-reproductor"
    >
      {fallo ? (
        <p role="alert">{textos.WIDGET_NO_CARGA}</p>
      ) : hay ? (
        <div className="wg-fila wg-widget-reproductor__pista" data-testid="reproductor-pista">
          {sesion?.thumbnail_url ? (
            <img src={sesion.thumbnail_url} alt="" width={64} height={64} />
          ) : (
            <span role="img" aria-label="Música" className="wg-widget-reproductor__icono">
              <IconoNota />
            </span>
          )}
          <div>
            <p>{sesion?.title ?? ''}</p>
            <p>{sesion?.artist ?? ''}</p>
          </div>
        </div>
      ) : (
        <p data-testid="reproductor-sin-musica">{textos.SIN_MUSICA}</p>
      )}
      {aviso && <p role="alert">{aviso}</p>}
      {/* ET07: sin sesión, los controles deshabilitados (RT-04). */}
      <div className="wg-fila wg-widget-reproductor__controles">
        <button
          type="button"
          data-testid="reproductor-anterior"
          aria-label="Anterior"
          disabled={!hay || !sesion?.can_previous}
          onClick={() => void controlar('media_skip_previous')}
        >
          <IconoAnterior />
        </button>
        <button
          type="button"
          className="wg-widget-reproductor__play"
          data-testid="reproductor-play"
          aria-label={sesion?.status === 'playing' ? 'Pausar' : 'Reproducir'}
          disabled={!hay || !sesion?.can_play_pause}
          onClick={() => void controlar('media_toggle_play_pause')}
        >
          {sesion?.status === 'playing' ? <IconoPausa /> : <IconoReproducir />}
        </button>
        <button
          type="button"
          data-testid="reproductor-siguiente"
          aria-label="Siguiente"
          disabled={!hay || !sesion?.can_next}
          onClick={() => void controlar('media_skip_next')}
        >
          <IconoSiguiente />
        </button>
      </div>
    </div>
  );
}
