// HE-07-HU01 · Crear una tarjeta de tipo Tarea, Recordatorio o Evento. Una prueba por CA (criterio de
// aceptación) en la vista; las reglas del Núcleo tienen su prueba ca_he_07_hu01_* en servicio_del_planificador.rs.
import { act, fireEvent, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import textos from '@/types/messages.es.json';
import { Kanban } from '../kanban/Kanban';
import { abrirPantalla, fijarHoy, llamadasA, type NucleoDelPlanificador } from '../kanban/pruebas';

beforeEach(fijarHoy);
afterEach(() => {
  vi.useRealTimers();
});

/** En el Tablero Kanban con el Formulario de tarjeta abierto con «Nueva tarjeta» (ET25). */
async function abrirFormulario(): Promise<NucleoDelPlanificador> {
  const nucleo = await abrirPantalla('kanban', 'Tablero Kanban', Kanban);
  fireEvent.click(screen.getByRole('button', { name: 'Nueva tarjeta' }));
  screen.getByRole('dialog', { name: /^(Nueva|Editar) tarjeta$/ });
  await act(async () => {}); // label_list
  return nucleo;
}

function escribir(etiqueta: string, valor: string) {
  fireEvent.change(screen.getByLabelText(etiqueta), { target: { value: valor } });
}

async function guardar() {
  await act(async () => {
    fireEvent.click(screen.getByRole('button', { name: 'Guardar' }));
  });
}

/** Texto del mensaje de campo que quedó debajo del campo (RT-04). */
function textoDebajoDe(etiqueta: string) {
  const id = screen.getByLabelText(etiqueta).getAttribute('aria-describedby');
  return id ? document.getElementById(id)?.textContent : undefined;
}

/** No envía nada al Núcleo, deja el formulario abierto y muestra los mensajes debajo de cada campo. */
async function rechaza(valores: Record<string, string>, mensajes: Record<string, string>) {
  const nucleo = await abrirFormulario();
  for (const [etiqueta, valor] of Object.entries(valores)) escribir(etiqueta, valor);
  await guardar();
  for (const [etiqueta, texto] of Object.entries(mensajes)) expect(textoDebajoDe(etiqueta)).toBe(texto);
  expect(llamadasA(nucleo, 'card_create')).toHaveLength(0);
  expect(screen.getByRole('dialog', { name: /^(Nueva|Editar) tarjeta$/ })).toBeTruthy();
}

describe('HE-07-HU01 · Crear una tarjeta', () => {
  it('HE-07-HU01-CA01 · Crear una tarjeta con los campos obligatorios', async () => {
    const nucleo = await abrirFormulario();
    const formulario = screen.getByRole('dialog', { name: /^(Nueva|Editar) tarjeta$/ });
    // ET02, ET03, ET25, ET27: los seis campos, «Guardar» y «Cancelar»; Tipo en «Tarea» y lo demás vacío.
    // RD-75: Tipo y Prioridad son controles segmentados; «Tarea» y «Sin prioridad» elegidos.
    expect(within(formulario).getByRole('radio', { name: 'Tarea' }).getAttribute('aria-checked')).toBe(
      'true',
    );
    for (const etiqueta of ['Título', 'Fecha límite', 'Descripción']) {
      expect((within(formulario).getByLabelText(etiqueta) as HTMLInputElement).value).toBe('');
    }
    expect(
      within(formulario).getByRole('radio', { name: 'Sin prioridad' }).getAttribute('aria-checked'),
    ).toBe('true');
    expect(within(formulario).getByRole('group', { name: 'Etiquetas' })).toBeTruthy();
    expect(within(formulario).getByRole('group', { name: 'Selector de fecha' })).toBeTruthy(); // ET04
    expect(screen.getByRole('button', { name: 'Cancelar' })).toBeTruthy();

    escribir('Título', 'Entregar informe');
    escribir('Fecha límite', '14/11/2026');
    await guardar();

    expect(llamadasA(nucleo, 'card_create')).toEqual([
      { type: 'task', title: 'Entregar informe', due_date: '2026-11-14' },
    ]);
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(screen.getByText('Tarjeta creada.')).toBeTruthy(); // ET16
    // ET13, ET14: la tarjeta queda al final de Por hacer, en el tablero.
    const porHacer = screen.getByRole('region', { name: 'Por hacer' });
    expect(within(porHacer).getByText('Entregar informe')).toBeTruthy();
  });

  it('HE-07-HU01-CA02 · Crear una tarjeta con todos los campos', async () => {
    const nucleo = await abrirFormulario();
    fireEvent.click(screen.getByRole('radio', { name: 'Evento' }));
    escribir('Título', 'Feria');
    escribir('Fecha límite', '20/11/2026');
    escribir('Descripción', 'Stand 4');
    fireEvent.click(screen.getByRole('radio', { name: 'Alta' }));
    fireEvent.click(screen.getByRole('button', { name: 'Etiquetas asignadas' }));
    fireEvent.click(screen.getByLabelText('Casa'));
    await guardar();
    expect(llamadasA(nucleo, 'card_create')).toEqual([
      {
        type: 'event',
        title: 'Feria',
        due_date: '2026-11-20',
        description: 'Stand 4',
        priority: 'high',
        label_ids: ['e2'],
      },
    ]);
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(screen.getByText('Tarjeta creada.')).toBeTruthy();
  });

  it('HE-07-HU01-CA03 · Crear una tarjeta de tipo Recordatorio o Evento', async () => {
    await abrirFormulario();
    const formulario = screen.getByRole('dialog', { name: /^(Nueva|Editar) tarjeta$/ });
    const opciones = within(within(formulario).getByRole('radiogroup', { name: 'Tipo' }))
      .getAllByRole('radio')
      .map((o) => o.textContent);
    expect(opciones).toEqual(['Tarea', 'Recordatorio', 'Evento']);
    fireEvent.click(screen.getByRole('radio', { name: 'Recordatorio' }));
    escribir('Título', 'Llamar');
    escribir('Fecha límite', '15/11/2026');
    await guardar();
    expect(screen.queryByRole('dialog')).toBeNull();
    // ET15: la tarjeta muestra el nombre de su tipo.
    const porHacer = screen.getByRole('region', { name: 'Por hacer' });
    const enTablero = within(porHacer).getByText('Llamar').closest('li') as HTMLElement;
    expect(within(enTablero).getByText('Recordatorio')).toBeTruthy();
  });

  it('HE-07-HU01-CA04 · Rechazar el formulario sin datos', async () => {
    await rechaza({}, { Título: 'Este campo es obligatorio.', 'Fecha límite': 'Este campo es obligatorio.' });
    // RT-04: el cursor va al primer campo con error.
    expect(document.activeElement).toBe(screen.getByLabelText('Título'));
  });

  it('HE-07-HU01-CA05 · Rechazar un título vacío o formado solo por espacios', async () => {
    await rechaza({ Título: '    ', 'Fecha límite': '14/11/2026' }, { Título: 'Este campo es obligatorio.' });
  });

  it('HE-07-HU01-CA06 · Rechazar un título de más de 100 caracteres', async () => {
    await rechaza(
      { Título: 't'.repeat(101), 'Fecha límite': '14/11/2026' },
      { Título: 'El título no puede superar los 100 caracteres.' },
    );
  });

  it('HE-07-HU01-CA07 · Rechazar una tarjeta sin fecha límite', async () => {
    await rechaza({ Título: 'Informe' }, { 'Fecha límite': 'Este campo es obligatorio.' });
  });

  it.each(['31/02/2026', '2026-11-20', '1/11/2026'])(
    'HE-07-HU01-CA08 · Rechazar una fecha límite inválida (%s)',
    async (fecha) => {
      await rechaza(
        { Título: 'Informe', 'Fecha límite': fecha },
        { 'Fecha límite': 'Diligencia una fecha válida.' },
      );
    },
  );

  it('HE-07-HU01-CA09 · Rechazar una fecha límite anterior a hoy', async () => {
    await rechaza(
      { Título: 'Informe', 'Fecha límite': '13/11/2026' },
      { 'Fecha límite': 'La fecha límite no puede ser anterior a hoy.' },
    );
  });

  it('HE-07-HU01-CA10 · Rechazar una descripción de más de 1000 caracteres', async () => {
    await rechaza(
      { Título: 'Informe', 'Fecha límite': '14/11/2026', Descripción: 'd'.repeat(1001) },
      { Descripción: 'La descripción no puede superar los 1000 caracteres.' },
    );
  });

  it('HE-07-HU01-CA11 · Cancelar la creación de la tarjeta', async () => {
    const nucleo = await abrirFormulario();
    escribir('Título', 'A medias');
    fireEvent.click(screen.getByRole('button', { name: 'Cancelar' }));
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(screen.getByRole('main', { name: 'Tablero Kanban' })).toBeTruthy();
    expect(llamadasA(nucleo, 'card_create')).toHaveLength(0);
  });

  it('HE-07-HU01-CA12 · Crear una tarjeta sin conexión', async () => {
    // Sin conexión el formulario no cambia: el Núcleo guarda la tarjeta en el computador (ET24).
    const nucleo = await abrirFormulario();
    escribir('Título', 'Sin red');
    escribir('Fecha límite', '15/11/2026');
    await guardar();
    expect(llamadasA(nucleo, 'card_create')).toHaveLength(1);
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(screen.getByText('Tarjeta creada.')).toBeTruthy();
  });

  it('muestra debajo del campo el error que devuelve el Núcleo', async () => {
    const nucleo = await abrirFormulario();
    nucleo.responder('card_create', () => ({
      ok: false,
      error: {
        code: 'due_date.in_past',
        message: 'La fecha límite no puede ser anterior a hoy.',
        field: 'due_date',
      },
    }));
    escribir('Título', 'Informe');
    escribir('Fecha límite', '14/11/2026');
    await guardar();
    expect(textoDebajoDe('Fecha límite')).toBe('La fecha límite no puede ser anterior a hoy.');
    expect(screen.getByRole('dialog', { name: /^(Nueva|Editar) tarjeta$/ })).toBeTruthy();
  });

  it('el selector de fecha escribe la fecha elegida en DD/MM/AAAA (ET27)', async () => {
    await abrirFormulario();
    const selector = screen.getByRole('group', { name: 'Selector de fecha' });
    // RD-75: el calendario se abre flotando desde el botón con el ícono.
    fireEvent.click(within(selector).getByRole('button', { name: 'Abrir selector de fecha' }));
    fireEvent.click(within(selector).getByRole('button', { name: /20 de noviembre/ }));
    expect((screen.getByLabelText('Fecha límite') as HTMLInputElement).value).toBe('20/11/2026');
  });

  it('RD-51 · Los campos en dos columnas en el orden del Figma', async () => {
    await abrirFormulario();
    const formulario = screen.getByRole('form', { name: 'Formulario de tarjeta' });
    expect(formulario.classList.contains('wg-formulario--tarjeta')).toBe(true);
    const etiquetas = Array.from(formulario.querySelectorAll('.wg-campo__etiqueta')).map(
      (e) => e.textContent,
    );
    expect(etiquetas).toEqual([
      'Título',
      'Tipo',
      'Fecha límite',
      'Prioridad',
      'Etiquetas',
      'Descripción',
      // D-20 (RD-75): el bloque horario al final.
      'Bloque horario',
      'Fecha del bloque',
      'Hora del bloque',
    ]);
  });
});

describe('RD-75 · Formulario de tarjeta del rediseño final', () => {
  it('§3.6-1 · El calendario deshabilita los días anteriores a hoy', async () => {
    await abrirFormulario();
    const selector = screen.getByRole('group', { name: 'Selector de fecha' });
    fireEvent.click(within(selector).getByRole('button', { name: 'Abrir selector de fecha' }));
    // Hoy es el 14/11/2026 (fijarHoy).
    expect(
      (within(selector).getByRole('button', { name: /13 de noviembre/ }) as HTMLButtonElement).disabled,
    ).toBe(true);
    expect(
      (within(selector).getByRole('button', { name: /14 de noviembre/ }) as HTMLButtonElement).disabled,
    ).toBe(false);
  });

  it('D-20 · Con bloque horario, crea la tarjeta y después la asigna al bloque (HU v13 HE-07-HU01-CA13)', async () => {
    const nucleo = await abrirFormulario();
    escribir('Título', 'Llamar al banco');
    escribir('Fecha límite', '20/11/2026');
    escribir('Fecha del bloque', '18/11/2026');
    fireEvent.change(screen.getByLabelText('Hora del bloque'), { target: { value: '9' } });
    await guardar();
    const creada = llamadasA(nucleo, 'card_create');
    expect(creada).toHaveLength(1);
    const asignaciones = llamadasA(nucleo, 'card_assign_time_block') as Array<{ date: string; hour: number }>;
    expect(asignaciones.map(({ date, hour }) => ({ date, hour }))).toEqual([{ date: '2026-11-18', hour: 9 }]);
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('D-20 · Sin bloque horario no llama a asignar; la fecha del bloque sin hora pide la hora', async () => {
    const nucleo = await abrirFormulario();
    escribir('Título', 'Llamar al banco');
    escribir('Fecha límite', '20/11/2026');
    escribir('Fecha del bloque', '18/11/2026');
    await guardar();
    expect(textoDebajoDe('Hora del bloque')).toBe('Este campo es obligatorio.');
    expect(llamadasA(nucleo, 'card_create')).toHaveLength(0);
    escribir('Fecha del bloque', '');
    await guardar();
    expect(llamadasA(nucleo, 'card_create')).toHaveLength(1);
    expect(llamadasA(nucleo, 'card_assign_time_block')).toHaveLength(0);
  });
});

describe('RD-84 · Crear una tarjeta sin el tablero descargado', () => {
  it('RD-84 · muestra el motivo y el formulario sigue abierto con lo escrito', async () => {
    const texto = 'Aún no tenemos tu tablero. Conéctate para descargarlo e intenta de nuevo.';
    const nucleo = await abrirFormulario();
    nucleo.responder('card_create', () => ({
      ok: false,
      error: { code: 'column.not_found', message: texto },
    }));
    escribir('Título', 'Llamar al banco');
    escribir('Fecha límite', '20/11/2026');
    await guardar();
    expect(screen.getByRole('alert').textContent).toContain(texto);
    expect((screen.getByLabelText('Título') as HTMLInputElement).value).toBe('Llamar al banco');
  });
});

describe('RD-91 · Todos los errores del Formulario de tarjeta a la vez', () => {
  it('RD-91 · título, fecha límite, descripción y bloque horario mal a la vez', async () => {
    await rechaza(
      {
        Título: 't'.repeat(101),
        'Fecha límite': '31/02/2026',
        Descripción: 'd'.repeat(1001),
        'Fecha del bloque': '31/02/2026',
      },
      {
        Título: 'El título no puede superar los 100 caracteres.',
        'Fecha límite': 'Diligencia una fecha válida.',
        Descripción: 'La descripción no puede superar los 1000 caracteres.',
        'Fecha del bloque': 'Diligencia una fecha válida.',
        'Hora del bloque': 'Este campo es obligatorio.',
      },
    );
  });

  it('RD-91 · la hora que falta sale junto con el título vacío, no después', async () => {
    await rechaza(
      { 'Fecha del bloque': '14/11/2026' },
      {
        Título: 'Este campo es obligatorio.',
        'Fecha límite': 'Este campo es obligatorio.',
        'Hora del bloque': 'Este campo es obligatorio.',
      },
    );
  });

  it('RD-91 · la fecha que falta sale junto con el título vacío', async () => {
    await abrirFormulario();
    fireEvent.change(screen.getByLabelText('Hora del bloque'), { target: { value: '9' } });
    await guardar();
    expect(textoDebajoDe('Título')).toBe('Este campo es obligatorio.');
    expect(textoDebajoDe('Fecha del bloque')).toBe('Este campo es obligatorio.');
  });
});

describe('RD-106 · Tarjeta: «×» y Esc piden «Salir sin guardar» solo si hay datos', () => {
  const dialogo = () => screen.getByRole('dialog', { name: /^(Nueva|Editar) tarjeta$/ });

  it('RD-106 · con datos escritos, «×» muestra la confirmación de descarte', async () => {
    await abrirFormulario();
    escribir('Título', 'Entregar informe');
    fireEvent.click(within(dialogo()).getByRole('button', { name: 'Cerrar' }));
    expect(screen.getByText(textos.SALIR_SIN_GUARDAR)).toBeTruthy();
    expect(dialogo()).toBeTruthy();
  });

  it('RD-106 · con datos escritos, Esc muestra la confirmación de descarte', async () => {
    await abrirFormulario();
    escribir('Título', 'Entregar informe');
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.getByText(textos.SALIR_SIN_GUARDAR)).toBeTruthy();
    expect(dialogo()).toBeTruthy();
  });

  it('RD-106 · sin cambios, «×» cierra sin confirmar', async () => {
    await abrirFormulario();
    fireEvent.click(within(dialogo()).getByRole('button', { name: 'Cerrar' }));
    expect(screen.queryByText(textos.SALIR_SIN_GUARDAR)).toBeNull();
    expect(screen.queryByRole('dialog', { name: /^(Nueva|Editar) tarjeta$/ })).toBeNull();
  });
});
