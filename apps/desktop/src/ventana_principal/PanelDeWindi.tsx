import windiCompleto from '@/screens/cuenta/activos/windi-saludo.svg';
import { ATRIBUTO_SIN_INERTE } from '@/ui/MensajeResultado/MensajeResultado';
import { createContext, useContext, useEffect, useRef, useState, type ComponentType } from 'react';
import { IconoCerrar } from '@/ui/Iconos/Iconos';
import { NombreEmergente } from '@/ui/NombreEmergente/NombreEmergente';

// Windi en la ventana principal (docs/rediseno_final_prototipos.md §4.3; rediseno_final_backend.md §4.10 y §5.5, D-07;
// docs/rediseno.md RD-70; MB-05). Ya no es una opción del menú: un botón flotante de 48 px, abajo a la derecha,
// en todas las pantallas con sesión, abre un panel lateral derecho de 351 px, encima de la pantalla
// actual y sin cambiar la pantalla ni la miga. «×» y Esc lo cierran. El chat reutiliza la conversación de HE-14
// (IPC-WIN-01 a 04) y conserva el historial y la propuesta activa al cerrar y volver a abrir.

/** Avisa al botón y al encabezado del panel que Windi está «Escribiendo…», para que los ojos parpadeen. */
export const ContextoDeWindiEscribiendo = createContext<(escribiendo: boolean) => void>(() => undefined);

/** Lo usa la conversación de Windi para que los ojos parpadeen mientras responde. */
export function useAvisarEscribiendo(escribiendo: boolean) {
  const avisar = useContext(ContextoDeWindiEscribiendo);
  useEffect(() => {
    avisar(escribiendo);
    return () => avisar(false);
  }, [avisar, escribiendo]);
}

/**
 * Pone `inert` a los hermanos del panel y de cada contenedor suyo hasta `body`, menos el velo y los avisos, y
 * devuelve cómo deshacerlo. Lo que ya estaba inerte se deja como estaba.
 */
function volverInerteLoDemas(panel: Element): () => void {
  const tocados: Element[] = [];
  for (let nodo = panel; nodo.parentElement && nodo !== document.body; nodo = nodo.parentElement) {
    for (const el of Array.from(nodo.parentElement.children)) {
      if (el === nodo || el.hasAttribute('inert') || el.hasAttribute(ATRIBUTO_SIN_INERTE)) continue;
      if (el.classList.contains('wg-panel-windi__velo')) continue;
      el.setAttribute('inert', '');
      tocados.push(el);
    }
  }
  return () => tocados.forEach((el) => el.removeAttribute('inert'));
}

export interface PanelDeWindiProps {
  abierto: boolean;
  alAbrir: () => void;
  alCerrar: () => void;
  /** La conversación (P-IA-01, `screens/windi/Windi`). */
  Conversacion?: ComponentType;
}

export function PanelDeWindi({ abierto, alAbrir, alCerrar, Conversacion }: PanelDeWindiProps) {
  const [escribiendo, setEscribiendo] = useState(false);
  // Se monta al abrirlo la primera vez y queda montado: el historial y la propuesta se conservan al cerrar.
  const [montado, setMontado] = useState(abierto);
  useEffect(() => {
    if (abierto) setMontado(true);
  }, [abierto]);

  // MB-05 (C3-03): abierto es modal; lo que no es el panel queda inerte, menos los mensajes emergentes. El velo
  // cierra al seleccionarlo.
  const panel = useRef<HTMLElement>(null);
  useEffect(() => {
    if (!abierto || !panel.current) return;
    return volverInerteLoDemas(panel.current);
  }, [abierto, montado]);

  // Esc cierra el panel, salvo que haya una ventana emergente encima (la cierra ella).
  useEffect(() => {
    if (!abierto) return;
    const alTeclear = (e: KeyboardEvent) => {
      if (e.key !== 'Escape' || document.querySelector('[role="dialog"]')) return;
      alCerrar();
    };
    window.addEventListener('keydown', alTeclear);
    return () => window.removeEventListener('keydown', alTeclear);
  }, [abierto, alCerrar]);

  return (
    <ContextoDeWindiEscribiendo.Provider value={setEscribiendo}>
      {!abierto && (
        <NombreEmergente texto="Windi">
          <button
            type="button"
            className="wg-windi-flotante"
            data-testid="windi-flotante"
            aria-label="Windi"
            aria-expanded="false"
            onClick={alAbrir}
          >
            {/* RD-195: Windi completo, como en las pantallas de cuenta. */}
            <img
              className="wg-windi-flotante__figura"
              data-escribiendo={escribiendo || undefined}
              src={windiCompleto}
              alt=""
              width={78}
              height={49}
            />
          </button>
        </NombreEmergente>
      )}
      {abierto && (
        <div
          className="wg-panel-windi__velo"
          data-testid="windi-velo"
          aria-hidden="true"
          onClick={alCerrar}
        />
      )}
      {montado && (
        <aside
          ref={panel}
          className="wg-panel-windi"
          aria-label="Windi"
          hidden={!abierto}
          data-testid="windi-panel"
        >
          {/* MB-05: el título y «Cerrar»; los ojos viven en el botón flotante. */}
          <header className="wg-panel-windi__cabecera">
            <h2 className="wg-panel-windi__titulo">Windi</h2>
            <NombreEmergente texto="Cerrar">
              <button
                type="button"
                className="wg-panel-windi__cerrar"
                data-testid="windi-cerrar"
                aria-label="Cerrar"
                onClick={alCerrar}
              >
                <IconoCerrar />
              </button>
            </NombreEmergente>
          </header>
          <div className="wg-panel-windi__cuerpo">{Conversacion ? <Conversacion /> : null}</div>
        </aside>
      )}
    </ContextoDeWindiEscribiendo.Provider>
  );
}
