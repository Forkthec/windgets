// Pantallas de prueba de las reglas transversales (ver rt.html). Usan solo la biblioteca de interfaz y los
// textos de los CA (criterios de aceptación) que se prueban en e2e/RT-*.spec.ts.
import { StrictMode, useState, type ReactElement } from 'react';
import { createRoot } from 'react-dom/client';
import '@/ui/tema/tokens.css';
import { Edicion } from '@/edicion/Edicion';
import { Boton } from '@/ui/Boton/Boton';
import { Casilla } from '@/ui/Casilla/Casilla';
import { ProveedorDeResultado, useMensajeDeResultado } from '@/ui/MensajeResultado/MensajeResultado';
import { VentanaEmergente } from '@/ui/VentanaEmergente/VentanaEmergente';
import type { Invoke } from '@/types';
import { VentanaPrincipal } from '@/ventana_principal/VentanaPrincipal';

function CrearTarjeta() {
  const mostrar = useMensajeDeResultado();
  return (
    <Boton principal onClick={() => mostrar('Tarjeta creada.')}>
      Guardar
    </Boton>
  );
}

// RT-02-CA08 y CA09: Tablero Kanban con una tarjeta cuyo detalle se abre en una ventana emergente.
function TableroDePrueba() {
  const [detalle, setDetalle] = useState(false);
  const [selecciones, setSelecciones] = useState(0);
  return (
    <main aria-label="Tablero Kanban">
      <p>Selecciones del fondo: {selecciones}</p>
      <Boton onClick={() => setSelecciones((n) => n + 1)}>Nueva columna</Boton>
      <button type="button" onClick={() => setDetalle(true)}>
        Leer el capítulo 3
      </button>
      {detalle && (
        <VentanaEmergente
          titulo="Detalle de tarjeta"
          alSalir={() => setDetalle(false)}
          acciones={<Boton onClick={() => setDetalle(false)}>Cerrar</Boton>}
        >
          <p>Leer el capítulo 3</p>
        </VentanaEmergente>
      )}
    </main>
  );
}

const conSesion = (() =>
  Promise.resolve({
    ok: true,
    value: { state: 'signed_in', user_id: 'u-1', alias: 'Paula', token: 'valid' },
  })) as unknown as Invoke;

// AN-05 (A-13 a A-16): dos widgets y un Núcleo que, como el real, no deja superponerlos: responde un poco después
// con la posición libre.
const widget = (widget_id: string, type: 'clock' | 'daily_tasks', x: number) => ({
  widget_id,
  type,
  x,
  y: 120,
  width: 240,
  height: 160,
  is_active: true,
});
const RELOJ = widget('reloj', 'clock', 40);
const TAREAS = widget('tareas', 'daily_tasks', 420);
const nucleoDeEdicion = ((comando: string, params: { x: number; y: number }) => {
  const ok = (value: unknown) => Promise.resolve({ ok: true, value });
  if (comando === 'layer_get_initial_state')
    return ok({
      applied: {
        template_id: 'default',
        background: { source: 'template_default', catalog_image_id: null, uploaded_image_id: null },
        colors: { primary: '#201B2B', secondary: '#DC026C', text: '#FFFFFF' },
        palette_id: null,
        font: { id: 'rubik', size: 'medium' },
        widget_shape: 'suaves',
        widget_shadow: false,
        background_dim: 0,
        background_blur_px: 0,
      },
      widgets: [RELOJ, TAREAS],
      monitors: [{ id: '0', x: 0, y: 0, width: 1200, height: 800, scale_factor: 1 }],
      wallpaper_state: 'ok',
      wallpaper_fit: [],
    });
  if (comando === 'layout_edit_move') {
    const collided =
      params.x < TAREAS.x + TAREAS.width &&
      TAREAS.x < params.x + RELOJ.width &&
      params.y < TAREAS.y + TAREAS.height &&
      TAREAS.y < params.y + RELOJ.height;
    const rect = collided ? RELOJ : { ...RELOJ, x: params.x, y: params.y };
    return new Promise((listo) => setTimeout(() => listo({ ok: true, value: { rect, collided } }), 250));
  }
  return ok({ dirty: false, state: 'unavailable', url: '' });
}) as unknown as Invoke;

const casos: Record<string, () => ReactElement> = {
  edicion: () => <Edicion invocar={nucleoDeEdicion} />,
  // RT-04-CA11: casilla de completada y título de cada tarjeta en la misma línea (Planificador diario).
  alineacion: () => (
    <ul>
      {['Leer el capítulo 3', 'Preparar la exposición'].map((titulo) => (
        <li key={titulo}>
          <Casilla etiqueta={titulo} marcada={false} alCambiar={() => {}} />
        </li>
      ))}
    </ul>
  ),
  // RT-04-CA01 y ET01: mensaje de resultado en la esquina inferior derecha de la ventana.
  resultado: () => (
    <ProveedorDeResultado>
      <CrearTarjeta />
    </ProveedorDeResultado>
  ),
  emergente: () => <VentanaPrincipal invocar={conSesion} pantallas={{ kanban: TableroDePrueba }} />,
};

const caso = new URLSearchParams(window.location.search).get('caso') ?? '';
const Caso = casos[caso];
const raiz = document.getElementById('root');
if (raiz && Caso) {
  createRoot(raiz).render(
    <StrictMode>
      <Caso />
    </StrictMode>,
  );
}
