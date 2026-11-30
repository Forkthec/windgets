import type { ReactNode } from 'react';
import textos from '@/types/messages.es.json';
import { Boton } from '@/ui/Boton/Boton';
import { EstadoVacio } from '@/ui/EstadoVacio/EstadoVacio';
import { Esqueleto, useEsqueleto } from '@/ui/Esqueleto/Esqueleto';

// Una sección del reporte (HE-13-HU02-ET01, D-060): su título se ve de inmediato y su contenido apenas termina su
// cálculo, sin esperar a las demás (ET16). Sin tarjetas que evaluar, el estado vacío en lugar del contenido (regla de
// vacío, ET10, ET11). Mientras calcula (ET15), el esqueleto de carga (ANIMACIONES.md A-32, docs/rediseno.md RD-110):
// solo si el cálculo pasa de 200 ms, y entonces al menos 300 ms. La sección queda `aria-busy` desde el principio. Si
// el cálculo falla (PL-07, parte 8), lo dice con «Reintentar».

export const SIN_DATOS = 'No hay datos para este rango de fechas y estos filtros.';

export interface SeccionProps {
  titulo: string;
  /** `null` mientras se calcula. */
  vacia: boolean | null;
  children?: ReactNode;
  /** El último cálculo falló. */
  fallo?: boolean;
  alReintentar?: () => void;
  testId?: string;
}

export function Seccion({ titulo, vacia, children, fallo = false, alReintentar, testId }: SeccionProps) {
  const cargando = vacia === null && !fallo;
  const esqueleto = useEsqueleto(cargando);
  let contenido: ReactNode;
  if (esqueleto) contenido = <Esqueleto />;
  else if (fallo)
    contenido = (
      <div className="wg-reportes__fallo">
        <p role="alert">{textos.REPORTE_NO_CARGA}</p>
        <Boton onClick={alReintentar}>Reintentar</Boton>
      </div>
    );
  else if (vacia === null) contenido = null;
  else if (vacia) contenido = <EstadoVacio texto={SIN_DATOS} />;
  else contenido = children;
  return (
    <section
      className="wg-seccion"
      data-testid={testId}
      aria-label={titulo}
      aria-busy={cargando || esqueleto}
    >
      <h2>{titulo}</h2>
      {contenido}
    </section>
  );
}
