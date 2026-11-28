import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import estilos from '../tema/tokens.css?raw';
import { EstadoVacio } from './EstadoVacio';

describe('Estado vacío', () => {
  it('Estado vacío muestra su texto', () => {
    render(<EstadoVacio texto="No hay elementos" />);
    expect(screen.getByText('No hay elementos')).toBeTruthy();
  });
});

// AN-06 · A-33 (docs/implementacion/ANIMACIONES.md): el Figma dibuja el estado vacío sin movimiento (217:10646, F2a:31).
describe('AN-06 · A-33 estado vacío sin animación', () => {
  it('`.wg-vacio` no declara transición ni animación', () => {
    const reglas = [...estilos.matchAll(/([^{}]*\.wg-vacio(?![\w-])[^{}]*)\{([^}]*)\}/g)];
    expect(reglas.length).toBeGreaterThan(0);
    for (const [, , cuerpo] of reglas) expect(cuerpo).not.toMatch(/\b(transition|animation)/);
  });
});

// MB-25 (L4-12; huella 217-10646): el texto del estado vacío es Medium 14 en `tinta`.
describe('MB-25 · Texto del estado vacío', () => {
  it('la hoja de estilos lo pinta en `tinta`, 14 px y peso 500', () => {
    const regla = /\.wg-vacio \{([^}]*)\}/.exec(estilos)?.[1] ?? '';
    expect(regla).toMatch(/color: var\(--wg-tinta\);/);
    expect(regla).toMatch(/font-size: 14px;/);
    expect(regla).toMatch(/font-weight: 500;/);
  });
});
