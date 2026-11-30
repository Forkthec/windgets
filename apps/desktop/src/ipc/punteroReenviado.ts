import { isTauri } from '@tauri-apps/api/core';
import { listen } from '@tauri-apps/api/event';

// EV-31 `pointer_moved` (EV-31, EC-04, EC-08): la capa no recibe el mouse (D-186), así que el Núcleo le reenvía dónde
// está el puntero cuando pasa sobre un widget interactivo, en coordenadas de la capa como EV-18.

export interface PunteroReenviado {
  x: number;
  y: number;
  monitor_id: string;
  /** `false` llega una sola vez, al salir de los widgets. */
  inside: boolean;
}

export type EscucharPuntero = (alRecibir: (puntero: PunteroReenviado) => void) => () => void;

// Fuera de Tauri no llega ningún evento: el navegador ya tiene su `:hover`.
export const escucharPunteroReenviado: EscucharPuntero = (alRecibir) => {
  if (!isTauri()) return () => {};
  let dejar: (() => void) | undefined;
  let cancelado = false;
  void listen<PunteroReenviado>('pointer_moved', (e) => alRecibir(e.payload)).then((quitar) => {
    if (cancelado) quitar();
    else dejar = quitar;
  });
  return () => {
    cancelado = true;
    dejar?.();
  };
};

/** Lo que cambia con el puntero encima: un día del Calendario y un titular de Noticias. */
const CON_PUNTERO_ENCIMA = '.wg-calendario-widget__dia, .wg-widget-noticias__titular';
export const CLASE_ENCIMA = 'wg-encima';

/** Marca el elemento que está bajo el puntero y desmarca el anterior. */
export function marcarEncima(
  puntero: PunteroReenviado,
  elementoEn: (x: number, y: number) => Element | null = (x, y) => document.elementFromPoint?.(x, y) ?? null,
): void {
  const nuevo = puntero.inside
    ? (elementoEn(puntero.x, puntero.y)?.closest(CON_PUNTERO_ENCIMA) ?? null)
    : null;
  for (const antes of document.querySelectorAll(`.${CLASE_ENCIMA}`)) {
    if (antes !== nuevo) antes.classList.remove(CLASE_ENCIMA);
  }
  nuevo?.classList.add(CLASE_ENCIMA);
}
