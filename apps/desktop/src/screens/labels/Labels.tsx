import { ETIQUETAS_MAX } from '@/reglas/limites';
import { useCallback, useEffect, useState } from 'react';
import { Confirmacion } from '@/ui/Confirmacion/Confirmacion';
import type { AppError, Label } from '@/types';
import { Esqueleto, useEsqueleto } from '@/ui/Esqueleto/Esqueleto';
import { IconoLapiz, IconoMas, IconoPapelera } from '@/ui/Iconos/Iconos';
import { NombreEmergente } from '@/ui/NombreEmergente/NombreEmergente';
import textos from '@/types/messages.es.json';
import { Boton } from '@/ui/Boton/Boton';
import { EstadoVacio } from '@/ui/EstadoVacio/EstadoVacio';
import { useMensajeDeResultado, useMostrarError } from '@/ui/MensajeResultado/MensajeResultado';
import './etiquetas.css';
import { useNucleo } from '@/ventana_principal/VentanaPrincipal';
import { FormularioEtiqueta } from './FormularioEtiqueta';

// P-ETQ-01 Etiquetas (Menú principal > Planificador > Etiquetas; HE-08-HU01; PL-09, huella 204-1078). «Nueva
// etiqueta» abre el Formulario de etiqueta (HE-08-HU02); el lápiz y la papelera de cada fila («Editar» y
// «Eliminar») actúan con HE-08-HU03 y HU04.

export function Labels() {
  const { invocar, escuchar } = useNucleo();
  const mostrarResultado = useMensajeDeResultado();
  const mostrarError = useMostrarError();
  const [etiquetas, setEtiquetas] = useState<Label[] | null>(null);
  const [creando, setCreando] = useState(false);
  // HE-08-HU03: la etiqueta que se edita; HE-08-HU04: la que se va a eliminar con su texto de confirmación.
  const [editando, setEditando] = useState<Label | null>(null);
  const [porEliminar, setPorEliminar] = useState<{ etiqueta: Label; texto: string } | null>(null);

  // PL-09, parte 8: la última lectura falló; se ofrece «Reintentar».
  const [fallo, setFallo] = useState(false);
  const leer = useCallback(async () => {
    const r = await invocar('label_list', {});
    if (r.ok) setEtiquetas(r.value);
    setFallo(!r.ok);
  }, [invocar]);
  // A-32: el esqueleto sale si la primera carga pasa de 200 ms.
  const cargando = etiquetas === null && !fallo;
  const esqueleto = useEsqueleto(cargando);

  /** Una etiqueta que ya no existe solo informa (PL-09: aviso Información); otro fallo, como siempre. */
  const decir = (error: AppError, siNo: () => void = () => mostrarError(error)) => {
    if (error.code === 'label.not_found') mostrarResultado(error.message, 'info');
    else siNo();
  };

  useEffect(() => {
    void leer();
    return escuchar('labels_changed', () => void leer());
  }, [escuchar, leer]);

  // HE-08-HU01-ET03; HE-08-HU02-ET07: con 20 etiquetas, deshabilitada con su texto (RT-04).
  const enElMaximo = (etiquetas?.length ?? 0) >= ETIQUETAS_MAX;
  const nueva = (
    <Boton
      principal
      disabled={enElMaximo}
      motivo={enElMaximo ? textos.MAXIMO_DE_ETIQUETAS_CREADAS : undefined}
      onClick={() => setCreando(true)}
    >
      Nueva etiqueta
    </Boton>
  );

  // HE-08-HU04-CA01, CA03, CA04: el texto de la confirmación según en cuántas tarjetas está (M-10 o M-14).
  const preguntarEliminar = async (e: Label) => {
    const r = await invocar('label_get_delete_info', { id: e.id });
    if (!r.ok) {
      decir(r.error);
      void leer();
      return;
    }
    const { name, card_count } = r.value;
    const plantilla =
      card_count === 0
        ? textos.CONFIRMAR_ELIMINAR_ETIQUETA
        : card_count === 1
          ? textos.CONFIRMAR_ELIMINAR_ETIQUETA_EN_UNA_TARJETA
          : textos.CONFIRMAR_ELIMINAR_ETIQUETA_EN_TARJETAS.replace('<cantidad>', String(card_count));
    setPorEliminar({ etiqueta: e, texto: plantilla.replace('<nombre de la etiqueta>', name) });
  };

  // HE-08-HU04-CA02, CA05: la elimina y la quita de las tarjetas, sin eliminarlas.
  const eliminar = async (e: Label) => {
    setPorEliminar(null);
    const r = await invocar('label_delete', { id: e.id });
    if (r.ok) mostrarResultado(r.result_message?.message ?? textos.ETIQUETA_ELIMINADA);
    else if (r.error.code !== 'session.expired')
      decir(r.error, () => mostrarResultado(textos.ETIQUETA_NO_ELIMINADA, 'error'));
    void leer();
  };

  return (
    <main className="wg-etiquetas" data-testid="etiquetas" aria-label="Etiquetas" aria-busy={cargando}>
      {esqueleto && (
        <div data-testid="etiquetas-esqueleto">
          <Esqueleto />
        </div>
      )}
      {!esqueleto && fallo && (
        <div className="wg-etiquetas__fallo" data-testid="etiquetas-aviso">
          <p role="alert">{textos.ETIQUETAS_NO_CARGAN}</p>
          <Boton onClick={() => void leer()}>Reintentar</Boton>
        </div>
      )}
      {!esqueleto &&
        etiquetas &&
        (etiquetas.length === 0 ? (
          // ET04: en lugar de la lista, el estado vacío con «Nueva etiqueta».
          // RD-214 (217:17387): el texto a la izquierda bajo el título y «Nueva etiqueta» es un «+» arriba a la derecha.
          <div data-testid="etiquetas-vacio" className="wg-etiquetas__vacio">
            <NombreEmergente texto="Nueva etiqueta">
              <Boton variante="icono" aria-label="Nueva etiqueta" onClick={() => setCreando(true)}>
                <IconoMas />
              </Boton>
            </NombreEmergente>
            <EstadoVacio texto="Aún no tienes etiquetas. Crea una para clasificar tus tarjetas." />
          </div>
        ) : (
          <>
            {/* ET02, ET05: nombre y color de cada una, de la A a la Z, con «Editar» y «Eliminar» (PL-09). */}
            <ul className="wg-lista" data-testid="etiquetas-lista" aria-label="Lista de etiquetas">
              {etiquetas.map((e) => (
                <li key={e.id} className="wg-fila wg-lista__elemento" data-testid={`etiquetas-fila-${e.id}`}>
                  <span className="wg-muestra-color" style={{ background: e.color_hex }} aria-hidden="true" />
                  <span className="wg-lista__nombre">{e.name}</span>
                  <NombreEmergente texto="Editar">
                    <button
                      type="button"
                      className="wg-icono-boton"
                      data-testid={`etiquetas-editar-${e.id}`}
                      aria-label="Editar"
                      onClick={() => setEditando(e)}
                    >
                      <IconoLapiz />
                    </button>
                  </NombreEmergente>
                  <NombreEmergente texto="Eliminar">
                    <button
                      type="button"
                      className="wg-icono-boton"
                      data-testid={`etiquetas-eliminar-${e.id}`}
                      aria-label="Eliminar"
                      onClick={() => void preguntarEliminar(e)}
                    >
                      <IconoPapelera />
                    </button>
                  </NombreEmergente>
                </li>
              ))}
            </ul>
            {/* docs/rediseno.md RD-54 (Figma 84:461): «Nueva etiqueta» abajo a la izquierda, como acción principal. */}
            <div className="wg-fila wg-etiquetas__acciones">{nueva}</div>
          </>
        ))}
      {editando && (
        <FormularioEtiqueta
          etiqueta={editando}
          alCancelar={() => setEditando(null)}
          alDesaparecer={(error) => {
            // RD-92: cierra el formulario, dice por qué y vuelve a leer la lista.
            setEditando(null);
            decir(error);
            void leer();
          }}
          alGuardar={(_, mensaje) => {
            // HE-08-HU03-CA01: cierra el formulario y muestra «Etiqueta actualizada.» (RT-04).
            setEditando(null);
            mostrarResultado(mensaje);
            void leer();
          }}
        />
      )}
      {porEliminar && (
        // M-10 o M-14 (PL-14).
        <Confirmacion
          titulo="Eliminar etiqueta"
          destructiva
          texto={porEliminar.texto}
          opcionPrincipal="Confirmar"
          alConfirmar={() => void eliminar(porEliminar.etiqueta)}
          alCancelar={() => setPorEliminar(null)}
        />
      )}
      {creando && (
        <FormularioEtiqueta
          alCancelar={() => setCreando(false)}
          alGuardar={(_, mensaje) => {
            // HE-08-HU02-CA01: cierra el formulario, muestra la etiqueta en la lista y el mensaje (RT-04).
            setCreando(false);
            mostrarResultado(mensaje);
            void leer();
          }}
        />
      )}
    </main>
  );
}
