// PL-01a (S6, SPEC_Planificador.md PL-01): qué hora pide soltar una fila y qué aviso sale si el Núcleo lo rechaza.
// jsdom no calcula posiciones: el arrastre real está en e2e/PL-01a.spec.ts.
import { describe, expect, it } from 'vitest';
import type { ErrorCode, PlannerItem } from '@/types';
import { avisoDelArrastre, destinoDelArrastre, indiceDeInsercion } from './arrastre';

/** Filas «a», «b», «c»… con las horas dadas, en el orden del Núcleo. */
const filas = (...horas: Array<number | null>) =>
  horas.map((hour, i) => ({ card: { id: 'abcdef'[i] }, hour }) as unknown as PlannerItem);

describe('PL-01a · hueco donde cae la fila', () => {
  const demas = [
    { top: 0, height: 44 },
    { top: 46, height: 44 },
  ];

  it.each([
    [-5, 0],
    [21, 0],
    [23, 1],
    [67, 1],
    [69, 2],
    [300, 2],
  ])('con el puntero en y=%d cae en el hueco %d', (y, indice) => {
    expect(indiceDeInsercion(demas, y)).toBe(indice);
  });
});

describe('PL-01a · la hora que pide soltar (S6)', () => {
  it('toma la de la fila que queda debajo: la fila 3 soltada sobre la 1 pide la hora de la 1', () => {
    expect(destinoDelArrastre(filas(8, 10, 12), 'c', 0)).toEqual({ tipo: 'asignar', hora: 8 });
  });

  it('al final de la lista, la de la fila de arriba', () => {
    expect(destinoDelArrastre(filas(8, 10, 12), 'a', 2)).toEqual({ tipo: 'asignar', hora: 12 });
  });

  it('si la de debajo no tiene hora, la de la otra vecina', () => {
    expect(destinoDelArrastre(filas(8, null, 12), 'c', 1)).toEqual({ tipo: 'asignar', hora: 8 });
  });

  it('sin vecinas con hora no hay nada que pedir', () => {
    expect(destinoDelArrastre(filas(8, null, null), 'b', 2)).toEqual({ tipo: 'sin_hora' });
    expect(destinoDelArrastre(filas(null, null), 'b', 0)).toEqual({ tipo: 'sin_hora' });
  });

  it('soltar donde ya estaba, o donde la hora no cambia, no escribe', () => {
    expect(destinoDelArrastre(filas(8, 10, 12), 'b', 1)).toEqual({ tipo: 'nada' });
    expect(destinoDelArrastre(filas(8, 10, 10), 'c', 1)).toEqual({ tipo: 'nada' });
    expect(destinoDelArrastre(filas(8), 'z', 0)).toEqual({ tipo: 'nada' });
  });
});

describe('PL-01a · avisos del arrastre (parte 8)', () => {
  const aviso = (code: ErrorCode, message = 'Texto del Núcleo.') => avisoDelArrastre({ code, message });

  it.each<ErrorCode>(['time_block.past', 'time_block.after_due_date'])(
    '%s es Advertencia con su texto',
    (c) => {
      expect(aviso(c)).toEqual({ texto: 'Texto del Núcleo.', tipo: 'advertencia' });
    },
  );

  it('una tarjeta que ya no existe es Información', () => {
    expect(aviso('card.not_found')).toEqual({ texto: 'Texto del Núcleo.', tipo: 'info' });
  });

  it('cualquier otro fallo es Error con el texto de G1h, nunca el genérico vacío', () => {
    expect(aviso('internal.unexpected', '')).toEqual({
      texto: 'No pudimos completar la operación. Intenta de nuevo más tarde.',
      tipo: 'error',
    });
  });

  it('una sesión vencida no suma otro aviso', () => {
    expect(aviso('session.expired')).toBeNull();
  });
});
