import type { ReactNode } from 'react';
import { IconoRegresar } from '@/ui/Iconos/Iconos';
import { MigaDePan, type NivelDeMiga } from '@/ui/MigaDePan/MigaDePan';
import { NombreEmergente } from '@/ui/NombreEmergente/NombreEmergente';

// docs/rediseno.md RD-16 a RD-18 y AC-ESC (Figma «01 · Acceso», huellas 84-x): dentro de la nota centrada, la miga de
// pan arriba, «Regresar» como flecha junto al título, el subtítulo, y al final el botón principal.

export interface PasoCentradoProps {
  /** Nombre accesible del paso (región). */
  nombre: string;
  /** Miga de pan (RT-03), con «/» entre niveles como en el Figma. */
  niveles: readonly NivelDeMiga[];
  titulo: string;
  subtitulo: string;
  /** Vuelve al paso o la pantalla anterior sin completar la acción (RT-03-ET05). */
  alRegresar: () => void;
  /** El prefijo de los `data-testid` del paso (AC-05 a AC-08): `<prefijo>-titulo` y `<prefijo>-subtitulo`. */
  prefijo?: 'verificar' | 'recuperar' | 'codigo' | 'nueva';
  children: ReactNode;
}

export function PasoCentrado({
  nombre,
  niveles,
  titulo,
  subtitulo,
  alRegresar,
  prefijo,
  children,
}: PasoCentradoProps) {
  return (
    <section className="wg-paso-centrado" aria-label={nombre}>
      <MigaDePan niveles={niveles} separador="/" />
      <div className="wg-paso-centrado__encabezado">
        <NombreEmergente texto="Regresar">
          <button
            type="button"
            className="wg-paso-centrado__regresar"
            data-testid="cuenta-regresar"
            aria-label="Regresar"
            onClick={alRegresar}
          >
            <IconoRegresar />
          </button>
        </NombreEmergente>
        <h1 className="wg-nota__titulo" data-testid={prefijo && `${prefijo}-titulo`}>
          {titulo}
        </h1>
      </div>
      <p className="wg-nota__subtitulo" data-testid={prefijo && `${prefijo}-subtitulo`}>
        {subtitulo}
      </p>
      {children}
    </section>
  );
}

export interface AccionesDelPasoProps {
  /** El botón principal del paso. */
  children: ReactNode;
  /** Sin conexión: por qué el botón principal está deshabilitado (RD-18). */
  motivoSinConexion?: string | null;
}

/** El botón principal, abajo a la derecha (RD-17, AC-ESC). */
export function AccionesDelPaso({ children, motivoSinConexion }: AccionesDelPasoProps) {
  return (
    <>
      <div className="wg-acciones">{children}</div>
      {motivoSinConexion && <p className="wg-acciones__motivo">{motivoSinConexion}</p>}
    </>
  );
}
