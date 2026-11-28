import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { Interruptor } from './Interruptor';

describe('Interruptor', () => {
  it('Interruptor informa el cambio', () => {
    const alCambiar = vi.fn();
    render(<Interruptor etiqueta="Interruptor" activo={false} alCambiar={alCambiar} />);
    fireEvent.click(screen.getByRole('switch'));
    expect(alCambiar).toHaveBeenCalledWith(true);
  });

  // MB-13 (L4-04): `button[role=switch]` con su estado en `aria-checked` y el nombre de la etiqueta.
  it.each([true, false])(
    'MB-13 · con activo=%s, aria-checked lo dice y el cambio pide lo contrario',
    (activo) => {
      const alCambiar = vi.fn();
      render(<Interruptor etiqueta="Inicio automático" activo={activo} alCambiar={alCambiar} />);
      const interruptor = screen.getByRole('switch', { name: 'Inicio automático' });
      expect(interruptor.getAttribute('aria-checked')).toBe(String(activo));
      expect(interruptor.tagName).toBe('BUTTON');
      fireEvent.click(interruptor);
      expect(alCambiar).toHaveBeenCalledWith(!activo);
    },
  );

  it('MB-13 · deshabilitado no cambia', () => {
    const alCambiar = vi.fn();
    render(<Interruptor etiqueta="Inicio automático" activo={false} alCambiar={alCambiar} deshabilitado />);
    fireEvent.click(screen.getByRole('switch'));
    expect(alCambiar).not.toHaveBeenCalled();
  });
});
