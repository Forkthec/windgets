// PL-03 (SPEC_Planificador.md PL-03, partes 5, 6, 8 y 10): carga, fallo de lectura, mes sin tarjetas y la rejilla con
// teclado (S7). Hoy es el sábado 14/11/2026. El recorrido en un navegador real está en e2e/PL-03.spec.ts.
import { act, fireEvent, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Card } from '@/types';
import { abrirPantalla, fijarHoy, screen, tarjeta } from '../kanban/pruebas';
import { Calendario } from './Calendario';

beforeEach(fijarHoy);
afterEach(() => {
  vi.useRealTimers();
});

const abrir = (tarjetas: Card[] = [], preparar?: Parameters<typeof abrirPantalla>[4]) =>
  abrirPantalla('calendar', 'Calendario', Calendario, tarjetas, preparar);

const boton = (fecha: string) => {
  const b = screen.getByTestId(`calendario-dia-${fecha}`).querySelector('button');
  if (!b) throw new Error(`No está el día ${fecha}`);
  return b;
};

async function tecla(key: string) {
  await act(async () => {
    fireEvent.keyDown(document.activeElement ?? document.body, { key });
  });
}

const enfocado = () => (document.activeElement as HTMLElement | null)?.dataset.fecha;

describe('PL-03 · estados del Calendario', () => {
  it('si la lectura falla lo dice con «Reintentar», que vuelve a leer', async () => {
    let falla = true;
    await abrir([], (n) => {
      n.responder('calendar_get_month', () =>
        falla
          ? { ok: false, error: { code: 'internal.unexpected', message: '' } }
          : { ok: true, value: { year: 2026, month: 11, days: [] } },
      );
    });
    expect(screen.getByRole('alert').textContent).toBe(
      'No pudimos cargar el calendario. Intenta de nuevo más tarde.',
    );
    expect(screen.getByRole('main', { name: 'Calendario' }).getAttribute('aria-busy')).toBe('false');
    // Con el fallo no se dice que el mes esté vacío.
    expect(screen.queryByText('No tienes tarjetas este mes.')).toBeNull();
    falla = false;
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Reintentar' }));
    });
    expect(screen.queryByRole('alert')).toBeNull();
    expect(screen.getByText('No tienes tarjetas este mes.')).toBeTruthy();
  });

  it('con tarjetas en el mes no sale el texto de vacío', async () => {
    await abrir([tarjeta({ title: 'Informe', due_date: '2026-11-20' })]);
    expect(screen.queryByText('No tienes tarjetas este mes.')).toBeNull();
  });

  it('una semana que tarda en llegar muestra el esqueleto', async () => {
    await abrir([], (n) => {
      n.responder('calendar_get_week', () => new Promise(() => {}) as never);
    });
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Semana' }));
    });
    expect(await screen.findByTestId('calendario-esqueleto', {}, { timeout: 2000 })).toBeTruthy();
    expect(screen.getByRole('main', { name: 'Calendario' }).getAttribute('aria-busy')).toBe('true');
  });
});

describe('PL-03 (S7) · la rejilla con teclado', () => {
  it('solo un día está en el orden de Tab: hoy, y en otro mes el primero', async () => {
    await abrir();
    const enTab = () =>
      Array.from(document.querySelectorAll<HTMLElement>('.wg-calendario__numero'))
        .filter((b) => b.tabIndex === 0)
        .map((b) => b.dataset.fecha);
    expect(enTab()).toEqual(['2026-11-14']);
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Mes siguiente' }));
    });
    expect(enTab()).toEqual(['2026-12-01']);
  });

  it('las flechas mueven el foco un día o una semana y el día enfocado queda en el orden de Tab', async () => {
    await abrir();
    boton('2026-11-14').focus();
    await tecla('ArrowRight');
    expect(enfocado()).toBe('2026-11-15');
    await tecla('ArrowDown');
    expect(enfocado()).toBe('2026-11-22');
    expect(boton('2026-11-22').tabIndex).toBe(0);
    expect(boton('2026-11-14').tabIndex).toBe(-1);
  });

  it('del 30 pasa al 1 del mes siguiente, cambia de mes y lo anuncia', async () => {
    await abrir();
    boton('2026-11-30').focus();
    await tecla('ArrowRight');
    expect(screen.getByRole('heading', { name: 'Diciembre 2026' })).toBeTruthy();
    expect(enfocado()).toBe('2026-12-01');
    const anuncio = screen.getByTestId('calendario-anuncio');
    expect(anuncio.getAttribute('aria-live')).toBe('polite');
    expect(anuncio.textContent).toBe('Diciembre 2026');
  });

  it('Re Pág cambia de mes conservando el día', async () => {
    await abrir();
    boton('2026-11-14').focus();
    await tecla('PageUp');
    expect(screen.getByRole('heading', { name: 'Octubre 2026' })).toBeTruthy();
    expect(enfocado()).toBe('2026-10-14');
  });

  it('Escape cierra el Panel del día y devuelve el foco a su día', async () => {
    await abrir();
    await act(async () => {
      fireEvent.click(boton('2026-11-20'));
    });
    const panel = screen.getByRole('region', { name: 'Panel del día' });
    within(panel).getByRole('button', { name: 'Cerrar' }).focus();
    await tecla('Escape');
    expect(screen.queryByRole('region', { name: 'Panel del día' })).toBeNull();
    expect(enfocado()).toBe('2026-11-20');
  });
});

describe('PL-04 · estados del Panel del día', () => {
  const abrirDia = async (fecha: string) => {
    await act(async () => {
      fireEvent.click(boton(fecha));
    });
    return screen.getByRole('region', { name: 'Panel del día' });
  };

  it('al abrirse el foco entra al encabezado, con la fecha larga', async () => {
    await abrir();
    const panel = await abrirDia('2026-11-20');
    const titulo = within(panel).getByRole('heading', { name: 'Viernes, 20 de noviembre' });
    expect(document.activeElement).toBe(titulo);
  });

  it('si la lectura falla lo dice con «Reintentar», que vuelve a leer', async () => {
    let falla = true;
    await abrir([], (n) => {
      n.responder('calendar_get_day', () =>
        falla
          ? { ok: false, error: { code: 'internal.unexpected', message: '' } }
          : { ok: true, value: { date: '2026-11-20', cards: [], can_create: true } },
      );
    });
    const panel = await abrirDia('2026-11-20');
    expect(within(panel).getByRole('alert').textContent).toBe(
      'No pudimos cargar las tarjetas de este día. Intenta de nuevo más tarde.',
    );
    expect(panel.getAttribute('aria-busy')).toBe('false');
    falla = false;
    await act(async () => {
      fireEvent.click(within(panel).getByRole('button', { name: 'Reintentar' }));
    });
    expect(within(panel).queryByRole('alert')).toBeNull();
    expect(within(panel).getByText('No tienes tarjetas para este día.')).toBeTruthy();
  });

  it('un día que tarda en llegar muestra el esqueleto', async () => {
    await abrir([], (n) => {
      n.responder('calendar_get_day', () => new Promise(() => {}) as never);
    });
    const panel = await abrirDia('2026-11-20');
    expect(await within(panel).findByTestId('panel-del-dia-esqueleto', {}, { timeout: 2000 })).toBeTruthy();
    expect(panel.getAttribute('aria-busy')).toBe('true');
  });
});
