// HE-13-HU06 · Consultar más reportes (D-12, docs/hu_v13.md; PL-08): la vista. Los cálculos del Núcleo tienen sus
// pruebas ca_he_13_hu06_* en servicio_del_planificador/pruebas_de_reportes.rs. Hoy es el sábado 14/11/2026.
import { act, fireEvent, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { MoreReport } from '@/types';
import { abrirPantalla, fijarHoy, llamadasA, screen, type NucleoDelPlanificador } from '../kanban/pruebas';
import { diaConFecha } from './MasReportes';
import { Reports } from './Reports';

beforeEach(fijarHoy);
afterEach(() => {
  vi.useRealTimers();
});

const VACIO: MoreReport = {
  completed: 0,
  completed_by_label: [],
  completed_by_type: { task: 0, reminder: 0, event: 0 },
  overdue_by_priority: { high: 0, medium: 0, low: 0, none: 0 },
  cards_by_column: [],
  next_days: [{ date: '2026-11-14', count: 0 }],
  average_days: null,
};

async function abrirMas(preparar?: (n: NucleoDelPlanificador) => void) {
  const nucleo = await abrirPantalla('reports', 'Reportes', Reports, [], preparar);
  const ver = () => screen.getByRole('button', { name: 'Ver más reportes' }) as HTMLButtonElement;
  await waitFor(() => expect(ver().disabled).toBe(false));
  await act(async () => {
    fireEvent.click(ver());
  });
  return nucleo;
}

const tarjeta = (titulo: string) => screen.getByRole('region', { name: titulo });
const leidos = (donde: HTMLElement) =>
  Array.from(donde.querySelectorAll('li .wg-oculto')).map((n) => n.textContent);

describe('HE-13-HU06 · Más reportes', () => {
  it('CA01 · las cuatro cifras y las seis secciones, en su orden', async () => {
    await abrirMas();
    const cifras = within(screen.getByRole('list', { name: 'Cifras del periodo' })).getAllByRole('listitem');
    expect(cifras.map((c) => c.textContent?.replace('✓', ''))).toEqual([
      '2Vencidas',
      '3Pendientes',
      '5Completadas',
      '2 de 3A tiempo',
    ]);
    expect(
      Array.from(document.querySelectorAll('.wg-mas__tarjetas > section')).map(
        (s) => s.querySelector('h2')?.textContent,
      ),
    ).toEqual([
      'Completadas por etiqueta',
      'Completadas por tipo',
      'Vencidas por prioridad',
      'Tarjetas por columna',
      'Próximos 7 días',
      'Tiempo medio de completado',
    ]);
  });

  it('CA02 · cada sección dice sus cantidades', async () => {
    await abrirMas();
    const etiqueta = tarjeta('Completadas por etiqueta');
    await waitFor(() => expect(within(etiqueta).getByText('Proyecto · 2')).toBeTruthy());
    expect(within(etiqueta).getByText('tarjetas')).toBeTruthy();
    expect(leidos(tarjeta('Completadas por tipo'))).toEqual(['Tarea: 1', 'Recordatorio: 0', 'Evento: 1']);
    expect(leidos(tarjeta('Vencidas por prioridad'))).toEqual([
      'Alta: 1',
      'Media: 0',
      'Baja: 0',
      'Sin prioridad: 0',
    ]);
    expect(leidos(tarjeta('Tarjetas por columna'))).toEqual(['Por hacer: 3']);
    expect(leidos(tarjeta('Próximos 7 días'))).toEqual(['sáb 14 nov: 1', 'dom 15 nov: 0', 'lun 16 nov: 2']);
    expect(tarjeta('Tiempo medio de completado').textContent).toContain('3 días');
  });

  it('CA03 · usa los filtros de la pantalla y «Regresar a Reportes» los conserva', async () => {
    const nucleo = await abrirMas();
    await waitFor(() =>
      expect(llamadasA(nucleo, 'report_get_more')).toEqual([
        { filter: { range: { kind: 'custom', start: '2026-10-16', end: '2026-11-14' }, label_ids: [] } },
      ]),
    );
    expect(screen.getByRole('heading', { name: 'Más reportes' })).toBeTruthy();
    const regresar = screen.getByRole('button', { name: 'Regresar a Reportes' });
    expect(document.activeElement).toBe(regresar);
    expect(screen.getByRole('combobox', { name: 'Rango de fechas' })).toBeTruthy();
    const pedidas = llamadasA(nucleo, 'report_get_completed').length;
    await act(async () => {
      fireEvent.click(regresar);
    });
    expect(screen.queryByRole('heading', { name: 'Más reportes' })).toBeNull();
    expect(screen.getByRole('region', { name: 'Tarjetas completadas' })).toBeTruthy();
    // Volver no recalcula el reporte, y el foco regresa a «Ver más reportes».
    expect(llamadasA(nucleo, 'report_get_completed')).toHaveLength(pedidas);
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Ver más reportes' }));
  });

  it('CA04 · una sección sin datos lo dice', async () => {
    await abrirMas((n) => n.responder('report_get_more', () => ({ ok: true, value: VACIO })));
    await waitFor(() =>
      expect(screen.getAllByText('No hay datos para este rango de fechas y estos filtros.')).toHaveLength(6),
    );
  });

  it('CA05 · si la lectura falla, cada sección ofrece «Reintentar»', async () => {
    let falla = true;
    await abrirMas((n) =>
      n.responder('report_get_more', () =>
        falla
          ? { ok: false, error: { code: 'internal.unexpected', message: '' } }
          : { ok: true, value: { ...VACIO, average_days: 1, completed: 1 } },
      ),
    );
    await waitFor(() => expect(screen.getAllByRole('alert')).toHaveLength(6));
    falla = false;
    await act(async () => {
      fireEvent.click(screen.getAllByRole('button', { name: 'Reintentar' })[0] as HTMLElement);
    });
    await waitFor(() => expect(screen.queryAllByRole('alert')).toHaveLength(0));
    expect(tarjeta('Tiempo medio de completado').textContent).toContain('1 día');
  });

  it('los días llevan su fecha (E-20)', () => {
    expect(diaConFecha('2026-11-24')).toEqual({ semana: 'mar', fecha: '24 nov' });
  });
});
