// PL-EV32 · El aviso del recordatorio de una tarjeta en la aplicación.
import { act, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import type { Escuchar } from '@/ipc/eventos';
import type { AuthSessionState, Invoke, Result } from '@/types';
import { VentanaPrincipal } from './VentanaPrincipal';

const SESION: Result<AuthSessionState> = {
  ok: true,
  value: { state: 'signed_in', user_id: 'u-1', alias: 'Paula', token: 'valid' },
};

describe('PL-EV32 · Recordatorio de una tarjeta', () => {
  it('al llegar EV-32 muestra el mensaje con el título de la tarjeta', async () => {
    const oyentes = new Map<string, Array<(c: unknown) => void>>();
    const invocar = ((comando: string) =>
      Promise.resolve(
        comando === 'auth_get_session' ? SESION : { ok: false, error: { code: 'internal.unexpected' } },
      )) as unknown as Invoke;
    const escuchar = ((evento: string, alRecibir: (c: unknown) => void) => {
      oyentes.set(evento, [...(oyentes.get(evento) ?? []), alRecibir]);
      return () => undefined;
    }) as unknown as Escuchar;
    render(
      <VentanaPrincipal
        invocar={invocar}
        escuchar={escuchar}
        pantallas={{ planner_daily: () => <main aria-label="Planificador diario" /> }}
      />,
    );
    await screen.findByRole('main', { name: 'Planificador diario' });
    // La pantalla puede verse antes de que el aviso se suscriba.
    await waitFor(() => expect(oyentes.get('card_reminder_due')).toBeTruthy());
    act(() => {
      for (const o of oyentes.get('card_reminder_due') ?? [])
        o({ card_id: 'c-1', title: 'Entregar el informe', hour: 10, notifications_blocked: true });
    });
    expect(await screen.findByText('Es la hora de «Entregar el informe».')).toBeTruthy();
    // EC-15r: además, el aviso de que Windows no admitió la notificación.
    expect(
      screen.getByText(
        'Windows tiene desactivadas las notificaciones de Windgets. Los recordatorios solo se ven en la aplicación.',
      ),
    ).toBeTruthy();
  });
});
