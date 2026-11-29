// Contrato de los temas en el cliente IPC (docs/contratos.md, IPC-THEME-02, 03, 05 y 12; PW-13 parte 9, S13). Los
// tipos los genera ts-rs desde Rust; `tsc -b` comprueba las afirmaciones de tipos de este archivo.
import { invoke, isTauri } from '@tauri-apps/api/core';
import { afterEach, describe, expect, expectTypeOf, it, vi } from 'vitest';
import type {
  AppError,
  AppliedThemeView,
  ThemeApplyParams,
  ThemeContent,
  ThemeDraftPatch,
  ThemeDraftView,
  ThemeDraftUpdateParams,
  WidgetShape,
} from '@/types';
import textos from '@/types/messages.es.json';
import { invocar } from './cliente';

vi.mock('@tauri-apps/api/core', () => ({ invoke: vi.fn(), isTauri: vi.fn(() => false) }));

const APARIENCIA_INICIAL = {
  widget_shape: 'suaves',
  widget_shadow: false,
  background_dim: 0,
  background_blur_px: 0,
} as const;

const APARIENCIA_ELEGIDA = {
  widget_shape: 'redondas',
  widget_shadow: true,
  background_dim: 45,
  background_blur_px: 4,
} as const;

async function borradorSimulado(): Promise<ThemeDraftView> {
  const r = await invocar('theme_draft_update', { patch: {} });
  if (!r.ok) throw new Error(r.error.code);
  return r.value;
}

afterEach(() => {
  vi.mocked(isTauri).mockReset().mockReturnValue(false);
  vi.mocked(invoke).mockReset();
});

describe('MG-06t · ThemeDraftView y theme_draft_update (PW-13)', () => {
  it('el contenido del tema lleva la forma, la sombra, Oscurecer y Desenfocar', () => {
    expectTypeOf<WidgetShape>().toEqualTypeOf<'rectas' | 'suaves' | 'redondas'>();
    expectTypeOf<ThemeDraftView['content']>().toEqualTypeOf<ThemeContent>();
    expectTypeOf<ThemeContent['widget_shape']>().toEqualTypeOf<WidgetShape>();
    expectTypeOf<ThemeContent['widget_shadow']>().toEqualTypeOf<boolean>();
    expectTypeOf<ThemeContent['background_dim']>().toEqualTypeOf<number>();
    expectTypeOf<ThemeContent['background_blur_px']>().toEqualTypeOf<number>();
  });

  it('el parche admite cada campo por separado y sin tipo cerrado: el Núcleo valida la lista', () => {
    expectTypeOf<ThemeDraftPatch['widget_shape']>().toEqualTypeOf<string | undefined>();
    expectTypeOf<ThemeDraftPatch['widget_shadow']>().toEqualTypeOf<boolean | undefined>();
    expectTypeOf<ThemeDraftPatch['background_dim']>().toEqualTypeOf<number | undefined>();
    expectTypeOf<ThemeDraftPatch['background_blur_px']>().toEqualTypeOf<number | undefined>();
  });

  it('el Núcleo simulado entrega los valores por defecto de la 0013', async () => {
    await expect(borradorSimulado()).resolves.toMatchObject({ content: APARIENCIA_INICIAL });
  });

  it('en Tauri envía los cuatro campos en un solo pedido y devuelve la vista que responde el Núcleo', async () => {
    const base = await borradorSimulado();
    const vista: ThemeDraftView = {
      ...base,
      content: { ...base.content, ...APARIENCIA_ELEGIDA },
      dirty: true,
    };
    vi.mocked(isTauri).mockReturnValue(true);
    vi.mocked(invoke).mockResolvedValue({ ok: true, value: vista });
    const params: ThemeDraftUpdateParams = { patch: { ...APARIENCIA_ELEGIDA } };

    await expect(invocar('theme_draft_update', params)).resolves.toEqual({ ok: true, value: vista });
    expect(vi.mocked(invoke).mock.calls).toEqual([['theme_draft_update', { params }]]);
  });

  it.each<[ThemeDraftPatch, AppError]>([
    [
      { widget_shape: 'ovaladas' },
      { code: 'widget_shape.invalid', message: textos.FORMA_FUERA_DE_LA_LISTA, field: 'widget_shape' },
    ],
    [
      { background_dim: 20 },
      {
        code: 'background_dim.invalid',
        message: textos.OSCURECIMIENTO_FUERA_DE_LA_LISTA,
        field: 'background_dim',
      },
    ],
    [
      { background_blur_px: 3 },
      {
        code: 'background_blur.invalid',
        message: textos.DESENFOQUE_FUERA_DE_LA_LISTA,
        field: 'background_blur_px',
      },
    ],
  ])('un valor fuera de su lista (%o) llega a la vista con su código y su campo', async (patch, fallo) => {
    vi.mocked(isTauri).mockReturnValue(true);
    vi.mocked(invoke).mockResolvedValue({ ok: false, error: fallo });

    await expect(invocar('theme_draft_update', { patch })).resolves.toEqual({ ok: false, error: fallo });
    expect(fallo.message).not.toBe('');
    expect(fallo.message).not.toBe(textos.ERROR_INESPERADO);
  });
});

describe('MG-07 · theme_apply y la copia aplicada (PW-13)', () => {
  it('la copia aplicada tiene el mismo contenido que el tema, con la apariencia de los widgets', () => {
    expectTypeOf<AppliedThemeView['content']>().toEqualTypeOf<ThemeContent>();
    expectTypeOf<ThemeApplyParams>().toEqualTypeOf<{ theme_id: string; discard_draft?: boolean }>();
  });

  it('el Núcleo simulado entrega la copia aplicada con los valores por defecto de la 0013', async () => {
    await expect(invocar('theme_get_applied', {})).resolves.toMatchObject({
      ok: true,
      value: { content: APARIENCIA_INICIAL },
    });
  });

  it('en Tauri aplica por el id del tema y lee de la copia aplicada la apariencia nueva', async () => {
    const base = await borradorSimulado();
    const aplicado: AppliedThemeView = {
      theme_id: base.theme_id,
      name: base.name,
      content: { ...base.content, ...APARIENCIA_ELEGIDA },
      has_unapplied_changes: false,
      has_unsaved_changes: false,
    };
    vi.mocked(isTauri).mockReturnValue(true);
    vi.mocked(invoke)
      .mockResolvedValueOnce({ ok: true, value: { theme_id: base.theme_id } })
      .mockResolvedValueOnce({ ok: true, value: aplicado });
    const params: ThemeApplyParams = { theme_id: base.theme_id, discard_draft: true };

    await expect(invocar('theme_apply', params)).resolves.toEqual({
      ok: true,
      value: { theme_id: base.theme_id },
    });
    await expect(invocar('theme_get_applied', {})).resolves.toEqual({ ok: true, value: aplicado });
    expect(vi.mocked(invoke).mock.calls).toEqual([
      ['theme_apply', { params }],
      ['theme_get_applied', { params: {} }],
    ]);
  });
});
