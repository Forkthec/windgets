// HE-04-HU10 · El widget Texto en la capa usa la tipografía y el color del texto del tema (D-041).
import { act, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import type { LayerInitialState, WidgetItem } from '@/types';
import { crearNucleo } from '../screens/kanban/pruebas';
import { Capa } from './Capa';

const ESTADO: LayerInitialState = {
  applied: {
    template_id: 'default',
    background: { source: 'template_default', catalog_image_id: null, uploaded_image_id: null },
    colors: { primary: '#96B2B2', secondary: '#829890', text: '#14201C' },
    palette_id: null,
    font: { id: 'nunito', size: 'medium' },
    widget_shape: 'suaves',
    widget_shadow: false,
    background_dim: 0,
    background_blur_px: 0,
  },
  widgets: [{ widget_id: 'w-t', type: 'text', x: 0, y: 0, width: 320, height: 160, is_active: true }],
  monitors: [],
  wallpaper_state: 'ok',
  wallpaper_fit: [],
};

describe('HE-04-HU10 · Widget Texto', () => {
  async function pintar() {
    const n = crearNucleo();
    n.nucleo.responder('layer_get_initial_state', () => ({ ok: true, value: ESTADO }));
    n.nucleo.responder('asset_resolve', () => ({ ok: true, value: { url: '', state: 'unavailable' } }));
    n.nucleo.responder('widget_list', () => ({
      ok: true,
      value: [
        {
          widget_id: 'w-t',
          type: 'text',
          config: { text: 'Estudiar redes a las 6' },
        } as unknown as WidgetItem,
      ],
    }));
    render(<Capa invocar={n.invocar} escuchar={n.escuchar} />);
    const widget = await screen.findByRole('region', { name: 'Texto' });
    await act(async () => {});
    return widget;
  }

  it('HE-04-HU10-CA01 · muestra el texto sin fuente, tamaño ni color propios', async () => {
    const widget = await pintar();
    const p = widget.querySelector('.wg-widget-texto__cuerpo') as HTMLElement;
    expect(p.textContent).toBe('Estudiar redes a las 6');
    // ET04: hereda la tipografía y el color del tema que la capa aplica a todos los widgets.
    expect(p.style.fontFamily).toBe('');
    expect(p.style.fontSize).toBe('');
    expect(p.style.color).toBe('');
  });

  it('HE-04-HU10-CA04 · Tipografía del widget Texto', async () => {
    // Al cambiar la tipografía del tema, el widget no tiene una propia que la tape: hereda la nueva.
    const widget = await pintar();
    const p = widget.querySelector('.wg-widget-texto__cuerpo') as HTMLElement;
    expect(p.getAttribute('style') ?? '').not.toMatch(/font-(family|size)/);
  });

  it('EC-10 · sin texto pide escribir la nota; con la lectura fallida lo dice', async () => {
    const n = crearNucleo();
    let falla = false;
    n.nucleo.responder('layer_get_initial_state', () => ({ ok: true, value: ESTADO }));
    n.nucleo.responder('asset_resolve', () => ({ ok: true, value: { url: '', state: 'unavailable' } }));
    n.nucleo.responder('widget_list', () =>
      falla ? { ok: false, error: { code: 'internal.unexpected', message: '' } } : { ok: true, value: [] },
    );
    render(<Capa invocar={n.invocar} escuchar={n.escuchar} />);
    await screen.findByRole('region', { name: 'Texto' });
    await act(async () => {});
    expect(screen.getByTestId('texto-rotulo').textContent).toBe('Texto personal');
    expect(screen.getByTestId('texto-cuerpo').textContent).toBe('Escribe tu nota aquí.');
    falla = true;
    await act(async () => {
      n.nucleo.emitir('widgets_changed', {} as never);
    });
    expect(screen.getByRole('alert').textContent).toBe(
      'No pudimos cargar este widget. Intenta de nuevo más tarde.',
    );
  });
});
