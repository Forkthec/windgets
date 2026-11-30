import { useEffect, useState } from 'react';
import type { Escuchar } from '@/ipc/eventos';
import type { Invoke, PreferenceAppDensity } from '@/types';

/**
 * La densidad de la cuenta (PL-DENS; PR-DENS): «Compacta» por defecto y mientras no se pueda leer. La elige
 * Configuración; cada pantalla la lee al abrirse y la sigue con `preference_changed`.
 */
export function useDensidad(invocar: Invoke, escuchar: Escuchar): PreferenceAppDensity {
  const [densidad, setDensidad] = useState<PreferenceAppDensity>('compact');
  useEffect(() => {
    let vigente = true;
    void invocar('preference_get', {}).then((r) => {
      if (vigente && r.ok && r.value?.app_density) setDensidad(r.value.app_density);
    });
    const dejar = escuchar('preference_changed', (c) => {
      if (c.app_density) setDensidad(c.app_density);
    });
    return () => {
      vigente = false;
      dejar();
    };
  }, [escuchar, invocar]);
  return densidad;
}
