// Descarga del instalador (CD-01-HU02; INT-12, DP-14). Antes de iniciar la descarga, y no al cargar la
// página, se consulta la última release en la API de GitHub y se comprueba que tiene el instalador.

export const ACTIVO = 'Windgets-Setup.exe';

/** `<organizacion>/windgets`, leído en la compilación (convenciones.md, «Configuración de la landing»). */
export function repositorioValido(repo: string | undefined): repo is string {
  return repo !== undefined && /^[\w.-]+\/[\w.-]+$/.test(repo);
}

export function enlaceDeDescarga(repo: string): string {
  return `https://github.com/${repo}/releases/latest/download/${ACTIVO}`;
}

export type EstadoDelInstalador = 'disponible' | 'DESCARGA_SIN_CONEXION' | 'DESCARGA_NO_DISPONIBLE';

/**
 * Estado del instalador en la última release (CD-01-HU02-ET03; R30). La consulta que no llega (red caída) se
 * separa de la respuesta que no sirve (403 por el límite de 60 consultas por hora, 404 sin releases, cuerpo
 * que no es JSON o release sin el activo).
 */
export async function estadoDelInstalador(
  repo: string,
  consultar: typeof fetch = fetch,
): Promise<EstadoDelInstalador> {
  let respuesta: Response;
  try {
    respuesta = await consultar(`https://api.github.com/repos/${repo}/releases/latest`, {
      headers: { Accept: 'application/vnd.github+json' },
    });
  } catch {
    return 'DESCARGA_SIN_CONEXION';
  }
  if (!respuesta.ok) return 'DESCARGA_NO_DISPONIBLE';
  try {
    const release = (await respuesta.json()) as { assets?: Array<{ name?: unknown }> };
    const publicado = Array.isArray(release.assets) && release.assets.some((a) => a.name === ACTIVO);
    return publicado ? 'disponible' : 'DESCARGA_NO_DISPONIBLE';
  } catch {
    return 'DESCARGA_NO_DISPONIBLE';
  }
}
