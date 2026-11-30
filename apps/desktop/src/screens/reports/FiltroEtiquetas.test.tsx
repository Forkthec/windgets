// HE-13-HU05 · Filtrar los reportes por etiqueta. El Núcleo tiene sus pruebas ca_he_13_hu05_* en
// servicio_del_planificador/pruebas_de_reportes.rs.
import { fireEvent, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Label, StatusBreakdown } from '@/types';
import { abrirPantalla, fijarHoy, llamadasA, screen, type NucleoDelPlanificador } from '../kanban/pruebas';
import { Reports } from './Reports';

beforeEach(fijarHoy);
afterEach(() => {
  vi.useRealTimers();
});

const etiqueta = (id: string, name: string): Label => ({
  id,
  name,
  color_id: 'blue',
  color_hex: '#2196F3',
  card_count: 1,
});
const TRABAJO = etiqueta('l-trabajo', 'Trabajo');
const CASA = etiqueta('l-casa', 'Casa');
const ESTUDIO = etiqueta('l-estudio', 'Estudio');

const VACIO: StatusBreakdown = {
  overdue: 0,
  pending: 0,
  completed: 0,
  total: 0,
  percent_overdue: 0,
  percent_pending: 0,
  percent_completed: 0,
  is_empty: true,
} as StatusBreakdown;

async function abrir(etiquetas: Label[], preparar?: (n: NucleoDelPlanificador) => void) {
  const nucleo = await abrirPantalla('reports', 'Reportes', Reports, [], (n) => {
    n.etiquetas.splice(0, n.etiquetas.length, ...etiquetas);
    preparar?.(n);
  });
  const filtro = await screen.findByRole('group', { name: 'Etiquetas' });
  return { nucleo, filtro };
}

/** Los `label_ids` del último pedido de cada sección. */
function ultimosFiltros(nucleo: NucleoDelPlanificador) {
  return (['report_get_completed', 'report_get_compliance', 'report_get_status_breakdown'] as const).map(
    (c) => (llamadasA(nucleo, c).at(-1) as { filter: { label_ids: string[] } } | undefined)?.filter.label_ids,
  );
}

const abrirElFiltro = (filtro: HTMLElement) =>
  fireEvent.click(within(filtro).getByRole('button', { name: 'Filtrar etiqueta' }));

const casilla = (nombre: string) => screen.getByRole('checkbox', { name: nombre }) as HTMLInputElement;

/** Abre el desplegable, marca o desmarca las casillas dadas y pulsa «Aplicar». */
function filtrar(filtro: HTMLElement, ...nombres: string[]) {
  abrirElFiltro(filtro);
  for (const n of nombres) fireEvent.click(casilla(n));
  fireEvent.click(screen.getByRole('button', { name: 'Aplicar' }));
}

const elegidas = () =>
  within(screen.getByRole('list', { name: 'Etiquetas elegidas' }))
    .getAllByRole('listitem')
    .map((li) => li.textContent);

describe('HE-13-HU05 · Filtrar los reportes por etiqueta', () => {
  it('HE-13-HU05-CA01 · Filtrar por una etiqueta', async () => {
    const { nucleo, filtro } = await abrir([CASA, TRABAJO]);
    // ET01: «Todas las etiquetas» y cada etiqueta; al abrir, «Todas las etiquetas».
    expect(elegidas()).toEqual(['Todas las etiquetas']);
    await waitFor(() => expect(ultimosFiltros(nucleo)).toEqual([[], [], []]));
    abrirElFiltro(filtro);
    expect(casilla('Todas las etiquetas').checked).toBe(true);
    fireEvent.click(casilla('Trabajo'));
    // PL-07: el reporte no cambia hasta «Aplicar».
    expect(ultimosFiltros(nucleo)).toEqual([[], [], []]);
    fireEvent.click(screen.getByRole('button', { name: 'Aplicar' }));
    // ET04: las tres secciones con el mismo filtro.
    await waitFor(() =>
      expect(ultimosFiltros(nucleo)).toEqual([['l-trabajo'], ['l-trabajo'], ['l-trabajo']]),
    );
    expect(elegidas()).toEqual(['Trabajo']);
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('HE-13-HU05-CA02 · Filtrar por varias etiquetas', async () => {
    const { nucleo, filtro } = await abrir([CASA, ESTUDIO, TRABAJO]);
    filtrar(filtro, 'Trabajo');
    filtrar(filtro, 'Casa');
    await waitFor(() => expect(ultimosFiltros(nucleo)[0]).toEqual(['l-trabajo', 'l-casa']));
  });

  it('RD-96 · El filtro admite hasta 3 etiquetas', async () => {
    const OCIO = etiqueta('l-ocio', 'Ocio');
    const { nucleo, filtro } = await abrir([CASA, ESTUDIO, OCIO, TRABAJO]);
    const motivo = () => screen.queryByText('Puedes elegir hasta 3 etiquetas.');
    abrirElFiltro(filtro);
    expect(screen.getByText('Hasta 3 etiquetas')).toBeTruthy();
    for (const n of ['Casa', 'Estudio']) fireEvent.click(casilla(n));
    expect(casilla('Trabajo').disabled).toBe(false);
    expect(motivo()).toBeNull();
    fireEvent.click(casilla('Ocio'));
    // Con 3, la 4.ª no se puede marcar y se ve el motivo; las marcadas y «Todas las etiquetas» siguen activas.
    expect(casilla('Trabajo').disabled).toBe(true);
    expect(motivo()).toBeTruthy();
    for (const n of ['Todas las etiquetas', 'Casa', 'Estudio', 'Ocio']) {
      expect(casilla(n).disabled).toBe(false);
    }
    // Al quitar una, la 4.ª vuelve a estar disponible y el motivo desaparece.
    fireEvent.click(casilla('Casa'));
    expect(casilla('Trabajo').disabled).toBe(false);
    expect(motivo()).toBeNull();
    fireEvent.click(casilla('Casa'));
    fireEvent.click(screen.getByRole('button', { name: 'Aplicar' }));
    await waitFor(() =>
      expect([...(ultimosFiltros(nucleo)[0] ?? [])].sort()).toEqual(['l-casa', 'l-estudio', 'l-ocio']),
    );
  });

  it('PL-07 · Escape cierra el desplegable sin aplicar y devuelve el foco a su botón', async () => {
    const { nucleo, filtro } = await abrir([CASA]);
    await waitFor(() => expect(ultimosFiltros(nucleo)).toEqual([[], [], []]));
    abrirElFiltro(filtro);
    expect(document.activeElement).toBe(casilla('Todas las etiquetas'));
    fireEvent.click(casilla('Casa'));
    fireEvent.keyDown(document.activeElement as Element, { key: 'Escape' });
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(document.activeElement).toBe(within(filtro).getByRole('button', { name: 'Filtrar etiqueta' }));
    expect(elegidas()).toEqual(['Todas las etiquetas']);
    expect(ultimosFiltros(nucleo)).toEqual([[], [], []]);
  });

  it('HE-13-HU05-CA03 · Quitar el filtro de etiquetas', async () => {
    const { nucleo, filtro } = await abrir([CASA, TRABAJO]);
    filtrar(filtro, 'Trabajo');
    await waitFor(() => expect(ultimosFiltros(nucleo)[0]).toEqual(['l-trabajo']));
    filtrar(filtro, 'Todas las etiquetas');
    await waitFor(() => expect(ultimosFiltros(nucleo)).toEqual([[], [], []]));
  });

  it('HE-13-HU05-CA04 · Etiqueta sin tarjetas en el rango de fechas', async () => {
    const { filtro } = await abrir([ESTUDIO], (n) =>
      n.responder('report_get_status_breakdown', () => ({ ok: true, value: VACIO })),
    );
    filtrar(filtro, 'Estudio');
    expect(
      (await screen.findAllByText('No hay datos para este rango de fechas y estos filtros.')).length,
    ).toBeGreaterThan(0);
  });

  it('HE-13-HU05-CA05 · Sin etiquetas creadas', async () => {
    const { filtro } = await abrir([]);
    // ET06: deshabilitado con el texto (RT-04).
    const boton = within(filtro).getByRole('button', { name: 'Filtrar etiqueta' }) as HTMLButtonElement;
    expect(boton.disabled).toBe(true);
    expect(within(filtro).getByText('Aún no tienes etiquetas.')).toBeTruthy();
  });

  it('HE-13-HU05-CA06 · Etiqueta eliminada que era la única seleccionada', async () => {
    const { nucleo, filtro } = await abrir([CASA, TRABAJO]);
    filtrar(filtro, 'Trabajo');
    await waitFor(() => expect(ultimosFiltros(nucleo)[0]).toEqual(['l-trabajo']));
    // Se elimina «Trabajo» en Etiquetas: llega EV-08.
    nucleo.etiquetas.splice(0, nucleo.etiquetas.length, CASA);
    nucleo.emitir('labels_changed', { ids: ['l-trabajo'], op: 'delete', origin: 'local' });
    // ET07, ET08: vuelve a «Todas las etiquetas» y recalcula con todas las tarjetas.
    await waitFor(() => expect(ultimosFiltros(nucleo)).toEqual([[], [], []]));
    expect(elegidas()).toEqual(['Todas las etiquetas']);
    abrirElFiltro(filtro);
    expect(screen.queryByRole('checkbox', { name: 'Trabajo' })).toBeNull();
  });

  it('HE-13-HU05-CA07 · Etiqueta eliminada con otras etiquetas seleccionadas', async () => {
    const { nucleo, filtro } = await abrir([CASA, TRABAJO]);
    filtrar(filtro, 'Trabajo', 'Casa');
    await waitFor(() => expect(ultimosFiltros(nucleo)[0]).toEqual(['l-trabajo', 'l-casa']));
    nucleo.etiquetas.splice(0, nucleo.etiquetas.length, CASA);
    nucleo.emitir('labels_changed', { ids: ['l-trabajo'], op: 'delete', origin: 'local' });
    await waitFor(() => expect(ultimosFiltros(nucleo)[0]).toEqual(['l-casa']));
    expect(elegidas()).toEqual(['Casa']);
  });
});
