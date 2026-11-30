//! El toast de Windows (S10, EC-15r): lo muestra con la identidad instalada de la aplicación y entrega los
//! argumentos del botón elegido. Solo usa la API de Windows; qué decir y qué hacer lo decide `recordatorio.rs`.

use std::sync::Mutex;

use windows::Data::Xml::Dom::XmlDocument;
use windows::Foundation::TypedEventHandler;
use windows::UI::Notifications::{
    NotificationSetting, ToastActivatedEventArgs, ToastNotification, ToastNotificationManager,
};
use windows::core::{HSTRING, IInspectable, Interface, Ref};

/// Cuántos toasts se conservan vivos: sin una referencia, Windows deja de entregar su activación.
const CONSERVADOS: usize = 20;

static MOSTRADOS: Mutex<Vec<ToastNotification>> = Mutex::new(Vec::new());

/// Muestra el toast. `Ok(false)`: Windows tiene las notificaciones desactivadas para Windgets o para todo el equipo.
pub fn mostrar(
    identidad: &str,
    xml: &str,
    al_activar: impl Fn(String) + Send + 'static,
) -> windows::core::Result<bool> {
    let notificador =
        ToastNotificationManager::CreateToastNotifierWithId(&HSTRING::from(identidad))?;
    // Una aplicación que aún no ha notificado nada no tiene ajuste y consultarlo falla («No se encontró el
    // elemento», 0x80070490): en ese caso se muestra. Solo se desiste si Windows dice que están desactivadas.
    if let Ok(ajuste) = notificador.Setting()
        && ajuste != NotificationSetting::Enabled
    {
        return Ok(false);
    }
    let documento = XmlDocument::new()?;
    documento.LoadXml(&HSTRING::from(xml))?;
    let toast = ToastNotification::CreateToastNotification(&documento)?;
    toast.Activated(&TypedEventHandler::new(
        move |_: Ref<ToastNotification>, argumentos: Ref<IInspectable>| {
            if let Some(argumentos) = argumentos.as_ref() {
                let activado: ToastActivatedEventArgs = argumentos.cast()?;
                al_activar(activado.Arguments()?.to_string());
            }
            Ok(())
        },
    ))?;
    notificador.Show(&toast)?;
    if let Ok(mut mostrados) = MOSTRADOS.lock() {
        mostrados.push(toast);
        if mostrados.len() > CONSERVADOS {
            mostrados.remove(0);
        }
    }
    Ok(true)
}
