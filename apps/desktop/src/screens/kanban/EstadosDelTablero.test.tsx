// PL-02 (SPEC_Planificador.md PL-02, partes 5, 6 y 8): carga, fallo de lectura, tablero sin descargar, muchas
// columnas y foco de las tarjetas.
import { act, fireEvent, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Kanban } from './Kanban';
import { abrirPantalla, EN_PROGRESO, fijarHoy, HECHO, HOY, POR_HACER, screen, tarjeta } from './pruebas';

beforeEach(fijarHoy);
afterEach(() => {
  vi.useRealTimers();
});

const abrir = (
  tarjetas: Parameters<typeof abrirPantalla>[3] = [],
  preparar?: Parameters<typeof abrirPantalla>[4],
) => abrirPantalla('kanban', 'Tablero Kanban', Kanban, tarjetas, preparar);

describe('PL-02 · estados del tablero', () => {
  it('si la lectura falla lo dice con «Reintentar», que vuelve a leer', async () => {
    let falla = true;
    const nucleo = await abrir([], (n) => {
      n.responder('card_list_board', () =>
        falla
          ? { ok: false, error: { code: 'internal.unexpected', message: '' } }
          : { ok: true, value: { columns: [{ column: POR_HACER, cards: [] }] } },
      );
    });
    expect(screen.getByRole('alert').textContent).toBe(
      'No pudimos cargar tu tablero. Intenta de nuevo más tarde.',
    );
    expect(screen.getByRole('main', { name: 'Tablero Kanban' }).getAttribute('aria-busy')).toBe('false');
    falla = false;
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Reintentar' }));
    });
    expect(screen.queryByRole('alert')).toBeNull();
    expect(screen.getByRole('region', { name: 'Por hacer' })).toBeTruthy();
    expect(nucleo.llamadas.length).toBeGreaterThan(0);
  });

  it('sin el tablero descargado muestra su texto y ninguna columna (RD-84)', async () => {
    await abrir([], (n) => {
      n.responder('card_list_board', () => ({ ok: true, value: { columns: [] } }));
    });
    expect(
      screen.getByText('Aún no tenemos tu tablero. Conéctate para descargarlo e intenta de nuevo.'),
    ).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Nueva columna' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Nueva tarjeta' })).toBeNull();
  });

  it('con más de 5 columnas el tablero las estrecha', async () => {
    const columnas = Array.from({ length: 6 }, (_, i) => ({
      column: { ...EN_PROGRESO, id: `c${i}`, name: `Columna ${i}`, role: null, position: i },
      cards: [],
    }));
    await abrir([], (n) => {
      n.responder('card_list_board', () => ({ ok: true, value: { columns: columnas as never } }));
    });
    expect(screen.getByTestId('kanban-tablero').classList.contains('wg-tablero--muchas')).toBe(true);
  });

  it('con 3 columnas no las estrecha', async () => {
    await abrir();
    expect(screen.getByTestId('kanban-tablero').classList.contains('wg-tablero--muchas')).toBe(false);
  });

  it('parte 6: la tarjeta y el encabezado reciben el foco, y Enter sobre la tarjeta abre su detalle', async () => {
    await abrir([tarjeta({ title: 'Informe', due_date: HOY, column_id: HECHO.id })]);
    const item = within(screen.getByRole('region', { name: 'Hecho' })).getByRole('listitem');
    expect(item.tabIndex).toBe(0);
    expect(screen.getByRole('heading', { name: /Hecho/ }).tabIndex).toBe(0);
    await act(async () => {
      fireEvent.keyDown(item, { key: 'Enter', code: 'Enter' });
    });
    expect(screen.getByRole('dialog', { name: 'Detalle de tarjeta' })).toBeTruthy();
  });
});
