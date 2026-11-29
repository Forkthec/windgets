// CF-02 · Densidad (docs/implementacion/SPEC_Configuracion.md CF-02; RD-132). Una prueba por criterio CA-D1 a CA-D5;
// CA-D6 (filas más altas en el Planificador y el Kanban) se prueba en PL-DENS. Lo que guarda el Núcleo tiene sus
// pruebas `mg_05_*` en `servicio_del_planificador/pruebas_del_tablero.rs`.
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { crearNucleo, llamadasA, type NucleoDelPlanificador } from '@/screens/kanban/pruebas';
import type { Preference, PreferenceUpdate } from '@/types';
import { VentanaPrincipal } from '@/ventana_principal/VentanaPrincipal';
import { Settings } from './Settings';

const G1H = 'No pudimos completar la operación. Intenta de nuevo más tarde.';

/** Un Núcleo que guarda las preferencias como el real: solo los campos que llegan (MG-05). */
function conPreferencias(nucleo: NucleoDelPlanificador, inicial: Preference, falla = false) {
  const guardadas = { ...inicial };
  nucleo.responder('preference_get', () => ({ ok: true, value: { ...guardadas } }));
  nucleo.responder('preference_set', (params: PreferenceUpdate) => {
    if (falla) return { ok: false, error: { code: 'internal.unexpected', message: '' } };
    if (params.app_density) guardadas.app_density = params.app_density;
    if (params.board_card_view) guardadas.board_card_view = params.board_card_view;
    return { ok: true, value: null };
  });
  return guardadas;
}

async function abrir(
  inicial: Preference = { board_card_view: 'compact', app_density: 'compact' },
  falla = false,
) {
  const { nucleo, invocar, escuchar } = crearNucleo();
  nucleo.responder('autostart_get', () => ({ ok: true, value: { enabled: false } }));
  const guardadas = conPreferencias(nucleo, inicial, falla);
  const vista = render(
    <VentanaPrincipal invocar={invocar} escuchar={escuchar} pantallas={{ settings: Settings }} />,
  );
  const menu = await screen.findByRole('navigation', { name: 'Menú principal' });
  fireEvent.click(within(menu).getByRole('button', { name: 'Configuración' }));
  const pantalla = await screen.findByRole('main', { name: 'Configuración' });
  await within(pantalla).findByTestId('configuracion-densidad');
  return { nucleo, guardadas, pantalla, vista };
}

const opcion = (nombre: 'Compacta' | 'Cómoda') => screen.getByRole('radio', { name: nombre });

describe('CF-02 · Densidad', () => {
  it('la fila lleva su nombre, la descripción literal y las dos opciones con sus data-testid', async () => {
    const { pantalla } = await abrir();
    const fila = within(pantalla).getByTestId('configuracion-fila-densidad');
    expect(fila.textContent).toContain('Densidad');
    expect(fila.textContent).toContain('Cambia el espacio entre filas, no el tamaño de letra.');
    expect(within(fila).getByRole('radiogroup', { name: 'Densidad' })).toBeTruthy();
    expect(within(fila).getByTestId('configuracion-densidad-compacta').textContent).toBe('Compacta');
    expect(within(fila).getByTestId('configuracion-densidad-comoda').textContent).toBe('Cómoda');
  });

  it('CA-D1 · por defecto es «Compacta» y el selector la muestra elegida', async () => {
    await abrir();
    expect(opcion('Compacta').getAttribute('aria-checked')).toBe('true');
    expect(opcion('Cómoda').getAttribute('aria-checked')).toBe('false');
  });

  it('CA-D2 · elegir «Cómoda» guarda `comfortable` y la conserva al reabrir', async () => {
    const { nucleo, guardadas, vista } = await abrir();
    fireEvent.click(opcion('Cómoda'));
    await waitFor(() => expect(opcion('Cómoda').getAttribute('aria-checked')).toBe('true'));
    expect(llamadasA(nucleo, 'preference_set')).toEqual([{ app_density: 'comfortable' }]);
    expect(guardadas.app_density).toBe('comfortable');
    vista.unmount();
    // Al reabrir, la lee del Núcleo.
    const { nucleo: otro, invocar, escuchar } = crearNucleo();
    otro.responder('autostart_get', () => ({ ok: true, value: { enabled: false } }));
    conPreferencias(otro, guardadas);
    render(<VentanaPrincipal invocar={invocar} escuchar={escuchar} pantallas={{ settings: Settings }} />);
    const menu = await screen.findByRole('navigation', { name: 'Menú principal' });
    fireEvent.click(within(menu).getByRole('button', { name: 'Configuración' }));
    await screen.findByTestId('configuracion-densidad');
    expect(opcion('Cómoda').getAttribute('aria-checked')).toBe('true');
  });

  it('las flechas cambian la opción y la eligen (MB-14)', async () => {
    const { nucleo } = await abrir();
    fireEvent.keyDown(screen.getByRole('radiogroup', { name: 'Densidad' }), { key: 'ArrowRight' });
    await waitFor(() =>
      expect(llamadasA(nucleo, 'preference_set')).toEqual([{ app_density: 'comfortable' }]),
    );
  });

  it('CA-D3 · es de la cuenta: un cambio que llega por EV-26 (otro computador) se ve al momento', async () => {
    const { nucleo } = await abrir();
    nucleo.emitir('preference_changed', {
      board_card_view: 'compact',
      app_density: 'comfortable',
      origin: 'remote',
    });
    expect(opcion('Cómoda').getAttribute('aria-checked')).toBe('true');
  });

  it('CA-D4 · guardar la densidad no manda ni cambia `board_card_view`', async () => {
    const { nucleo, guardadas } = await abrir({ board_card_view: 'expanded', app_density: 'compact' });
    fireEvent.click(opcion('Cómoda'));
    await waitFor(() => expect(guardadas.app_density).toBe('comfortable'));
    expect(llamadasA(nucleo, 'preference_set')[0]).not.toHaveProperty('board_card_view');
    expect(guardadas.board_card_view).toBe('expanded');
  });

  it('CA-D5 · si falla, el selector vuelve a la opción anterior y sale el aviso de Error de G1h', async () => {
    await abrir(undefined, true);
    await act(async () => {
      fireEvent.click(opcion('Cómoda'));
    });
    await waitFor(() => expect(opcion('Compacta').getAttribute('aria-checked')).toBe('true'));
    const aviso = (await screen.findByText(G1H)).closest('.wg-resultado');
    expect(aviso?.classList.contains('wg-resultado--error')).toBe(true);
  });
});
