import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { ThemeContent } from '@/types';
import { VistaPrevia } from './VistaPrevia';

const CONTENIDO: ThemeContent = {
  template_id: 'claro',
  background: { source: 'template_default', catalog_image_id: null, uploaded_image_id: null },
  colors: { primary: '#F5F0FF', secondary: '#B6A560', text: '#17131D' },
  palette_id: null,
  font: { id: 'nunito', size: 'medium' },
  widget_shape: 'suaves',
  widget_shadow: false,
  background_dim: 0,
  background_blur_px: 0,
};
const MONITOR = { x: 0, y: 0, width: 1920, height: 1080, scale_factor: 1 };
const RELOJ = {
  widget_id: 'reloj',
  type: 'clock' as const,
  x: 40,
  y: 40,
  width: 320,
  height: 160,
  is_active: true,
};

const pintar = (alMover?: (id: string, x: number, y: number) => Promise<void>) =>
  render(
    <VistaPrevia
      contenido={CONTENIDO}
      tamano="16px"
      widgets={[RELOJ]}
      monitor={MONITOR as never}
      alMover={alMover}
    />,
  );

describe('RD-196 · Mover widgets en la vista previa', () => {
  it('las flechas mueven el widget y no lo sacan del monitor', () => {
    const alMover = vi.fn(() => Promise.resolve());
    pintar(alMover);
    const reloj = screen.getByRole('img', { name: 'Reloj' });
    fireEvent.keyDown(reloj, { key: 'ArrowRight' });
    expect(alMover).toHaveBeenLastCalledWith('reloj', 60, 40);
    fireEvent.keyDown(reloj, { key: 'ArrowLeft' });
    expect(alMover).toHaveBeenLastCalledWith('reloj', 20, 40);
  });

  it('arrastrar con el mouse pide la posición a la escala del monitor', () => {
    const alMover = vi.fn(() => Promise.resolve());
    pintar(alMover);
    const area = screen.getByRole('region', { name: 'Vista previa del escritorio' });
    Object.defineProperty(area, 'clientWidth', { value: 480 });
    const reloj = screen.getByRole('img', { name: 'Reloj' });
    // jsdom no trae `PointerEvent`: un `MouseEvent` con el mismo nombre lleva las coordenadas.
    const puntero = (tipo: string, clientX: number, clientY: number) =>
      fireEvent(reloj, new MouseEvent(tipo, { bubbles: true, button: 0, clientX, clientY }));
    puntero('pointerdown', 10, 10);
    puntero('pointerup', 60, 35);
    // 480 px de vista previa son 1920 del monitor: cada píxel vale 4.
    expect(alMover).toHaveBeenCalledWith('reloj', 240, 140);
  });

  it('sin `alMover` el widget no se mueve ni recibe el foco', () => {
    pintar();
    expect(screen.getByRole('img', { name: 'Reloj' }).getAttribute('tabindex')).toBeNull();
  });
});

describe('RD-211 · Cambiar el tamaño de los widgets en la vista previa', () => {
  const pintarConTamano = (alRedimensionar?: (id: string, ancho: number, alto: number) => Promise<void>) =>
    render(
      <VistaPrevia
        contenido={CONTENIDO}
        tamano="16px"
        widgets={[RELOJ]}
        monitor={MONITOR as never}
        alRedimensionar={alRedimensionar}
      />,
    );

  it('Mayús y las flechas cambian el tamaño', () => {
    const alRedimensionar = vi.fn(() => Promise.resolve());
    pintarConTamano(alRedimensionar);
    fireEvent.keyDown(screen.getByRole('img', { name: 'Reloj' }), { key: 'ArrowRight', shiftKey: true });
    expect(alRedimensionar).toHaveBeenLastCalledWith('reloj', 340, 160);
  });

  it('arrastrar el asa pide las medidas a la escala del monitor', () => {
    const alRedimensionar = vi.fn(() => Promise.resolve());
    pintarConTamano(alRedimensionar);
    const area = screen.getByRole('region', { name: 'Vista previa del escritorio' });
    Object.defineProperty(area, 'clientWidth', { value: 480 });
    const asa = screen.getByTestId('previa-asa-reloj');
    const puntero = (tipo: string, clientX: number, clientY: number) =>
      fireEvent(asa, new MouseEvent(tipo, { bubbles: true, button: 0, clientX, clientY }));
    puntero('pointerdown', 100, 100);
    puntero('pointerup', 120, 110);
    // Cada píxel de la vista previa vale 4 del monitor: 320 + 80 y 160 + 40.
    expect(alRedimensionar).toHaveBeenCalledWith('reloj', 400, 200);
  });

  it('sin `alRedimensionar` no hay asa', () => {
    pintarConTamano();
    expect(screen.queryByTestId('previa-asa-reloj')).toBeNull();
  });
});
