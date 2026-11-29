// AC-10 · Sesión vencida dentro de la app (docs/implementacion/SPEC_Cuenta_y_Acceso.md AC-10; RD-89, RD-131). Dos
// entradas llevan al mismo resultado: EV-01 `session_changed` con `reason: 'token_expired'` y cualquier orden que
// responda `session.expired`. La app vuelve a Inicio de sesión con la píldora Error `SESION_VENCIDA`, que no se
// cierra sola, y el foco en el correo.
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { useEffect } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Escuchar } from '@/ipc/eventos';
import type { ErrorCode, Invoke } from '@/types';
import textos from '@/types/messages.es.json';
import { useNucleo, VentanaPrincipal } from './VentanaPrincipal';

afterEach(cleanup);

const AVISO = 'Tu sesión venció. Inicia sesión de nuevo.';

type Carga = { state: 'signed_in' | 'signed_out'; alias: string | null; reason: string };

interface Pendiente {
  comando: string;
  responder: (codigo: ErrorCode | null) => void;
}

/**
 * Núcleo simulado. `auth_get_session` responde `sesionInicial` (o espera, con `null`); `probe` queda pendiente hasta
 * que la prueba lo responda; el resto responde bien.
 */
function nucleo(sesionInicial: 'signed_in' | 'signed_out' | null = 'signed_in') {
  const oyentes: Array<(c: Carga) => void> = [];
  const pendientes: Pendiente[] = [];
  const comandos: string[] = [];
  let responderSesion: ((estado: 'signed_in' | 'signed_out') => void) | null = null;
  const invocar = vi.fn((comando: string) => {
    comandos.push(comando);
    if (comando === 'auth_get_session') {
      const respuesta = (state: 'signed_in' | 'signed_out') => ({
        ok: true,
        value: state === 'signed_in' ? { state, user_id: 'u-1', alias: 'Prueba', token: 't' } : { state },
      });
      if (sesionInicial) return Promise.resolve(respuesta(sesionInicial));
      return new Promise((r) => {
        responderSesion = (estado) => r(respuesta(estado));
      });
    }
    if (comando === 'probe')
      return new Promise((r) => {
        pendientes.push({
          comando,
          responder: (codigo) =>
            r(
              codigo
                ? { ok: false, error: { code: codigo, message: codigo === 'session.expired' ? AVISO : 'x' } }
                : { ok: true, value: {} },
            ),
        });
      });
    if (comando === 'sync_get_status')
      return Promise.resolve({ ok: true, value: { status: 'synced', pending_count: 0, last_sync_at: null } });
    if (comando === 'wallpaper_get_status') return Promise.resolve({ ok: true, value: { state: 'ok' } });
    if (comando === 'app_get_menu_collapsed')
      return Promise.resolve({ ok: true, value: { collapsed: false } });
    return Promise.resolve({ ok: false, error: { code: 'internal.unexpected', message: '' } });
  });
  const escuchar = ((evento: string, alRecibir: (c: Carga) => void) => {
    if (evento === 'session_changed') oyentes.push(alRecibir);
    return () => {
      const i = oyentes.indexOf(alRecibir);
      if (i >= 0) oyentes.splice(i, 1);
    };
  }) as unknown as Escuchar;
  const emitir = (carga: Carga) => act(() => oyentes.forEach((o) => o(carga)));
  const responder = async (i: number, codigo: ErrorCode | null) => {
    await act(async () => {
      pendientes[i]?.responder(codigo);
    });
  };
  return {
    invocar: invocar as unknown as Invoke,
    escuchar,
    emitir,
    responder,
    comandos,
    pendientes,
    responderSesion: (estado: 'signed_in' | 'signed_out') => act(async () => responderSesion?.(estado)),
  };
}

const vencio = (): Carga => ({ state: 'signed_out', alias: null, reason: 'token_expired' });
const entro = (): Carga => ({ state: 'signed_in', alias: 'Prueba', reason: 'sign_in' });

/** Una pantalla que lanza `probe` al montarse, tantas veces como `veces`. */
function pantallaQuePrueba(veces = 1) {
  return function Prueba() {
    const { invocar } = useNucleo();
    useEffect(() => {
      for (let i = 0; i < veces; i++) void invocar('probe' as never, {} as never);
    }, [invocar]);
    return <main aria-label="Planificador diario" />;
  };
}

function Login() {
  return (
    <main aria-label="Inicio de sesión">
      <input type="email" aria-label="Correo electrónico" />
    </main>
  );
}

function abrir(n: ReturnType<typeof nucleo>, veces = 1) {
  return render(
    <VentanaPrincipal
      invocar={n.invocar}
      escuchar={n.escuchar}
      pantallas={{ planner_daily: pantallaQuePrueba(veces) }}
      pantallasDeCuenta={{ sign_in: Login }}
    />,
  );
}

const enLogin = () => screen.findByRole('main', { name: 'Inicio de sesión' });
const avisos = () => screen.queryAllByText(AVISO);

describe('AC-10 · Sesión vencida dentro de la app', () => {
  it('una orden que responde `session.expired` vuelve a Inicio de sesión con la píldora Error y el foco en el correo', async () => {
    const n = nucleo();
    abrir(n);
    await screen.findByRole('main', { name: 'Planificador diario' });
    await waitFor(() => expect(n.pendientes).toHaveLength(1));
    await n.responder(0, 'session.expired');
    await enLogin();
    const aviso = screen.getByText(AVISO).closest('.wg-resultado');
    expect(aviso?.classList.contains('wg-resultado--error')).toBe(true);
    expect(aviso?.getAttribute('role')).toBe('alert');
    expect(document.activeElement).toBe(screen.getByRole('textbox', { name: 'Correo electrónico' }));
    expect(textos.SESION_VENCIDA).toBe(AVISO);
  });

  it('EV-01 `session_changed` con `token_expired` lleva al mismo resultado', async () => {
    const n = nucleo();
    abrir(n);
    await screen.findByRole('main', { name: 'Planificador diario' });
    n.emitir(vencio());
    await enLogin();
    expect(avisos()).toHaveLength(1);
    expect(document.activeElement).toBe(screen.getByRole('textbox', { name: 'Correo electrónico' }));
  });

  it.each<ErrorCode>([
    'internal.unexpected',
    'net.offline',
    'service.unavailable',
    'auth.invalid_credentials',
  ])('otro error (%s) no cierra la sesión ni muestra el aviso', async (codigo) => {
    const n = nucleo();
    abrir(n);
    await waitFor(() => expect(n.pendientes).toHaveLength(1));
    await n.responder(0, codigo);
    expect(screen.getByRole('main', { name: 'Planificador diario' })).toBeTruthy();
    expect(avisos()).toHaveLength(0);
  });

  it.each(['sign_out', 'sign_in', 'registered'])(
    'otro motivo de cierre (%s) vuelve a Inicio de sesión sin el aviso',
    async (reason) => {
      const n = nucleo();
      abrir(n);
      await screen.findByRole('main', { name: 'Planificador diario' });
      n.emitir({ state: 'signed_out', alias: null, reason });
      await enLogin();
      expect(avisos()).toHaveLength(0);
    },
  );

  it('no se cierra sola', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    try {
      const n = nucleo();
      abrir(n);
      await screen.findByRole('main', { name: 'Planificador diario' });
      n.emitir(vencio());
      await enLogin();
      await act(async () => {
        vi.advanceTimersByTime(30_000);
      });
      expect(avisos()).toHaveLength(1);
    } finally {
      vi.useRealTimers();
    }
  });

  it('dos respuestas a la vez, o el evento y la respuesta, muestran un solo aviso', async () => {
    const n = nucleo();
    abrir(n, 2);
    await waitFor(() => expect(n.pendientes).toHaveLength(2));
    n.emitir(vencio());
    await n.responder(0, 'session.expired');
    await n.responder(1, 'session.expired');
    n.emitir(vencio());
    await enLogin();
    expect(avisos()).toHaveLength(1);
  });

  it('se cierra con «×»; al iniciar sesión se quita y un vencimiento posterior lo vuelve a mostrar', async () => {
    const n = nucleo();
    abrir(n);
    await screen.findByRole('main', { name: 'Planificador diario' });
    n.emitir(vencio());
    await enLogin();
    fireEvent.click(screen.getByRole('button', { name: 'Cerrar mensaje' }));
    expect(avisos()).toHaveLength(0);
    // Otro evento de la sesión que ya venció no lo vuelve a abrir.
    n.emitir(vencio());
    expect(avisos()).toHaveLength(0);

    n.emitir(entro());
    await screen.findByRole('main', { name: 'Planificador diario' });
    n.emitir(vencio());
    await enLogin();
    expect(avisos()).toHaveLength(1);
    // Con el aviso a la vista, iniciar sesión lo quita.
    n.emitir(entro());
    await screen.findByRole('main', { name: 'Planificador diario' });
    expect(avisos()).toHaveLength(0);
  });

  it('una respuesta de la sesión anterior no cierra la nueva', async () => {
    const n = nucleo();
    abrir(n);
    await waitFor(() => expect(n.pendientes).toHaveLength(1));
    n.emitir(vencio());
    await enLogin();
    n.emitir(entro());
    await screen.findByRole('main', { name: 'Planificador diario' });
    await waitFor(() => expect(n.pendientes).toHaveLength(2));
    await n.responder(0, 'session.expired'); // la orden se lanzó antes del vencimiento
    expect(screen.getByRole('main', { name: 'Planificador diario' })).toBeTruthy();
    expect(avisos()).toHaveLength(0);
    await n.responder(1, 'session.expired'); // la de la sesión nueva sí la cierra
    await enLogin();
    expect(avisos()).toHaveLength(1);
  });

  it('cerrar la sesión a mano descarta un `session.expired` que llegue después', async () => {
    const n = nucleo();
    abrir(n);
    await waitFor(() => expect(n.pendientes).toHaveLength(1));
    n.emitir({ state: 'signed_out', alias: null, reason: 'sign_out' });
    await enLogin();
    await n.responder(0, 'session.expired');
    expect(avisos()).toHaveLength(0);
  });

  it('si vence mientras se consulta la sesión, la lectura vieja de `auth_get_session` no la reabre', async () => {
    const n = nucleo(null);
    abrir(n);
    n.emitir(vencio());
    await enLogin();
    await n.responderSesion('signed_in');
    expect(screen.getByRole('main', { name: 'Inicio de sesión' })).toBeTruthy();
    expect(avisos()).toHaveLength(1);
  });

  it('no borra datos de la cuenta: no pide cerrar la sesión ni borrar nada al Núcleo', async () => {
    const n = nucleo();
    abrir(n);
    await waitFor(() => expect(n.pendientes).toHaveLength(1));
    await n.responder(0, 'session.expired');
    await enLogin();
    n.emitir(vencio());
    expect(n.comandos.filter((c) => /sign_out|delete|clear|reset/.test(c))).toEqual([]);
  });
});
