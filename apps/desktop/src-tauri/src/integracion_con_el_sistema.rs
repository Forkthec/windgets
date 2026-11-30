//! Integración con el sistema (arquitectura.md, vista 3c, Núcleo · integración con Windows).
//! Responsabilidad: «Área de notificación, instancia única, esquema windgets://, inicio automático y apertura de
//! enlaces en el navegador.»

pub mod area_de_notificacion;
pub mod carga;
pub mod formato_de_hora;
pub mod inicio_automatico;
pub mod navegador;
pub mod recordatorio;
#[cfg(windows)]
mod registro;
#[cfg(windows)]
mod toast;
#[cfg(windows)]
pub mod uso_de_cpu;
pub mod ventana_de_edicion;

/// EC-15r: muestra el recordatorio como notificación de Windows; `false` si no se pudo o están desactivadas. Al
/// elegir un botón llama `al_activar` con lo elegido.
pub fn notificar_recordatorio(
    xml: &str,
    al_activar: impl Fn(recordatorio::Accion) + Send + 'static,
) -> bool {
    #[cfg(windows)]
    {
        toast::mostrar(recordatorio::IDENTIDAD, xml, move |argumentos| {
            if let Some(accion) = recordatorio::accion(&argumentos) {
                al_activar(accion);
            }
        })
        .unwrap_or(false)
    }
    #[cfg(not(windows))]
    {
        let _ = (xml, al_activar);
        false
    }
}
