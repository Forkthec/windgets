// HE-12-HU01 · Consultar el planificador diario con las tarjetas de hoy; HE-12-HU02 · Alternar la casilla de
// completada; HE-12-HU03 · Consultar el resumen de avance del día. Una prueba por CA en la vista; las reglas del
// Núcleo tienen sus pruebas en servicio_del_planificador/pruebas_del_planificador_diario.rs y
// pruebas_de_completar.rs. Hoy es el 14/11/2026.
import { act, fireEvent, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  abrirPantalla,
  EN_PROGRESO,
  fijarHoy,
  HECHO,
  HOY,
  llamadasA,
  POR_HACER,
  screen,
  tarjeta,
} from '../kanban/pruebas';
import { PERMANENCIA_DEL_ESQUELETO, RETRASO_DEL_ESQUELETO } from '@/ui/Esqueleto/Esqueleto';
import { ESPERA_DE_CASILLAS_MS, PlannerDaily } from './PlannerDaily';

beforeEach(fijarHoy);
afterEach(() => {
  vi.useRealTimers();
});

/**
 * El contenido ya pintado. En una máquina cargada la lectura puede pasar de 200 ms y salir antes el esqueleto, que
 * se queda 300 ms (A-32).
 */
const contenido = () => screen.findByTestId('planificador-saludo', {}, { timeout: 3000 });

async function abrir(tarjetas: Parameters<typeof abrirPantalla>[3] = []) {
  const nucleo = await abrirPantalla('planner_daily', 'Planificador diario', PlannerDaily, tarjetas);
  await contenido();
  return nucleo;
}

/**
 * Cada tarjeta de la lista como «título · hora · prioridad» (sin la casilla, la «i», el detalle de la fila ni «Sin
 * hora»: docs/rediseno.md RD-39).
 */
function lista() {
  return within(screen.getByRole('list', { name: 'Tarjetas de hoy' }))
    .getAllByRole('listitem')
    .map((li) =>
      ['.wg-tarjeta__titulo', '.wg-planificador__hora', '.wg-planificador__prioridad']
        .map((clase) => li.querySelector(clase)?.textContent ?? '')
        .filter((texto) => texto !== '' && texto !== 'Sin hora')
        .join(' · '),
    );
}

describe('HE-12-HU01 · Planificador diario', () => {
  it('HE-12-HU01-CA01 · Consultar el planificador diario', async () => {
    await abrir([
      tarjeta({ title: 'Pagar la luz', due_date: HOY, priority: 'high' }),
      tarjeta({ title: 'Estudiar redes', scheduled_date: HOY, scheduled_hour: 10 }),
      tarjeta({ title: 'Leer capítulo 3', scheduled_date: HOY, scheduled_hour: 8, priority: 'low' }),
      tarjeta({ title: 'Otro día', due_date: '2026-11-20' }),
    ]);
    // ET01: la fecha de hoy. ET02 a ET05: en ese orden, con hora HH:MM si la tiene y prioridad.
    // docs/rediseno.md RD-40 (Figma 81:22): la fecha larga.
    expect(screen.getByRole('heading', { name: 'Sábado, 14 de noviembre' })).toBeTruthy();
    expect(lista()).toEqual([
      'Leer capítulo 3 · 08:00 · Baja',
      'Estudiar redes · 10:00',
      'Pagar la luz · Alta',
    ]);
    // ET04: cada una con su casilla de completada y su botón de información «i».
    for (const titulo of ['Leer capítulo 3', 'Estudiar redes', 'Pagar la luz']) {
      expect(screen.getByRole('checkbox', { name: titulo })).toBeTruthy();
      expect(screen.getByRole('button', { name: `Ver detalle de ${titulo}` }).textContent).toBe('i');
    }
  });

  it('RD-39 · Debajo del título, el tipo y las etiquetas; «Sin hora» si no tiene hora', async () => {
    await abrir([
      tarjeta({ title: 'Pagar la luz', due_date: HOY, label_ids: ['e1'] }),
      tarjeta({ title: 'Estudiar redes', type: 'event', scheduled_date: HOY, scheduled_hour: 10 }),
    ]);
    const [estudiar, pagar] = within(screen.getByRole('list', { name: 'Tarjetas de hoy' })).getAllByRole(
      'listitem',
    ) as [HTMLElement, HTMLElement];
    expect(within(estudiar).getByText('Evento')).toBeTruthy();
    expect(within(estudiar).getByText('10:00')).toBeTruthy();
    expect(within(pagar).getByText('Sin hora')).toBeTruthy();
    expect(pagar.querySelector('.wg-planificador__detalle')?.textContent).toBe('Tarea · Estudio');
    // La «i» se conserva (HE-12-HU01-ET10).
    expect(within(pagar).getByRole('button', { name: 'Ver detalle de Pagar la luz' })).toBeTruthy();
  });

  it('HE-12-HU01-CA02 · Tarjeta con fecha límite y bloque horario de hoy sin duplicados', async () => {
    await abrir([
      tarjeta({ title: 'Estudiar redes', due_date: HOY, scheduled_date: HOY, scheduled_hour: 10 }),
    ]);
    expect(lista()).toEqual(['Estudiar redes · 10:00']);
  });

  it('HE-12-HU01-CA03 · Sin tarjetas para hoy', async () => {
    await abrir([tarjeta({ title: 'Otro día', due_date: '2026-11-20' })]);
    expect(screen.getByText('No tienes tarjetas para hoy.')).toBeTruthy(); // ET06
    expect(screen.getByRole('button', { name: 'Nueva tarjeta' })).toBeTruthy(); // ET06, ET11
  });

  it('HE-12-HU01-CA04 · Tarjeta completada en el planificador diario', async () => {
    await abrir([tarjeta({ title: 'Pagar la luz', due_date: HOY, column_id: HECHO.id, is_completed: true })]);
    // ET07: tachada y con la casilla marcada.
    const casilla = screen.getByRole('checkbox', { name: 'Pagar la luz' }) as HTMLInputElement;
    expect(casilla.checked).toBe(true);
    expect(casilla.closest('li')?.classList.contains('wg-tachada')).toBe(true);
  });

  it('HE-12-HU01-CA05 · Consultar el planificador diario sin conexión', async () => {
    // ET09: sale de la base local del Núcleo. El indicador «Sin conexión» es de HE-15-HU02.
    await abrir([tarjeta({ title: 'Estudiar redes', scheduled_date: HOY, scheduled_hour: 10 })]);
    expect(lista()).toEqual(['Estudiar redes · 10:00']);
  });

  it('HE-12-HU01-CA06 · Consultar el detalle con el botón de información', async () => {
    // T-090 cambia con la v12: en el Planificador diario el detalle se abre con la «i», no con el título.
    const nucleo = await abrir([tarjeta({ title: 'Pagar la luz', due_date: HOY })]);
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Ver detalle de Pagar la luz' }));
    });
    await esperarEnvio();
    // ET10: el Detalle de tarjeta sobre la pantalla, sin cambiar la casilla.
    expect(screen.getByRole('dialog', { name: 'Detalle de tarjeta' })).toBeTruthy();
    expect(screen.getByRole('main', { name: 'Planificador diario' })).toBeTruthy();
    expect(llamadasA(nucleo, 'card_set_completed')).toEqual([]);
    expect(
      (screen.getByRole('checkbox', { name: 'Pagar la luz', hidden: true }) as HTMLInputElement).checked,
    ).toBe(false);
  });

  it('HE-12-HU01-CA07 · Crear una tarjeta desde el planificador diario', async () => {
    const nucleo = await abrir();
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Nueva tarjeta' }));
    });
    // ET11: el Formulario de tarjeta con la fecha límite de hoy diligenciada.
    const formulario = screen.getByRole('dialog', { name: /^(Nueva|Editar) tarjeta$/ });
    expect((within(formulario).getByLabelText('Fecha límite') as HTMLInputElement).value).toBe('14/11/2026');
    fireEvent.change(within(formulario).getByLabelText('Título'), { target: { value: 'Comprar pan' } });
    await act(async () => {
      fireEvent.click(within(formulario).getByRole('button', { name: 'Guardar' }));
    });
    // ET12 (D-214): se crea con las reglas de HE-07-HU01, en Por hacer, y aparece en la lista.
    expect(llamadasA(nucleo, 'card_create')).toHaveLength(1);
    expect(nucleo.tarjetas.find((t) => t.title === 'Comprar pan')?.column_id).toBe(POR_HACER.id);
    expect(mensajes()).toContain('Tarjeta creada.');
    expect(lista()).toEqual(['Comprar pan']);
  });
});

describe('PL-01 · Base del Planificador diario', () => {
  const saludo = () => screen.getByTestId('saludo-titulo').textContent;
  const AVISO = 'No pudimos cargar tu perfil. Mostramos el saludo sin tu nombre.';

  it('MB-08 · saluda con el alias de la sesión y debajo va la fecha larga', async () => {
    await abrir();
    expect(saludo()).toBe('Hola, Prueba');
    expect(screen.getByTestId('saludo-fecha').textContent).toBe('Sábado, 14 de noviembre');
  });

  it('MB-08 · sin alias dice «Hola» y lo avisa una sola vez', async () => {
    const nucleo = await abrirPantalla('planner_daily', 'Planificador diario', PlannerDaily, [], (n) => {
      let primera = true;
      n.responder('auth_get_session', () => {
        // La primera lectura es la de la ventana, que necesita la sesión para abrir la pantalla.
        if (primera) {
          primera = false;
          return { ok: true, value: { state: 'signed_in', alias: 'Prueba', token: 'valid' } };
        }
        return { ok: false, error: { code: 'internal.unexpected', message: '' } };
      });
    });
    await contenido();
    expect(saludo()).toBe('Hola');
    expect(screen.getByText(AVISO)).toBeTruthy();
    expect(screen.getAllByText(AVISO)).toHaveLength(1);
    expect(llamadasA(nucleo, 'auth_get_session').length).toBeGreaterThan(1);
  });

  it('la fila lleva la barra con el color de su primera etiqueta; sin etiquetas, no', async () => {
    const nucleo = await abrir([
      tarjeta({ title: 'Pagar la luz', due_date: HOY, label_ids: ['e1'] }),
      tarjeta({ title: 'Estudiar redes', due_date: HOY }),
    ]);
    const fila = (titulo: string) => screen.getByRole('checkbox', { name: titulo }).closest('li');
    const barra = fila('Pagar la luz')?.querySelector<HTMLElement>('.wg-planificador__etiqueta');
    const color = nucleo.etiquetas.find((e) => e.id === 'e1')?.color_hex as string;
    const sonda = document.createElement('span');
    sonda.style.background = color;
    expect(barra?.style.background).toBe(sonda.style.background);
    expect(barra?.getAttribute('aria-hidden')).toBe('true');
    expect(fila('Estudiar redes')?.querySelector('.wg-planificador__etiqueta')).toBeNull();
  });

  it('A-32 · una carga lenta muestra el esqueleto de 5 barras y no el saludo ni el resumen', async () => {
    let responder: () => void = () => undefined;
    await abrirPantalla('planner_daily', 'Planificador diario', PlannerDaily, [], (n) => {
      n.responder(
        'planner_get_today',
        () =>
          new Promise((listo) => {
            responder = () =>
              listo({
                ok: true,
                value: {
                  date: HOY,
                  items: [],
                  summary: { total: 0, completed: 0, remaining: 0, percent: 0 },
                },
              });
          }) as never,
      );
    });
    await act(async () => {
      await new Promise((r) => setTimeout(r, RETRASO_DEL_ESQUELETO + 50));
    });
    const esqueleto = screen.getByTestId('planificador-esqueleto');
    expect(esqueleto.querySelectorAll('.wg-esqueleto__barra')).toHaveLength(5);
    expect(screen.queryByTestId('planificador-saludo')).toBeNull();
    expect(screen.getByRole('main', { name: 'Planificador diario' }).getAttribute('aria-busy')).toBe('true');
    // El fin de la carga se pinta al cerrar su ct; solo entonces empieza la cuenta de los 300 ms.
    await act(async () => {
      responder();
    });
    await act(async () => {
      await new Promise((r) => setTimeout(r, PERMANENCIA_DEL_ESQUELETO + 50));
    });
    expect(screen.queryByTestId('planificador-esqueleto')).toBeNull();
    expect(screen.getByTestId('planificador-saludo')).toBeTruthy();
  });
});

describe('PL-01c · Próximas a vencer (S12, RD-98)', () => {
  const panel = () => screen.getByTestId('planificador-proximas');
  const nombres = () =>
    within(panel())
      .queryAllByRole('button')
      .map((b) => b.textContent);

  it('lista hasta 3 pendientes, la más cercana primero, también las de otros días', async () => {
    const nucleo = await abrir([
      tarjeta({ title: 'Entrega final', due_date: '2026-11-30' }),
      tarjeta({ title: 'Exposición', due_date: '2026-11-15' }),
      tarjeta({ title: 'Hecha', due_date: HOY, column_id: HECHO.id, is_completed: true }),
      tarjeta({ title: 'Revisar', due_date: '2026-11-20' }),
      tarjeta({ title: 'Lejana', due_date: '2026-12-30' }),
    ]);
    expect(within(panel()).getByRole('heading', { name: 'Próximas a vencer' })).toBeTruthy();
    expect(nombres()).toEqual(['Exposición', 'Revisar', 'Entrega final']);
    expect(llamadasA(nucleo, 'card_list_upcoming')[0]).toEqual({ limit: 3 });
  });

  it('una fila abre el Detalle de tarjeta sin salir del Planificador ni cambiar su casilla', async () => {
    const nucleo = await abrir([tarjeta({ title: 'Exposición', due_date: '2026-11-15' })]);
    await act(async () => {
      fireEvent.click(within(panel()).getByRole('button', { name: 'Exposición' }));
    });
    expect(screen.getByRole('dialog', { name: 'Detalle de tarjeta' })).toBeTruthy();
    expect(screen.getByRole('main', { name: 'Planificador diario' })).toBeTruthy();
    expect(llamadasA(nucleo, 'card_set_completed')).toEqual([]);
  });

  it('sin pendientes lo dice', async () => {
    await abrir();
    expect(within(panel()).getByText('No tienes tarjetas próximas a vencer.')).toBeTruthy();
    expect(nombres()).toEqual([]);
  });

  it('si la lectura falla, lo avisa en el panel y «Reintentar» vuelve a leer', async () => {
    let falla = true;
    await abrirPantalla('planner_daily', 'Planificador diario', PlannerDaily, [], (n) => {
      n.responder('card_list_upcoming', () =>
        falla
          ? { ok: false, error: { code: 'internal.unexpected', message: '' } }
          : { ok: true, value: [tarjeta({ title: 'Exposición', due_date: '2026-11-15' })] },
      );
    });
    await contenido();
    expect(within(panel()).getByRole('alert').textContent).toBe(
      'No pudimos cargar las próximas tarjetas. Intenta de nuevo más tarde.',
    );
    falla = false;
    await act(async () => {
      fireEvent.click(within(panel()).getByRole('button', { name: 'Reintentar' }));
    });
    expect(nombres()).toEqual(['Exposición']);
  });

  it('se vuelve a leer al completar una tarjeta del día', async () => {
    await abrir([tarjeta({ title: 'Pagar la luz', due_date: HOY })]);
    expect(nombres()).toEqual(['Pagar la luz']);
    await alternar('Pagar la luz');
    expect(nombres()).toEqual([]);
  });
});
describe('PL-01b · Mini calendario y día elegido (S11)', () => {
  const mini = () => screen.getByTestId('planificador-mini-calendario');
  const dia = (nombre: string) => within(mini()).getByRole('button', { name: nombre });
  const fecha = () => screen.getByTestId('saludo-fecha').textContent;
  const nueva = () => screen.getByRole('button', { name: 'Nueva tarjeta' }) as HTMLButtonElement;
  const elegir = (nombre: string) =>
    act(async () => {
      fireEvent.click(dia(nombre));
    });
  const HOY_LARGO = 'Sábado, 14 de noviembre';
  const FALLO = 'No pudimos cargar tu día. Intenta de nuevo más tarde.';

  it('muestra el mes actual sin días de otros meses, con hoy elegido', async () => {
    await abrir();
    expect(within(mini()).getByRole('heading', { name: 'Noviembre 2026' })).toBeTruthy();
    expect(within(mini()).getAllByRole('button')).toHaveLength(30);
    expect(dia(HOY_LARGO).getAttribute('aria-pressed')).toBe('true');
  });

  it('elegir un día cambia la fecha, el resumen y la lista; «hoy» vuelve sin `date`', async () => {
    const nucleo = await abrir([
      tarjeta({ title: 'Pagar la luz', due_date: HOY }),
      tarjeta({ title: 'Exposición', due_date: '2026-11-20' }),
    ]);
    await elegir('Viernes, 20 de noviembre');
    expect(fecha()).toBe('Viernes, 20 de noviembre');
    expect(llamadasA(nucleo, 'planner_get_today').at(-1)).toEqual({ date: '2026-11-20' });
    const deEseDia = screen.getByRole('list', { name: 'Tarjetas del día' });
    expect(within(deEseDia).getByText('Exposición')).toBeTruthy();
    expect(within(deEseDia).queryByText('Pagar la luz')).toBeNull();
    expect(dia('Viernes, 20 de noviembre').getAttribute('aria-pressed')).toBe('true');
    expect(dia(HOY_LARGO).getAttribute('aria-pressed')).toBe('false');
    await elegir(HOY_LARGO);
    expect(llamadasA(nucleo, 'planner_get_today').at(-1)).toEqual({});
    expect(screen.getByRole('list', { name: 'Tarjetas de hoy' })).toBeTruthy();
  });

  it('«Nueva tarjeta» crea con la fecha del día elegido', async () => {
    await abrir();
    await elegir('Viernes, 20 de noviembre');
    expect(screen.getByText('No tienes tarjetas para este día.')).toBeTruthy();
    await act(async () => {
      fireEvent.click(nueva());
    });
    const formulario = screen.getByRole('dialog', { name: /^(Nueva|Editar) tarjeta$/ });
    expect((within(formulario).getByLabelText('Fecha límite') as HTMLInputElement).value).toBe('20/11/2026');
  });

  it('en un día pasado «Nueva tarjeta» va deshabilitada con su motivo', async () => {
    await abrir();
    expect(nueva().disabled).toBe(false);
    await elegir('Domingo, 1 de noviembre');
    expect(nueva().disabled).toBe(true);
    expect(screen.getByText('No puedes crear tarjetas en días pasados.')).toBeTruthy();
  });

  it('resalta los días con vencidas, pendientes y todas completadas', async () => {
    await abrir([
      tarjeta({ title: 'Vencida', due_date: '2026-11-02', is_overdue: true }),
      tarjeta({ title: 'Pendiente', due_date: '2026-11-20' }),
      tarjeta({ title: 'Hecha', due_date: '2026-11-05', column_id: HECHO.id, is_completed: true }),
    ]);
    expect(dia('Lunes, 2 de noviembre').classList.contains('wg-mini__dia--vencida')).toBe(true);
    expect(dia('Viernes, 20 de noviembre').classList.contains('wg-mini__dia--pendiente')).toBe(true);
    expect(dia('Jueves, 5 de noviembre').classList.contains('wg-mini__dia--completada')).toBe(true);
    expect(dia(HOY_LARGO).className).toBe('wg-mini__dia wg-mini__dia--hoy');
  });

  it('si la lectura del día elegido falla, se queda el anterior y «Reintentar» lo lee', async () => {
    const nucleo = await abrir([tarjeta({ title: 'Pagar la luz', due_date: HOY })]);
    let falla = true;
    nucleo.responder('planner_get_today', (params) =>
      falla
        ? { ok: false, error: { code: 'internal.unexpected', message: '' } }
        : {
            ok: true,
            value: {
              date: (params as { date: string }).date,
              items: [],
              summary: { total: 0, completed: 0, remaining: 0, percent: 0 },
            },
          },
    );
    await elegir('Viernes, 20 de noviembre');
    expect(screen.getByRole('alert').textContent).toBe(FALLO);
    expect(fecha()).toBe(HOY_LARGO);
    falla = false;
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Reintentar' }));
    });
    expect(screen.queryByRole('alert')).toBeNull();
    expect(fecha()).toBe('Viernes, 20 de noviembre');
  });

  it('si falla la primera lectura lo dice en lugar de quedarse cargando', async () => {
    await abrirPantalla('planner_daily', 'Planificador diario', PlannerDaily, [], (n) => {
      n.responder('planner_get_today', () => ({
        ok: false,
        error: { code: 'internal.unexpected', message: '' },
      }));
    });
    expect((await screen.findByRole('alert', {}, { timeout: 3000 })).textContent).toBe(FALLO);
    expect(screen.getByRole('main', { name: 'Planificador diario' }).getAttribute('aria-busy')).toBe('false');
    expect(screen.queryByTestId('planificador-esqueleto')).toBeNull();
  });
});
/** Los mensajes de la aplicación; la región de anuncios del arrastre (dnd-kit) también tiene rol de estado. */
function mensajes() {
  return screen
    .queryAllByRole('status')
    .filter((e) => !e.id.startsWith('DndLiveRegion'))
    .map((e) => e.textContent)
    .join(' ');
}

/** Alterna la casilla de completada de una tarjeta. */
/** Espera a que la casilla envíe su valor (§3.1: 300 ms después del último clic). */
async function esperarEnvio() {
  await act(async () => {
    await new Promise((r) => setTimeout(r, ESPERA_DE_CASILLAS_MS + 50));
  });
}

async function alternar(titulo: string) {
  await act(async () => {
    fireEvent.click(screen.getByRole('checkbox', { name: titulo }));
  });
  await esperarEnvio();
}

function tachada(titulo: string) {
  return screen.getByRole('checkbox', { name: titulo }).closest('li')?.classList.contains('wg-tachada');
}

/** Los textos del resumen de avance. */
/** El resumen como lo leen los lectores de pantalla: la barra da su porcentaje (docs/rediseno.md RD-38). */
function resumen() {
  return Array.from(screen.getByRole('region', { name: 'Resumen de avance' }).children).map((h) =>
    h.getAttribute('role') === 'progressbar' ? h.getAttribute('aria-valuetext') : h.textContent,
  );
}

/** «Pagar la luz» completada, que venía de la columna indicada. */
function completada(anterior: string) {
  return tarjeta({
    title: 'Pagar la luz',
    due_date: HOY,
    column_id: HECHO.id,
    previous_column_id: anterior,
    completed_on: HOY,
    is_completed: true,
  });
}

describe('HE-12-HU02 · Casilla de completada en el planificador diario', () => {
  it('HE-12-HU02-CA01 · Marcar una tarjeta como completada', async () => {
    const pagar = tarjeta({ title: 'Pagar la luz', due_date: HOY, column_id: EN_PROGRESO.id });
    const nucleo = await abrir([pagar]);
    await alternar('Pagar la luz');
    expect(llamadasA(nucleo, 'card_set_completed')).toEqual([{ card_id: pagar.id, completed: true }]);
    // ET02: en Hecho. ET05: tachada. ET07: el mensaje de resultado (RT-04).
    expect(pagar.column_id).toBe(HECHO.id);
    expect(tachada('Pagar la luz')).toBe(true);
    expect(mensajes()).toContain('¡Bien hecho! Tarjeta completada.');
  });

  it('HE-12-HU02-CA02 · Desmarcar una tarjeta completada', async () => {
    const pagar = completada(EN_PROGRESO.id);
    const nucleo = await abrir([pagar]);
    await alternar('Pagar la luz');
    expect(llamadasA(nucleo, 'card_set_completed')).toEqual([{ card_id: pagar.id, completed: false }]);
    // ET03: vuelve a En progreso, sin tachar y sin mensaje.
    expect(pagar.column_id).toBe(EN_PROGRESO.id);
    expect(tachada('Pagar la luz')).toBe(false);
    expect(mensajes()).toBe('');
  });

  it('HE-12-HU02-CA03 · Desmarcar una tarjeta cuya columna anterior fue eliminada', async () => {
    // La columna Revisión ya no existe (ET04).
    const pagar = completada('col-revision');
    await abrir([pagar]);
    await alternar('Pagar la luz');
    expect(pagar.column_id).toBe(POR_HACER.id);
    expect(tachada('Pagar la luz')).toBe(false);
  });

  it('HE-12-HU02-ET01 · Seleccionar el título también alterna la casilla', async () => {
    const pagar = tarjeta({ title: 'Pagar la luz', due_date: HOY, column_id: EN_PROGRESO.id });
    const nucleo = await abrir([pagar]);
    // ET01: cualquier parte de la tarjeta, salvo la «i», alterna la casilla; el título ya no abre el detalle.
    await act(async () => {
      // El título también está en «Próximas a vencer» (PL-01c): se toma el de la fila del día.
      fireEvent.click(
        within(screen.getByRole('list', { name: 'Tarjetas de hoy' })).getByText('Pagar la luz'),
      );
    });
    await esperarEnvio();
    expect(llamadasA(nucleo, 'card_set_completed')).toEqual([{ card_id: pagar.id, completed: true }]);
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('HE-12-HU02-CA01 · Un clic en la parte vacía de la tarjeta la marca', async () => {
    const pagar = tarjeta({ title: 'Pagar la luz', due_date: HOY, column_id: EN_PROGRESO.id });
    const nucleo = await abrir([pagar]);
    // ET01: el clic cae en la tarjeta, fuera del título, la casilla y la «i» (prueba manual del 22-nov, P26).
    const elemento = screen.getByRole('checkbox', { name: 'Pagar la luz' }).closest('li');
    await act(async () => {
      fireEvent.click(elemento as HTMLElement);
    });
    await esperarEnvio();
    expect(llamadasA(nucleo, 'card_set_completed')).toEqual([{ card_id: pagar.id, completed: true }]);
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('§3.1 · Dos clics rápidos (A → B → A) no envían nada y la casilla queda como estaba', async () => {
    const pagar = tarjeta({ title: 'Pagar la luz', due_date: HOY, column_id: EN_PROGRESO.id });
    const nucleo = await abrir([pagar]);
    await act(async () => {
      fireEvent.click(screen.getByRole('checkbox', { name: 'Pagar la luz' }));
      fireEvent.click(screen.getByRole('checkbox', { name: 'Pagar la luz' }));
    });
    await esperarEnvio();
    expect(llamadasA(nucleo, 'card_set_completed')).toEqual([]);
    expect(tachada('Pagar la luz')).toBe(false);
  });

  it('§3.1 · Tres clics rápidos envían solo el último valor y la fila no cambia de lugar', async () => {
    const pagar = tarjeta({ title: 'Pagar la luz', due_date: HOY, column_id: EN_PROGRESO.id });
    const nucleo = await abrir([pagar]);
    await act(async () => {
      for (let i = 0; i < 3; i++) fireEvent.click(screen.getByRole('checkbox', { name: 'Pagar la luz' }));
    });
    // Mientras espera, la fila ya se ve marcada.
    expect(tachada('Pagar la luz')).toBe(true);
    await esperarEnvio();
    expect(llamadasA(nucleo, 'card_set_completed')).toEqual([{ card_id: pagar.id, completed: true }]);
  });

  it('HE-12-HU02-CA04 · El botón de información no alterna la casilla', async () => {
    const pagar = tarjeta({ title: 'Pagar la luz', due_date: HOY, column_id: EN_PROGRESO.id });
    const nucleo = await abrir([pagar]);
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Ver detalle de Pagar la luz' }));
    });
    // ET01: la «i» queda fuera de la casilla: no mueve la tarjeta y abre el Detalle de tarjeta.
    expect(llamadasA(nucleo, 'card_set_completed')).toEqual([]);
    expect(pagar.column_id).toBe(EN_PROGRESO.id);
    expect(screen.getByRole('dialog', { name: 'Detalle de tarjeta' })).toBeTruthy();
  });
});

describe('HE-12-HU03 · Resumen de avance del día', () => {
  /** 3 tarjetas para hoy: «Pagar la luz» y otras dos, con las completadas indicadas. */
  function tres(completadas: number, pagarCompletada: boolean) {
    const otras = [
      tarjeta({ title: 'Estudiar redes', due_date: HOY }),
      tarjeta({ title: 'Leer capítulo 3', due_date: HOY }),
    ];
    const pagar = pagarCompletada
      ? completada(EN_PROGRESO.id)
      : tarjeta({ title: 'Pagar la luz', due_date: HOY });
    const resto = completadas - (pagarCompletada ? 1 : 0);
    otras.slice(0, resto).forEach((t) => Object.assign(t, { column_id: HECHO.id, is_completed: true }));
    return [pagar, ...otras];
  }

  it('HE-12-HU03-CA01 · Consultar el resumen de avance', async () => {
    await abrir(tres(2, false));
    // ET01 a ET03: 2 ÷ 3 = 66,7 → «67 %».
    expect(resumen()).toEqual(['Completadas: 2 de 3', 'Te quedan 1', '67 %']);
  });

  it('HE-12-HU03-CA02 · Resumen actualizado al marcar una tarjeta como completada', async () => {
    await abrir(tres(1, false));
    expect(resumen()).toEqual(['Completadas: 1 de 3', 'Te quedan 2', '33 %']);
    await alternar('Pagar la luz');
    // ET04: sin recargar la pantalla.
    expect(resumen()).toEqual(['Completadas: 2 de 3', 'Te quedan 1', '67 %']);
  });

  it('HE-12-HU03-CA03 · Resumen actualizado al desmarcar una tarjeta completada', async () => {
    await abrir(tres(2, true));
    expect(resumen()).toEqual(['Completadas: 2 de 3', 'Te quedan 1', '67 %']);
    await alternar('Pagar la luz');
    expect(resumen()).toEqual(['Completadas: 1 de 3', 'Te quedan 2', '33 %']);
  });

  it('HE-12-HU03-CA04 · Todas las tarjetas de hoy completadas', async () => {
    await abrir(tres(3, true));
    // ET05 y ET07: sin «Te quedan 0».
    expect(resumen()).toEqual(['Completadas: 3 de 3', '100 %', '¡Completaste todas tus tarjetas de hoy!']);
  });

  it('RD-38 · Se ven «Completadas» y la barra; «Te quedan» queda para los lectores de pantalla', async () => {
    await abrir(tres(2, false));
    const region = screen.getByRole('region', { name: 'Resumen de avance' });
    expect(within(region).getByText('Completadas: 2 de 3').classList.contains('wg-oculto')).toBe(false);
    expect(within(region).getByText('Te quedan 1').classList.contains('wg-oculto')).toBe(true);
    const barra = within(region).getByRole('progressbar', { name: 'Avance del día' });
    expect(barra.getAttribute('aria-valuenow')).toBe('67');
    expect((barra.firstElementChild as HTMLElement).style.width).toBe('67%');
  });

  it('HE-12-HU03-CA05 · Sin tarjetas para hoy', async () => {
    await abrir([tarjeta({ title: 'Otro día', due_date: '2026-11-20' })]);
    // ET06: sin resumen; solo el estado vacío y «Nueva tarjeta» (HE-12-HU01-ET11).
    expect(screen.queryByRole('region', { name: 'Resumen de avance' })).toBeNull();
    expect(screen.getByText('No tienes tarjetas para hoy.')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Nueva tarjeta' })).toBeTruthy();
  });
});
