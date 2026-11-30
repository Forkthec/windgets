import { useCallback, useEffect, useState } from 'react';
import { textoDelError } from '@/ipc/textoDelError';
import type { CatalogItem, ThemeColors, WidgetItem, WidgetPatch, WidgetSettings } from '@/types';
import { Boton } from '@/ui/Boton/Boton';
import { Selector } from '@/ui/Selector/Selector';
import { SelectorColores } from '@/ui/SelectorColores/SelectorColores';
import { VentanaEmergente } from '@/ui/VentanaEmergente/VentanaEmergente';
import { useNucleo } from '@/ventana_principal/VentanaPrincipal';

// PW-12 (203:8402 a 203:8734): «Configurar widget». Cada selector guarda al elegir, en el widget del tema aplicado
// (decisión delegada, docs/DUDAS.md); «Listo» cierra.

/** Los colores con los que empieza «Colores libres» si el widget aún no tiene. */
const COLORES_INICIALES: ThemeColors = { primary: '#00D9E2', secondary: '#6604E6', text: '#17131D' };

const opciones = (pares: [string, string][]) => pares.map(([valor, texto]) => ({ valor, texto }));

export interface AjustesDeWidgetProps {
  widget: WidgetItem;
  alCerrar: () => void;
}

export function AjustesDeWidget({ widget, alCerrar }: AjustesDeWidgetProps) {
  const { invocar } = useNucleo();
  const [ajustes, setAjustes] = useState<WidgetSettings | null>(null);
  const [paletas, setPaletas] = useState<CatalogItem[]>([]);
  const [mensaje, setMensaje] = useState('');

  const cambiar = useCallback(
    async (patch: WidgetPatch) => {
      const r = await invocar('widget_settings_set', { widget_id: widget.widget_id, patch });
      if (r.ok) {
        setAjustes(r.value);
        setMensaje('');
      } else setMensaje(textoDelError(r.error));
    },
    [invocar, widget.widget_id],
  );

  useEffect(() => {
    // Sin campos, solo lee.
    void cambiar({});
    void invocar('catalog_list', { kind: 'palette' }).then((r) => {
      if (r.ok) setPaletas(r.value);
    });
  }, [cambiar, invocar]);

  const elegirApariencia = (modo: string) => {
    if (modo === 'theme') return cambiar({ appearance_mode: 'theme' });
    if (modo === 'free')
      return cambiar({ appearance_mode: 'free', colors: ajustes?.colors ?? COLORES_INICIALES });
    const paleta = ajustes?.palette_id ?? paletas[0]?.id;
    return paleta ? cambiar({ appearance_mode: 'palette', palette_id: paleta }) : undefined;
  };

  const colores = ajustes?.colors ?? COLORES_INICIALES;

  return (
    <VentanaEmergente
      titulo={`Configurar ${widget.display_name}`}
      alSalir={alCerrar}
      acciones={
        <Boton principal onClick={alCerrar}>
          Listo
        </Boton>
      }
    >
      {ajustes && (
        <div className="wg-ajustes-widget">
          {widget.type === 'clock' && (
            <Selector
              etiqueta="Formato"
              valor={ajustes.hour_cycle ?? ''}
              opciones={opciones([
                // Sin elegir, el Reloj sigue el formato de Windows (D-214).
                ...(ajustes.hour_cycle ? [] : ([['', 'El de Windows']] as [string, string][])),
                ['h23', '24 h'],
                ['h12', '12 h'],
              ])}
              alCambiar={(v) => v && void cambiar({ hour_cycle: v })}
            />
          )}
          {widget.type === 'calendar' && (
            <Selector
              etiqueta="Formato"
              valor={ajustes.week_start ?? 'monday'}
              opciones={opciones([
                ['monday', 'Lunes'],
                ['sunday', 'Domingo'],
              ])}
              alCambiar={(v) => void cambiar({ week_start: v })}
            />
          )}
          <Selector
            etiqueta="Apariencia"
            valor={ajustes.appearance_mode}
            opciones={opciones([
              ['theme', 'Paleta del tema'],
              ['palette', 'Otra paleta'],
              ['free', 'Colores libres'],
            ])}
            alCambiar={(v) => void elegirApariencia(v)}
          />
          {ajustes.appearance_mode === 'palette' && (
            <Selector
              etiqueta="Paleta"
              valor={ajustes.palette_id ?? ''}
              opciones={paletas.map((p) => ({ valor: p.id, texto: p.name }))}
              alCambiar={(id) => void cambiar({ appearance_mode: 'palette', palette_id: id })}
            />
          )}
          {ajustes.appearance_mode === 'free' &&
            (
              [
                ['primary', 'Color principal'],
                ['secondary', 'Color secundario'],
                ['text', 'Color del texto'],
              ] as const
            ).map(([campo, nombre]) => (
              <SelectorColores
                key={campo}
                etiqueta={nombre}
                valor={colores[campo]}
                alCambiar={(hex) =>
                  void cambiar({ appearance_mode: 'free', colors: { ...colores, [campo]: hex } })
                }
              />
            ))}
          <Selector
            etiqueta="Transparencia"
            valor={String(ajustes.opacity_pct)}
            opciones={[0, 25, 50, 75, 100].map((n) => ({ valor: String(n), texto: `${n} %` }))}
            alCambiar={(v) => void cambiar({ opacity_pct: Number(v) })}
          />
          <Selector
            etiqueta="Tamaño de texto"
            valor={ajustes.font_size ?? 'theme'}
            opciones={opciones([
              ['theme', 'Igual que el tema'],
              ['small', 'Pequeño'],
              ['medium', 'Mediano'],
              ['large', 'Grande'],
            ])}
            alCambiar={(v) => void cambiar({ font_size: v })}
          />
        </div>
      )}
      {mensaje && (
        <p role="alert" className="wg-campo__mensaje">
          {mensaje}
        </p>
      )}
    </VentanaEmergente>
  );
}
