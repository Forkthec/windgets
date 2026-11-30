import { useCallback, useEffect, useState } from 'react';
import type { AppError, ThemeSummary } from '@/types';
import textos from '@/types/messages.es.json';
import { Boton } from '@/ui/Boton/Boton';
import { Confirmacion } from '@/ui/Confirmacion/Confirmacion';
import { MenuDeAcciones } from '@/ui/MenuDeAcciones/MenuDeAcciones';
import { useMensajeDeResultado, useMostrarError } from '@/ui/MensajeResultado/MensajeResultado';
import { useAvisoDeLectura } from '@/ui/MensajeResultado/useAvisoDeLectura';
import { useNucleo } from '@/ventana_principal/VentanaPrincipal';
import { escribirFecha } from '../tarjeta/fechas';
import { RenombrarTema } from './RenombrarTema';
import { muestraDelTema, TEMAS_DE_WINDGETS, type TemaDeWindgets } from './temasWindgets';
import { textoDelError } from '@/ipc/textoDelError';
import './temas.css';

// P-TEM-01 Temas (Menú principal > Personalización > Temas; HE-03-HU01): la colección de temas guardados. Es la
// entrada de «Aplicar» (HE-03-HU03), «Renombrar» (HE-03-HU04) y «Eliminar» (HE-03-HU05) (ET06; D-065).

/** «dd/mm/aaaa» de la fecha local de un instante. DUDA: HE-03-HU01 el formato no está definido (docs/DUDAS.md). */
function fechaDeModificacion(instante: string): string {
  return escribirFecha(new Date(instante));
}

export interface ThemesProps {
  /** PW-02: la lista «Mis temas» del paso 1 de Personalización, donde elegir un tema lo pone en edición. */
  enEdicion?: {
    id: string;
    alElegir: (id: string) => void;
    /** RD-193: las plantillas del catálogo y cómo crear un tema de Windgets que la cuenta aún no tiene. */
    plantillas?: readonly string[];
    alCrear?: (tema: TemaDeWindgets) => void;
  };
}

/** La muestra en diagonal de cada fila (203:6362). */
function Muestra({ nombre }: { nombre: string }) {
  const colores = muestraDelTema(nombre);
  const [a, b] = colores ?? ['var(--wg-accion)', 'var(--wg-superficie-baja)'];
  return (
    <span
      className="wg-temas__muestra"
      aria-hidden="true"
      style={{ background: `linear-gradient(110deg, ${a} 50%, ${b} 50%)` }}
    />
  );
}

/** «24 nov»: la fecha de las filas de «Mis temas» (PW-02). */
const fechaCorta = (instante: string) =>
  new Intl.DateTimeFormat('es-CO', { day: 'numeric', month: 'short' })
    .format(new Date(instante))
    .replace('.', '')
    .replace(' de ', ' ');

export function Themes({ enEdicion }: ThemesProps = {}) {
  const Raiz = enEdicion ? 'div' : 'main';
  const { invocar, escuchar } = useNucleo();
  const mostrarResultado = useMensajeDeResultado();
  const mostrarError = useMostrarError();
  const [temas, setTemas] = useState<ThemeSummary[] | null>(null);
  // HE-03-HU03: el tema que se va a aplicar (M-05) y el aviso de cambios sin guardar en la vista previa (M-15).
  const [porAplicar, setPorAplicar] = useState<ThemeSummary | null>(null);
  const [sinGuardar, setSinGuardar] = useState<{ tema: ThemeSummary; mensaje: string } | null>(null);
  // HE-03-HU04: el tema que se está renombrando.
  const [porRenombrar, setPorRenombrar] = useState<ThemeSummary | null>(null);
  // HE-03-HU05: el tema que se va a eliminar (M-06).
  const [porEliminar, setPorEliminar] = useState<ThemeSummary | null>(null);

  const avisarLectura = useAvisoDeLectura();
  const leer = useCallback(async () => {
    const r = await invocar('theme_list', {});
    if (r.ok) setTemas(r.value);
    else avisarLectura(r.error);
  }, [avisarLectura, invocar]);

  /** El error de una acción; si el tema ya no existe (RD-86), la lista se vuelve a leer. */
  const fallar = (error: AppError) => {
    mostrarError(error);
    if (error.code === 'theme.not_found') void leer();
  };

  useEffect(() => {
    void leer();
    // EV-10 al guardar, crear, renombrar o eliminar temas; EV-11 al aplicar uno.
    const dejarTemas = escuchar('themes_changed', () => void leer());
    const dejarAplicado = escuchar('applied_theme_changed', () => void leer());
    return () => {
      dejarTemas();
      dejarAplicado();
    };
  }, [escuchar, leer]);

  // HE-03-HU03-CA01, CA04: aplica la última versión guardada del tema; con cambios sin guardar en la vista
  // previa, el Núcleo pide M-15 (CA05, ET08).
  const aplicar = async (tema: ThemeSummary, descartar = false) => {
    setPorAplicar(null);
    setSinGuardar(null);
    const r = await invocar('theme_apply', {
      theme_id: tema.id,
      ...(descartar ? { discard_draft: true } : {}),
    });
    if (r.ok) {
      mostrarResultado(r.result_message?.message ?? '');
      void leer();
    } else if (r.error.code === 'draft.unsaved_changes') {
      setSinGuardar({ tema, mensaje: textoDelError(r.error) });
    } else {
      fallar(r.error);
    }
  };

  // HE-03-HU05-CA01: elimina el tema; el escritorio no cambia (ET02).
  const eliminar = async (tema: ThemeSummary) => {
    setPorEliminar(null);
    const r = await invocar('theme_delete', { theme_id: tema.id });
    if (r.ok) {
      mostrarResultado(r.result_message?.message ?? '');
      void leer();
    } else {
      fallar(r.error);
    }
  };

  // M-15 «Guardar y aplicar»: guarda los cambios de la vista previa en el tema en edición y aplica el tema.
  const guardarYAplicar = async (tema: ThemeSummary) => {
    const r = await invocar('theme_draft_save', {});
    if (r.ok) await aplicar(tema);
    else fallar(r.error);
  };

  return (
    <Raiz className="wg-temas" aria-label={enEdicion ? undefined : 'Temas'} aria-busy={temas === null}>
      {temas && (
        <>
          {/* ET01, ET02: del más reciente al más antiguo, como los ordena el Núcleo. */}
          <ul
            className="wg-lista"
            aria-label={enEdicion ? 'Mis temas' : 'Lista de temas'}
            data-testid="tema-lista"
          >
            {temas.map((t) => (
              <li key={t.id} className="wg-fila wg-lista__elemento" data-testid={`tema-fila-${t.id}`}>
                {enEdicion && <Muestra nombre={t.name} />}
                {enEdicion ? (
                  <button
                    type="button"
                    className="wg-temas__elegir wg-lista__nombre"
                    aria-current={t.id === enEdicion.id ? 'true' : undefined}
                    onClick={() => enEdicion.alElegir(t.id)}
                  >
                    {t.name}
                  </button>
                ) : (
                  <span className="wg-lista__nombre">{t.name}</span>
                )}
                {enEdicion ? (
                  !t.is_applied && <span>{fechaCorta(t.last_modified_at)}</span>
                ) : (
                  <span>{fechaDeModificacion(t.last_modified_at)}</span>
                )}
                {t.is_applied && <span className="wg-indicador">Aplicado</span>}
                {/* ET05: cambios guardados que aún no se ven en el escritorio ni en la aplicación. */}
                {t.is_applied && t.has_unapplied_changes && (
                  <span className="wg-indicador">Cambios sin aplicar</span>
                )}
                {/* ET07: cambios aplicados que no se guardaron en el tema. */}
                {t.is_applied && t.has_unsaved_changes && (
                  <span className="wg-indicador">Cambios sin guardar</span>
                )}
                {/* HE-03-HU03-ET05: deshabilitada en el tema aplicado, salvo con cambios sin aplicar. */}
                {/* En Personalización se aplica desde la barra inferior (PW-05). */}
                {!enEdicion && (
                  <Boton
                    disabled={t.is_applied && !t.has_unapplied_changes}
                    motivo={textos.TEMA_YA_APLICADO}
                    onClick={() => setPorAplicar(t)}
                  >
                    Aplicar
                  </Boton>
                )}
                {/* ET01 (RT-02-ET10): «Renombrar» y «Eliminar» en el botón de acciones «⋮» del tema. «Eliminar»
                    está deshabilitada en el tema aplicado, con su texto al pasar el mouse (HE-03-HU05-ET04, D-037). */}
                <MenuDeAcciones
                  nombre={t.name}
                  opciones={[
                    { etiqueta: 'Renombrar', alElegir: () => setPorRenombrar(t) },
                    {
                      etiqueta: 'Eliminar',
                      deshabilitada: t.is_applied,
                      motivo: textos.TEMA_APLICADO_NO_SE_ELIMINA,
                      alElegir: () => setPorEliminar(t),
                    },
                  ]}
                />
              </li>
            ))}
          </ul>
          {enEdicion?.alCrear && temas.length < 10 && (
            <ul className="wg-lista wg-temas__predefinidos" aria-label="Temas de Windgets">
              {TEMAS_DE_WINDGETS.filter(
                (p) => enEdicion.plantillas?.includes(p.plantilla) && !temas.some((t) => t.name === p.nombre),
              ).map((p) => (
                <li key={p.nombre} className="wg-fila wg-lista__elemento">
                  <Muestra nombre={p.nombre} />
                  <button
                    type="button"
                    className="wg-temas__elegir wg-lista__nombre"
                    onClick={() => enEdicion.alCrear?.(p)}
                  >
                    {p.nombre}
                  </button>
                </li>
              ))}
            </ul>
          )}
          {/* ET03: con solo el tema aplicado, el estado de ayuda debajo de la lista. */}
          {temas.length === 1 && (
            <p>Guarda otra personalización con “Guardar como tema” para tener más temas.</p>
          )}
        </>
      )}
      {porAplicar && (
        // M-05 (HE-03-HU03-CA01, CA02, CA06; ET01). DUDA: HE-03-HU03 M-05 no define el título. Valor usado:
        // «Aplicar».
        <Confirmacion
          titulo="Aplicar tema"
          texto={textos.CONFIRMAR_APLICAR_TEMA.replace('<nombre del tema>', porAplicar.name)}
          opcionPrincipal="Aplicar"
          alConfirmar={() => void aplicar(porAplicar)}
          alCancelar={() => setPorAplicar(null)}
        />
      )}
      {porRenombrar && (
        <RenombrarTema
          tema={porRenombrar}
          alGuardar={(mensaje) => {
            setPorRenombrar(null);
            mostrarResultado(mensaje);
            void leer();
          }}
          alCancelar={() => setPorRenombrar(null)}
          alDesaparecer={(error) => {
            setPorRenombrar(null);
            fallar(error);
          }}
        />
      )}
      {porEliminar && (
        // M-06 (HE-03-HU05-ET01). DUDA: HE-03-HU05 M-06 no define el título. Valor usado: «Eliminar».
        <Confirmacion
          titulo="Eliminar tema"
          destructiva
          texto={textos.CONFIRMAR_ELIMINAR_TEMA.replace('<nombre del tema>', porEliminar.name)}
          opcionPrincipal="Eliminar tema"
          alConfirmar={() => void eliminar(porEliminar)}
          alCancelar={() => setPorEliminar(null)}
        />
      )}
      {sinGuardar && (
        // M-15 (HE-03-HU03-CA05, ET08), igual que al aplicar la vista previa (HE-02-HU12-CA02).
        <Confirmacion
          titulo="Aplicar cambios"
          texto={sinGuardar.mensaje}
          opcionPrincipal="Guardar y aplicar"
          opcionSecundaria="Aplicar sin guardar"
          alConfirmar={() => void guardarYAplicar(sinGuardar.tema)}
          alElegirSecundaria={() => void aplicar(sinGuardar.tema, true)}
          alCancelar={() => setSinGuardar(null)}
        />
      )}
    </Raiz>
  );
}
