// PL-05 (SPEC_Planificador.md PL-05, partes 5, 6 y 10): «Mes y año» y «Escribir año». Hoy es el sábado 14/11/2026.
// La geometría de las huellas 204-1442 y 219-14757 está en e2e/PL-05.spec.ts.
import { act, fireEvent, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { abrirPantalla, fijarHoy, llamadasA, screen } from '../kanban/pruebas';
import { Calendario } from './Calendario';

beforeEach(fijarHoy);
afterEach(() => {
  vi.useRealTimers();
});

const boton = (nombre: string | RegExp) => screen.getByRole('button', { name: nombre }) as HTMLButtonElement;
const pulsar = async (nombre: string | RegExp) => {
  await act(async () => {
    fireEvent.click(boton(nombre));
  });
};
const campo = () => screen.getByRole('textbox', { name: 'Año' }) as HTMLInputElement;
const escape = async () => {
  await act(async () => {
    fireEvent.keyDown(document.activeElement ?? document.body, { key: 'Escape' });
  });
};

async function abrirEscribirAnio() {
  const nucleo = await abrirPantalla('calendar', 'Calendario', Calendario);
  await pulsar('Noviembre 2026');
  await pulsar('Año 2026');
  return nucleo;
}

/** Una tecla del teclado en pantalla: los días del mes también son botones con número. */
async function pulsarTecla(tecla: string) {
  const marco = screen.getByRole('dialog', { name: 'Elegir año' });
  await act(async () => {
    fireEvent.click(within(marco).getByRole('button', { name: tecla }));
  });
}

async function teclear(anio: string) {
  for (let i = 0; i < 4; i++) await pulsarTecla('Borrar');
  for (const digito of anio) await pulsarTecla(digito);
}

describe('PL-05 · Escribir año', () => {
  it('se abre desde el campo del año, con el foco en él, su ayuda permanente y el teclado numérico', async () => {
    await abrirEscribirAnio();
    const marco = screen.getByRole('dialog', { name: 'Elegir año' });
    expect(campo().value).toBe('2026');
    expect(document.activeElement).toBe(campo());
    expect(within(marco).getByText('Escribe un año entre 1970 y 2100.')).toBeTruthy();
    for (const tecla of ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9', 'Borrar', 'Listo', 'Cancelar']) {
      expect(within(marco).getByRole('button', { name: tecla })).toBeTruthy();
    }
    expect(screen.queryByRole('dialog', { name: 'Mes y año' })).toBeNull();
  });

  it('las teclas escriben hasta 4 dígitos y «Borrar» quita el último', async () => {
    await abrirEscribirAnio();
    await pulsarTecla('5');
    expect(campo().value).toBe('2026');
    await pulsarTecla('Borrar');
    await pulsarTecla('7');
    expect(campo().value).toBe('2027');
  });

  it.each(['1969', '2101'])('con %s los meses quedan deshabilitados, sin mensaje de error', async (anio) => {
    await abrirEscribirAnio();
    await teclear(anio);
    await pulsar('Listo');
    expect(boton(`Año ${anio}`)).toBeTruthy();
    for (const mes of ['Enero', 'Noviembre', 'Diciembre']) expect(boton(mes).disabled).toBe(true);
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('con 2027, «Listo» vuelve a «Mes y año» y elegir un mes cierra y lo muestra', async () => {
    const nucleo = await abrirEscribirAnio();
    await teclear('2027');
    await pulsar('Listo');
    expect(document.activeElement).toBe(boton('Año 2027'));
    await pulsar('Marzo');
    expect(llamadasA(nucleo, 'calendar_get_month').at(-1)).toEqual({ year: 2027, month: 3 });
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(document.activeElement).toBe(boton('Marzo 2027'));
  });

  it('Enter en el campo equivale a «Listo»', async () => {
    await abrirEscribirAnio();
    fireEvent.change(campo(), { target: { value: '2031' } });
    await act(async () => {
      fireEvent.keyDown(campo(), { key: 'Enter' });
    });
    expect(boton('Año 2031')).toBeTruthy();
  });

  it('«Cancelar» y Escape descartan lo escrito y vuelven a «Mes y año»', async () => {
    await abrirEscribirAnio();
    await teclear('2040');
    await pulsar('Cancelar');
    expect(document.activeElement).toBe(boton('Año 2026'));
    await pulsar('Año 2026');
    await teclear('2040');
    await escape();
    expect(screen.getByRole('dialog', { name: 'Mes y año' })).toBeTruthy();
    expect(document.activeElement).toBe(boton('Año 2026'));
  });
});

describe('PL-05 · Mes y año con teclado', () => {
  it('las flechas recorren la cuadrícula de 4 columnas y Escape cierra y devuelve el foco', async () => {
    await abrirPantalla('calendar', 'Calendario', Calendario);
    await pulsar('Noviembre 2026');
    boton('Febrero').focus();
    const flecha = (key: string) => fireEvent.keyDown(document.activeElement as Element, { key });
    flecha('ArrowRight');
    expect(document.activeElement).toBe(boton('Marzo'));
    flecha('ArrowDown');
    expect(document.activeElement).toBe(boton('Julio'));
    flecha('ArrowLeft');
    expect(document.activeElement).toBe(boton('Junio'));
    flecha('ArrowUp');
    expect(document.activeElement).toBe(boton('Febrero'));
    // En el borde no se mueve.
    flecha('ArrowUp');
    expect(document.activeElement).toBe(boton('Febrero'));
    await escape();
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(document.activeElement).toBe(boton('Noviembre 2026'));
  });
});
