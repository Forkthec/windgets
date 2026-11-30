// HE-11-HU02 · Asignar una tarjeta a un bloque horario de la agenda diaria. Las reglas del Núcleo tienen su
// prueba ca_he_11_hu02_* en servicio_del_planificador/pruebas_de_la_agenda.rs; el arrastre real y los mensajes,
// en e2e/HE-11-HU02.spec.ts (CA01, CA04, CA05). Aquí: la regla que traduce el lugar donde se suelta y cómo se
// ven las tarjetas de un bloque.
import { act, fireEvent, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { abrirPantalla, fijarHoy, llamadasA, screen, tarjeta } from '../kanban/pruebas';
import { Agenda } from './Agenda';
import { asignacionDelArrastre } from './arrastre';
import type { Card } from '@/types';

beforeEach(() => {
  fijarHoy();
  Element.prototype.scrollIntoView = () => {};
});
afterEach(() => {
  vi.useRealTimers();
});

describe('HE-11-HU02 · Asignar una tarjeta a un bloque horario', () => {
  it('HE-11-HU02-CA01 · Asignar una tarjeta a un bloque horario', () => {
    // ET01: desde Tarjetas sin horario (sin hora) hasta el bloque de las 10 del día consultado.
    expect(asignacionDelArrastre('t1', null, { hora: 10 }, '2026-11-14')).toEqual({
      card_id: 't1',
      date: '2026-11-14',
      hour: 10,
    });
    // Fuera de todo bloque no hay asignación: la tarjeta vuelve a su lugar.
    expect(asignacionDelArrastre('t1', null, undefined, '2026-11-14')).toBeNull();
  });

  it('HE-11-HU02-CA02 · Asignar varias tarjetas al mismo bloque horario', async () => {
    await abrirPantalla('agenda', 'Agenda diaria', Agenda, [
      tarjeta({ title: 'Estudiar redes', scheduled_date: '2026-11-14', scheduled_hour: 16 }),
      tarjeta({ title: 'Leer capítulo 3', scheduled_date: '2026-11-14', scheduled_hour: 16 }),
    ]);
    // ET04, ET05: las dos en el bloque, una debajo de la otra (una lista).
    const bloque = screen.getByRole('region', { name: '16:00 – 17:00' });
    const lista = within(bloque).getByRole('list');
    // Cada tarjeta es un elemento de la lista; su título va primero (después, «Quitar del horario», HE-11-HU03).
    expect(
      within(lista)
        .getAllByRole('listitem')
        .map((li) => li.querySelector('.wg-tarjeta__titulo')?.textContent),
    ).toEqual(['Estudiar redes', 'Leer capítulo 3']);
  });

  it('HE-11-HU02-CA03 · Cambiar una tarjeta de bloque horario', () => {
    // ET03: desde el bloque de las 10 al de las 12; soltarla en su mismo bloque no cambia nada.
    expect(asignacionDelArrastre('t1', 10, { hora: 12 }, '2026-11-14')).toEqual({
      card_id: 't1',
      date: '2026-11-14',
      hour: 12,
    });
    expect(asignacionDelArrastre('t1', 10, { hora: 10 }, '2026-11-14')).toBeNull();
  });

  it('HE-11-HU02-CA04 · Asignar una tarjeta a un bloque horario que ya pasó', async () => {
    // El Núcleo responde time_block.past; la agenda marca qué bloques ya terminaron (is_past) para
    // deshabilitarlos durante el arrastre (ET07, en e2e).
    await abrirPantalla('agenda', 'Agenda diaria', Agenda);
    expect(screen.getByRole('region', { name: '09:00 – 10:00' })).toBeTruthy();
    expect(asignacionDelArrastre('t1', null, { hora: 9 }, '2026-11-14')).not.toBeNull();
  });

  it('HE-11-HU02-CA05 · Asignar una tarjeta después de su fecha límite', () => {
    // La regla es del Núcleo (time_block.after_due_date); la vista envía la asignación y muestra el mensaje.
    expect(asignacionDelArrastre('t1', null, { hora: 10 }, '2026-10-22')).toEqual({
      card_id: 't1',
      date: '2026-10-22',
      hour: 10,
    });
  });
});

describe('PL-06t (S7) · «Programar» con el teclado', () => {
  const teclear = async (elemento: Element, key: string) => {
    await act(async () => {
      fireEvent.keyDown(elemento, { key });
    });
  };
  const item = (titulo: string) => screen.getByRole('button', { name: titulo }).closest('li') as HTMLElement;
  const lista = () => screen.getByRole('listbox', { name: 'Bloques libres' }) as HTMLSelectElement;
  const opciones = () => Array.from(lista().options).map((o) => o.textContent);

  async function abrir(tarjetas = [tarjeta({ title: 'Estudiar redes' })]) {
    // El Núcleo de prueba no asigna bloques: se responde aquí.
    return abrirPantalla('agenda', 'Agenda diaria', Agenda, tarjetas, (n) => {
      n.responder('card_assign_time_block', (params) => {
        const { card_id, date, hour } = params as { card_id: string; date: string; hour: number };
        const t = n.tarjetas.find((c) => c.id === card_id) as Card;
        Object.assign(t, { scheduled_date: date, scheduled_hour: hour });
        return { ok: true, value: t };
      });
    });
  }

  it('Enter en una tarjeta abre «Programar» con los bloques libres que no han pasado y el foco en la lista', async () => {
    await abrir([
      tarjeta({ title: 'Estudiar redes' }),
      tarjeta({ title: 'Reunión', scheduled_date: '2026-11-14', scheduled_hour: 15 }),
    ]);
    await teclear(item('Estudiar redes'), 'Enter');
    expect(screen.getByRole('dialog', { name: 'Programar' })).toBeTruthy();
    expect(document.activeElement).toBe(lista());
    // Son las 14:25: desde las 14:00 y sin el bloque ocupado de las 15:00; no ofrece «Quitar del horario».
    expect(opciones().slice(0, 3)).toEqual(['14:00 – 15:00', '16:00 – 17:00', '17:00 – 18:00']);
    expect(opciones()).toHaveLength(9);
  });

  it('Enter sobre un bloque asigna la tarjeta, que recupera el foco en su lugar nuevo', async () => {
    const nucleo = await abrir();
    await teclear(item('Estudiar redes'), 'Enter');
    fireEvent.change(lista(), { target: { value: '16' } });
    await teclear(lista(), 'Enter');
    expect(llamadasA(nucleo, 'card_assign_time_block')).toEqual([
      { card_id: expect.any(String), date: '2026-11-14', hour: 16 },
    ]);
    expect(screen.queryByRole('dialog')).toBeNull();
    const bloque = screen.getByRole('region', { name: '16:00 – 17:00' });
    expect(document.activeElement).toBe(within(bloque).getByRole('listitem'));
  });

  it('Escape cierra sin escribir y devuelve el foco a la tarjeta', async () => {
    const nucleo = await abrir();
    item('Estudiar redes').focus();
    await teclear(item('Estudiar redes'), 'Enter');
    await teclear(document.activeElement as Element, 'Escape');
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(llamadasA(nucleo, 'card_assign_time_block')).toEqual([]);
    expect(document.activeElement).toBe(item('Estudiar redes'));
  });

  it('una tarjeta con bloque ofrece «Quitar del horario»', async () => {
    const nucleo = await abrir([
      tarjeta({ title: 'Reunión', scheduled_date: '2026-11-14', scheduled_hour: 15 }),
    ]);
    await teclear(item('Reunión'), 'Enter');
    expect(opciones().at(-1)).toBe('Quitar del horario');
    fireEvent.change(lista(), { target: { value: 'quitar' } });
    await teclear(lista(), 'Enter');
    expect(llamadasA(nucleo, 'card_unassign_time_block')).toHaveLength(1);
    expect(document.activeElement).toBe(item('Reunión'));
  });

  it('en un día pasado una tarjeta sin horario avisa en lugar de abrir una lista vacía', async () => {
    await abrir();
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Día anterior' }));
    });
    await teclear(item('Estudiar redes'), 'Enter');
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(screen.getByText('No puedes asignar tarjetas a un bloque horario que ya pasó.')).toBeTruthy();
  });

  it('Enter en el título sigue abriendo el Detalle, no «Programar»', async () => {
    await abrir();
    await teclear(screen.getByRole('button', { name: 'Estudiar redes' }), 'Enter');
    expect(screen.queryByRole('dialog', { name: 'Programar' })).toBeNull();
  });
});
