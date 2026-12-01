//! Lectura y control de la sesión multimedia actual de Windows (SMTC; `Windows.Media.Control`, INT-06). Solo
//! Windows; la API de WinRT es segura y no necesita `unsafe`.
//!
//! HE-04-HU11: la carátula llega como un flujo de WinRT; se pasa a la capa como `data:` URL (RD-234). Se lee una sola
//! vez por canción (la sesión se revisa cada segundo) y, si la aplicación no la publica, queda sin carátula
//! (`thumbnail_url: None`) y el widget muestra el ícono genérico de música (CA05). Se prueba a mano en Windows 11
//! con Spotify y YouTube Music (ET09).

use std::sync::Mutex;

use windows::Media::Control::{
    GlobalSystemMediaTransportControlsSessionManager as Gestor,
    GlobalSystemMediaTransportControlsSessionPlaybackStatus as Estado,
};
use windows::Storage::Streams::DataReader;

use super::{Accion, sin_sesion};
use crate::tipos::{MediaSession, PlaybackStatus};

fn texto(t: windows::core::HSTRING) -> Option<String> {
    let t = t.to_string_lossy();
    (!t.trim().is_empty()).then_some(t)
}

/// Última carátula leída: (título, artista, carátula). Evita bajar la imagen en cada revisión.
static CARATULA: Mutex<Option<(String, String, Option<String>)>> = Mutex::new(None);

fn base64(bytes: &[u8]) -> String {
    const T: &[u8; 64] = b"ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
    let mut s = String::with_capacity(bytes.len().div_ceil(3) * 4);
    for trozo in bytes.chunks(3) {
        let n = (u32::from(trozo[0]) << 16)
            | (u32::from(*trozo.get(1).unwrap_or(&0)) << 8)
            | u32::from(*trozo.get(2).unwrap_or(&0));
        s.push(char::from(T[(n >> 18) as usize & 63]));
        s.push(char::from(T[(n >> 12) as usize & 63]));
        s.push(if trozo.len() > 1 {
            char::from(T[(n >> 6) as usize & 63])
        } else {
            '='
        });
        s.push(if trozo.len() > 2 {
            char::from(T[n as usize & 63])
        } else {
            '='
        });
    }
    s
}

fn leer_caratula(
    propiedades: &windows::Media::Control::GlobalSystemMediaTransportControlsSessionMediaProperties,
) -> Option<String> {
    let referencia = propiedades.Thumbnail().ok()?;
    let flujo = referencia.OpenReadAsync().ok()?.join().ok()?;
    let tamano = u32::try_from(flujo.Size().ok()?).ok()?;
    // Una carátula de más de 4 MB no es una carátula: se ignora.
    if tamano == 0 || tamano > 4_000_000 {
        return None;
    }
    let lector = DataReader::CreateDataReader(&flujo.GetInputStreamAt(0).ok()?).ok()?;
    lector.LoadAsync(tamano).ok()?.join().ok()?;
    let mut bytes = vec![0u8; tamano as usize];
    lector.ReadBytes(&mut bytes).ok()?;
    let tipo = flujo
        .ContentType()
        .ok()
        .map(|t| t.to_string_lossy())
        .filter(|t| t.starts_with("image/"));
    Some(format!(
        "data:{};base64,{}",
        tipo.unwrap_or_else(|| "image/jpeg".into()),
        base64(&bytes)
    ))
}

/// Lee la carátula en otro hilo y espera a lo más 2 s: si la aplicación de música no entrega el flujo, la lectura
/// no puede dejar colgado al Núcleo (la sesión se revisa cada segundo).
fn leer_caratula_con_limite(
    propiedades: &windows::Media::Control::GlobalSystemMediaTransportControlsSessionMediaProperties,
) -> Option<String> {
    let propiedades = propiedades.clone();
    let (envio, recibo) = std::sync::mpsc::channel();
    std::thread::spawn(move || {
        let _ = envio.send(leer_caratula(&propiedades));
    });
    recibo
        .recv_timeout(std::time::Duration::from_secs(2))
        .ok()
        .flatten()
}

pub fn leer() -> windows::core::Result<MediaSession> {
    let gestor = Gestor::RequestAsync()?.join()?;
    // Sin sesión actual, Windows devuelve un error o una sesión vacía.
    let Ok(sesion) = gestor.GetCurrentSession() else {
        return Ok(sin_sesion());
    };
    let propiedades = sesion.TryGetMediaPropertiesAsync()?.join()?;
    let info = sesion.GetPlaybackInfo()?;
    let controles = info.Controls()?;
    let status = match info.PlaybackStatus()? {
        Estado::Playing => PlaybackStatus::Playing,
        Estado::Paused => PlaybackStatus::Paused,
        _ => PlaybackStatus::Stopped,
    };
    let titulo = texto(propiedades.Title()?);
    let artista = texto(propiedades.Artist()?);
    let clave = (
        titulo.clone().unwrap_or_default(),
        artista.clone().unwrap_or_default(),
    );
    let caratula = {
        let mut guardada = CARATULA.lock().unwrap_or_else(|e| e.into_inner());
        match guardada.as_ref() {
            // Una canción se intenta una sola vez: si la carátula no llega, no se vuelve a pedir cada segundo.
            Some((t, a, c)) if (t, a) == (&clave.0, &clave.1) => c.clone(),
            _ => {
                let nueva = leer_caratula_con_limite(&propiedades);
                *guardada = Some((clave.0, clave.1, nueva.clone()));
                nueva
            }
        }
    };
    Ok(MediaSession {
        has_session: true,
        title: titulo,
        artist: artista,
        thumbnail_url: caratula,
        status,
        can_previous: controles.IsPreviousEnabled()?,
        can_next: controles.IsNextEnabled()?,
        can_play_pause: controles.IsPlayPauseToggleEnabled()?,
    })
}

pub fn ejecutar(accion: Accion) -> windows::core::Result<()> {
    let gestor = Gestor::RequestAsync()?.join()?;
    let sesion = gestor.GetCurrentSession()?;
    let hecho = match accion {
        Accion::ReproducirOPausar => sesion.TryTogglePlayPauseAsync()?.join()?,
        Accion::Siguiente => sesion.TrySkipNextAsync()?.join()?,
        Accion::Anterior => sesion.TrySkipPreviousAsync()?.join()?,
    };
    if hecho {
        Ok(())
    } else {
        Err(windows::core::Error::empty())
    }
}
