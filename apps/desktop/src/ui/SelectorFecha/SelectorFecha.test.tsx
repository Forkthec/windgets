import { fireEvent, render, screen } from '@testing-library/react';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { SelectorFecha } from './SelectorFecha';

describe('Selector de fecha', () => {
  it('Selector de fecha se muestra', () => {
    render(<SelectorFecha etiqueta="Fecha" valor={undefined} alCambiar={() => {}} />);
    expect(screen.getByRole('group', { name: 'Fecha' })).toBeTruthy();
  });
});

/** Un campo con estado, como lo usan los formularios. */
function Campo({
  flotante = false,
  alCambiar,
}: {
  flotante?: boolean;
  alCambiar?: (f: Date | undefined) => void;
}) {
  const [valor, setValor] = useState<Date | undefined>(new Date(2026, 10, 12));
  return (
    <SelectorFecha
      etiqueta="Fecha límite"
      valor={valor}
      flotante={flotante}
      alCambiar={(f) => {
        alCambiar?.(f);
        setValor(f);
      }}
    />
  );
}

const dia = (n: number) =>
  screen.getAllByRole('button').find((b) => b.closest('td') && b.textContent === String(n)) as HTMLElement;

describe('MB-16 · Defectos del selector de fecha (L4-05)', () => {
  it('defecto 1: pulsar dos veces el día elegido no borra la fecha', () => {
    const alCambiar = vi.fn();
    render(<Campo alCambiar={alCambiar} />);
    fireEvent.click(dia(12));
    fireEvent.click(dia(12));
    expect(alCambiar).not.toHaveBeenCalledWith(undefined);
    expect(dia(12).closest('td')?.getAttribute('aria-selected')).toBe('true');
  });

  it('defecto 1: elegir otro día sí cambia la fecha', () => {
    const alCambiar = vi.fn();
    render(<Campo alCambiar={alCambiar} />);
    fireEvent.click(dia(20));
    expect(alCambiar).toHaveBeenCalledTimes(1);
    expect((alCambiar.mock.calls[0]?.[0] as Date).getDate()).toBe(20);
  });

  it('defecto 2: tras Esc, el foco vuelve al botón del campo', () => {
    render(<Campo flotante />);
    const abrir = screen.getByRole('button', { name: 'Abrir fecha límite' });
    fireEvent.click(abrir);
    dia(20).focus();
    fireEvent.keyDown(document.activeElement as Element, { key: 'Escape' });
    expect(abrir.getAttribute('aria-expanded')).toBe('false');
    expect(document.activeElement).toBe(abrir);
  });

  it('defecto 2: tras elegir una fecha, el foco vuelve al botón del campo', () => {
    render(<Campo flotante />);
    const abrir = screen.getByRole('button', { name: 'Abrir fecha límite' });
    fireEvent.click(abrir);
    fireEvent.click(dia(20));
    expect(abrir.getAttribute('aria-expanded')).toBe('false');
    expect(document.activeElement).toBe(abrir);
  });
});
