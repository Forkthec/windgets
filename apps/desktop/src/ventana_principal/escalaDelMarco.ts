// RD-198: la ventana principal se ve como el prototipo (marco de 1093 × 560 del Figma) a cualquier tamaño: todo el
// marco se amplía en proporción al espacio disponible, así no sobra espacio en la barra lateral ni en las tarjetas.
// Escribe tres variables en `body` que usa `marco.css`: la escala y el ancho y alto del marco en px sin escalar.

export const ANCHO_DEL_PROTOTIPO = 1093;
export const ALTO_DEL_PROTOTIPO = 560;
const ESCALA_MINIMA = 0.85;
const ESCALA_MAXIMA = 3;

export interface MedidasDelMarco {
  escala: number;
  ancho: number;
  alto: number;
}

export function medirMarco(anchoVentana: number, altoVentana: number): MedidasDelMarco {
  const bruta = Math.min(anchoVentana / ANCHO_DEL_PROTOTIPO, altoVentana / ALTO_DEL_PROTOTIPO);
  const escala = Math.round(Math.min(ESCALA_MAXIMA, Math.max(ESCALA_MINIMA, bruta)) * 1000) / 1000;
  return { escala, ancho: anchoVentana / escala, alto: altoVentana / escala };
}

/** Mantiene las variables al día mientras cambia el tamaño de la ventana; devuelve cómo dejar de hacerlo. */
export function escalarMarco(destino: Window = window): () => void {
  // Las pruebas de geometría miden 1:1 contra el Figma y piden no escalar.
  const marcas = destino as unknown as Record<string, boolean>;
  if (marcas.__WG_SIN_ESCALA__ || (import.meta.env.VITE_SIN_ESCALA === '1' && !marcas.__WG_CON_ESCALA__))
    return () => undefined;
  const cuerpo = destino.document.body;
  const aplicar = () => {
    const { escala, ancho, alto } = medirMarco(destino.innerWidth, destino.innerHeight);
    cuerpo.style.setProperty('--wgm-escala', String(escala));
    cuerpo.style.setProperty('--wgm-ancho', `${ancho}px`);
    cuerpo.style.setProperty('--wgm-alto', `${alto}px`);
  };
  aplicar();
  destino.addEventListener('resize', aplicar);
  return () => {
    destino.removeEventListener('resize', aplicar);
    cuerpo.style.removeProperty('--wgm-escala');
    cuerpo.style.removeProperty('--wgm-ancho');
    cuerpo.style.removeProperty('--wgm-alto');
  };
}
