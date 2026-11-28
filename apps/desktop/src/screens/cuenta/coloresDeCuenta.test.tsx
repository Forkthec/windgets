// AC-01 (SPEC_Cuenta_y_Acceso.md, C-2): las pantallas de cuenta no tienen colores propios. La raíz lleva los tokens de
// «Windgets claro» u «oscuro» según el modo y `cuenta.css` solo los nombra.
import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import estilos from './cuenta.css?raw';
import { CLAVE_DEL_MODO, ProveedorDeApariencia, RaizDeCuenta } from './apariencia';
import { MarcoDeCuenta } from './MarcoDeCuenta';
import { TEMAS_DE_WINDGETS } from '@/ui/tema/tokens_por_defecto';

afterEach(() => window.localStorage.removeItem(CLAVE_DEL_MODO));

function Pantalla() {
  return (
    <ProveedorDeApariencia>
      <RaizDeCuenta>
        <MarcoDeCuenta
          nombre="Inicio de sesión"
          titulo="Inicia sesión"
          windi={{ lineas: ['Soy Windi.', '¿Qué organizamos hoy?'], pose: 'saludo' }}
        >
          <p>Contenido</p>
        </MarcoDeCuenta>
      </RaizDeCuenta>
    </ProveedorDeApariencia>
  );
}

describe('AC-01 · Colores de las pantallas de cuenta', () => {
  it('cuenta.css no tiene ningún color hexadecimal (fuera de los comentarios)', () => {
    const sinComentarios = estilos.replace(/\/\*[\s\S]*?\*\//g, '');
    expect(sinComentarios.match(/#[0-9a-fA-F]{3,8}\b/g)).toBeNull();
  });

  it.each(['claro', 'oscuro'] as const)('en modo %s la raíz lleva los tokens de «Windgets %s»', (modo) => {
    window.localStorage.setItem(CLAVE_DEL_MODO, modo);
    render(<Pantalla />);
    const raiz = screen.getByTestId('cuenta-raiz');
    const tema = TEMAS_DE_WINDGETS[modo].tokens;
    for (const [nombre, variable] of [
      ['marco', '--wg-marco'],
      ['superficie', '--wg-superficie'],
      ['superficie_alta', '--wg-superficie-alta'],
      ['borde', '--wg-borde'],
      ['borde_campo', '--wg-borde-campo'],
      ['secundario', '--wg-secundario'],
      ['error', '--wg-error'],
    ] as const)
      expect(raiz.style.getPropertyValue(variable).toUpperCase(), nombre).toBe(tema[nombre]?.toUpperCase());
  });

  it('cambiar de modo cambia los tokens de la raíz', () => {
    window.localStorage.setItem(CLAVE_DEL_MODO, 'claro');
    render(<Pantalla />);
    const raiz = screen.getByTestId('cuenta-raiz');
    fireEvent.click(screen.getByRole('radio', { name: 'Oscuro' }));
    expect(raiz.dataset.modo).toBe('oscuro');
    expect(raiz.style.getPropertyValue('--wg-marco').toUpperCase()).toBe(
      TEMAS_DE_WINDGETS.oscuro.tokens.marco,
    );
  });

  it('las partes del marco llevan su data-testid', () => {
    render(<Pantalla />);
    for (const id of [
      'cuenta-cabecera',
      'cuenta-marca',
      'cuenta-selector-apariencia',
      'cuenta-windi',
      'cuenta-globo',
      'cuenta-nota',
      'cuenta-pliegue',
      'cuenta-titulo',
    ])
      expect(screen.getByTestId(id), id).toBeTruthy();
  });
});
