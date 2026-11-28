import { useEffect, useState, type ReactNode } from 'react';
import type { SyncState, SyncStatus } from '@/types';
import { IconoAlerta, IconoSincronizado, IconoSincronizando, IconoSinConexion } from '@/ui/Iconos/Iconos';
import { useMensajeDeResultado } from '@/ui/MensajeResultado/MensajeResultado';
import { useNucleo } from './VentanaPrincipal';

// P-SIN-01 Indicador de sincronización: siempre visible junto al menú principal (interfaz.md; EV-04, D-203). Lo
// construyen HE-15-HU01 a HU03 y HE-16-HU01. El estado lo calcula el Núcleo (IPC-SYNC-01, EV-04).

// HE-15-HU01-ET03, ET05. MB-04 (L4-10) y C-19 (V-02): el error es «Error de sincronización», con los pendientes
// detrás como en el Figma.
const TEXTO: Record<SyncState, string> = {
  synced: 'Sincronizado',
  syncing: 'Sincronizando…',
  offline: 'Sin conexión',
  error: 'Error de sincronización',
};

// MB-04 (F0b `2003:187`, `2251:4951`, `80:57`; MB-28): un ícono de 16 por estado, 6 px a la izquierda del texto. El
// de «Sincronizando…» gira (A-31) y queda fijo con «reducir movimiento».
const ICONO: Record<SyncState, () => ReactNode> = {
  synced: () => <IconoSincronizado />,
  syncing: () => <IconoSincronizando />,
  offline: () => <IconoSinConexion />,
  error: () => <IconoAlerta />,
};

// HE-15-HU02-ET05.
export const AVISO_SIN_CONEXION =
  'Estás sin conexión. Tus cambios se guardarán y se sincronizarán al reconectarte.';

// HE-15-HU03-ET09.
export const SINCRONIZADOS = 'Tus cambios se sincronizaron.';
// HE-15-HU03-CA02, CA05, CA06 (EV-06).
export const CONFLICTOS = 'Algunas tarjetas se actualizaron con cambios más recientes de otro computador.';

/**
 * MB-04 (gana el Figma sobre HE-15-HU02-ET11): los pendientes van en el mismo texto, tras «·»: «· 2 pendientes»; con
 * 1, en singular (D-160); con 0, nada.
 */
export function textoDePendientes(cantidad: number): string | null {
  if (cantidad <= 0) return null;
  return cantidad === 1 ? '1 pendiente' : `${cantidad} pendientes`;
}

export function IndicadorSincronizacion() {
  const { invocar, escuchar } = useNucleo();
  const mostrarResultado = useMensajeDeResultado();
  const [estado, setEstado] = useState<SyncStatus | null>(null);

  useEffect(() => {
    let vigente = true;
    void invocar('sync_get_status', {}).then((r) => {
      if (vigente && r.ok) setEstado(r.value);
    });
    const dejar = escuchar('sync_status_changed', setEstado);
    return () => {
      vigente = false;
      dejar();
    };
  }, [escuchar, invocar]);

  // HE-15-HU02-ET05: al perder la conexión, el aviso (mensaje de resultado, RT-04).
  useEffect(
    () =>
      escuchar('connectivity_changed', (carga) => {
        if (!carga.online) {
          mostrarResultado(AVISO_SIN_CONEXION);
          setEstado((e) => (e ? { ...e, status: 'offline' } : e));
        }
      }),
    [escuchar, mostrarResultado],
  );

  // HE-15-HU03: al terminar de sincronizar los cambios hechos offline (EV-05) y cuando la nube conservó una
  // versión más reciente de una tarjeta (EV-06).
  useEffect(() => {
    const dejarCompletado = escuchar('sync_completed', (carga) => {
      if (carga.after_reconnect) mostrarResultado(SINCRONIZADOS);
    });
    const dejarConflictos = escuchar('sync_conflicts_resolved', (carga) => {
      if (carga.count > 0) mostrarResultado(CONFLICTOS);
    });
    return () => {
      dejarCompletado();
      dejarConflictos();
    };
  }, [escuchar, mostrarResultado]);

  // Un estado que no es de `SyncState` no dibuja nada (antes tampoco tenía texto) en vez de romper la ventana.
  if (!estado || !Object.hasOwn(ICONO, estado.status)) return null;
  // MB-04: «Sincronizado» no lleva pendientes; los demás estados, si los hay.
  const pendientes = estado.status === 'synced' ? null : textoDePendientes(estado.pending_count);
  const texto = pendientes ? `${TEXTO[estado.status]} · ${pendientes}` : TEXTO[estado.status];
  return (
    <div
      className="wg-indicador-sincronizacion"
      role="status"
      aria-label="Indicador de sincronización"
      data-testid="indicador-sincronizacion"
    >
      <span className="wg-indicador-sincronizacion__icono" data-testid="indicador-icono">
        {ICONO[estado.status]()}
      </span>
      {/* A-36: la clave cambia con el estado, así el texto nuevo entra con su fundido. */}
      <span key={estado.status} className="wg-indicador-sincronizacion__estado" data-testid="indicador-texto">
        {texto}
      </span>
    </div>
  );
}
