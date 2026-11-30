// PL-07 (SPEC_Planificador.md PL-07, partes 5, 6, 8 y 10): fallo de lectura, la gráfica con teclado y la tarjeta de
// estados. La geometría de la huella 204-1005 está en e2e/PL-07.spec.ts.
import { act, fireEvent, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { AppError } from '@/types';
import { abrirPantalla, fijarHoy, screen, type NucleoDelPlanificador } from '../kanban/pruebas';
import { textoDelPunto } from './GraficaCompletadas';
import { Reports } from './Reports';

beforeEach(fijarHoy);
afterEach(() => {
  vi.useRealTimers();
});

const abrir = (preparar?: (n: NucleoDelPlanificador) => void) =>
  abrirPantalla('reports', 'Reportes', Reports, [], preparar);
const seccion = (titulo: string) => screen.getByRole('region', { name: titulo });
const FALLO: { ok: false; error: AppError } = {
  ok: false,
  error: { code: 'internal.unexpected', message: '' },
};
const TEXTO = 'No se pudo cargar el reporte.';

const reintentar = async (donde: HTMLElement) => {
  await act(async () => {
    fireEvent.click(within(donde).getByRole('button', { name: 'Reintentar' }));
  });
};

describe('PL-07 · fallo de lectura', () => {
  it('una sección que falla lo dice con «Reintentar», que solo vuelve a pedir la suya', async () => {
    let falla = true;
    const nucleo = await abrir((n) =>
      n.responder('report_get_compliance', () =>
        falla ? FALLO : { ok: true, value: { on_time: 10, total: 12, percent: 83.3, is_empty: false } },
      ),
    );
    const tasa = seccion('Tasa de cumplimiento');
    await waitFor(() => expect(within(tasa).getByRole('alert').textContent).toBe(TEXTO));
    expect(tasa.getAttribute('aria-busy')).toBe('false');
    // Las demás secciones se ven sin error.
    expect(screen.getAllByRole('alert')).toHaveLength(1);
    const pedidas = () => nucleo.llamadas.filter((l) => l.comando.startsWith('report_get_')).length;
    const antes = pedidas();
    falla = false;
    await reintentar(tasa);
    await waitFor(() => expect(within(tasa).getByText('83,3 %')).toBeTruthy());
    expect(within(tasa).getByText('10 de 12 tarjetas completadas a tiempo')).toBeTruthy();
    expect(screen.queryByRole('alert')).toBeNull();
    expect(pedidas()).toBe(antes + 1);
  });

  it('si no se puede abrir el reporte lo dice con «Reintentar»', async () => {
    let falla = true;
    await abrir((n) =>
      n.responder('report_get_meta', () =>
        falla ? FALLO : { ok: true, value: { has_cards: false, first_card_date: null, has_labels: false } },
      ),
    );
    const main = screen.getByRole('main', { name: 'Reportes' });
    expect(within(main).getByRole('alert').textContent).toBe(TEXTO);
    expect(main.getAttribute('aria-busy')).toBe('false');
    falla = false;
    await reintentar(main);
    expect(
      screen.getByText('Aún no tienes tarjetas. Tus reportes aparecerán cuando crees la primera.'),
    ).toBeTruthy();
  });
});

describe('PL-07 · la gráfica de completadas', () => {
  it('cada punto recibe el foco, dice su fecha y su número y muestra el globo', async () => {
    await abrir((n) =>
      n.responder('report_get_completed', () => ({
        ok: true,
        value: {
          grouping: 'day',
          points: [
            { period_start: '2026-11-04', period_end: '2026-11-04', count: 2 },
            { period_start: '2026-11-05', period_end: '2026-11-05', count: 1 },
          ],
          is_empty: false,
        },
      })),
    );
    const punto = await screen.findByRole('img', { name: '4 nov · 2 tarjetas completadas' });
    expect(punto.getAttribute('tabindex')).toBe('0');
    expect(screen.queryByTestId('reportes-globo')).toBeNull();
    fireEvent.focusIn(punto);
    expect(screen.getByTestId('reportes-globo').textContent).toBe('4 nov · 2 tarjetas completadas');
    fireEvent.focusOut(punto);
    expect(screen.queryByTestId('reportes-globo')).toBeNull();
    fireEvent.mouseEnter(screen.getByRole('img', { name: '5 nov · 1 tarjeta completada' }));
    expect(screen.getByTestId('reportes-globo')).toBeTruthy();
  });

  it('con otro año, el globo lo dice', () => {
    expect(textoDelPunto('2025-12-31', 0)).toBe('31 dic 2025 · 0 tarjetas completadas');
  });
});

describe('PL-07 · vencidas, pendientes y completadas', () => {
  it('tiene su subtítulo, el total en el anillo y la leyenda en el orden de la huella', async () => {
    await abrir((n) =>
      n.responder('report_get_status_breakdown', () => ({
        ok: true,
        value: {
          overdue: 4,
          pending: 6,
          completed: 10,
          total: 20,
          percent_overdue: 20,
          percent_pending: 30,
          percent_completed: 50,
          is_empty: false,
        },
      })),
    );
    const estados = seccion('Vencidas, pendientes y completadas');
    await waitFor(() => expect(within(estados).getByText('20')).toBeTruthy());
    expect(within(estados).getByText('Tarjetas con fecha límite en el periodo elegido.')).toBeTruthy();
    expect(within(estados).getByText('tarjetas')).toBeTruthy();
    expect(
      within(within(estados).getByRole('group', { name: 'Estados' }))
        .getAllByRole('button')
        .map((b) => b.textContent),
    ).toEqual(['Completadas · 10 · 50,0 %', 'Pendientes · 6 · 30,0 %', 'Vencidas · 4 · 20,0 %']);
  });
});
