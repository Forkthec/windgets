//! El recordatorio de una tarjeta como notificación de Windows (S10, V-03, EC-15r): con la ventana a la vista y
//! enfocada basta el aviso de la aplicación; en los demás casos, un toast con «Abrir» y «Marcar como completada».
//! Windows solo lo entrega con la aplicación instalada (el instalador pone la identidad en los accesos directos).

/// La identidad de la aplicación (AppUserModelID), la misma de `tauri.conf.json` y de los accesos directos.
pub const IDENTIDAD: &str = "com.forktech.windgets";

/// El botón elegido en el toast, con la tarjeta a la que se refiere.
#[derive(Debug, Clone, PartialEq, Eq)]
pub enum Accion {
    Abrir(String),
    Completar(String),
}

/// Lo que dicen los argumentos que Windows devuelve al elegir; otra cosa no es una acción.
pub fn accion(argumentos: &str) -> Option<Accion> {
    let (verbo, id) = argumentos.split_once(':')?;
    if id.is_empty() {
        return None;
    }
    match verbo {
        "abrir" => Some(Accion::Abrir(id.to_string())),
        "completar" => Some(Accion::Completar(id.to_string())),
        _ => None,
    }
}

fn escapar(texto: &str) -> String {
    texto
        .chars()
        // XML 1.0 no admite caracteres de control salvo tabulación y saltos de línea.
        .filter(|c| !c.is_control() || matches!(c, '\t' | '\n' | '\r'))
        .map(|c| match c {
            '&' => "&amp;".to_string(),
            '<' => "&lt;".to_string(),
            '>' => "&gt;".to_string(),
            '"' => "&quot;".to_string(),
            '\'' => "&apos;".to_string(),
            otro => otro.to_string(),
        })
        .collect()
}

/// El contenido del toast (EC-15, 204:23336): el título de la tarjeta, la hora del bloque y los dos botones.
pub fn xml(card_id: &str, titulo: &str, hora: u8) -> String {
    let id = escapar(card_id);
    format!(
        "<toast launch=\"abrir:{id}\"><visual><binding template=\"ToastGeneric\">\
         <text>{titulo}</text><text>Recordatorio · {hora:02}:00</text></binding></visual><actions>\
         <action content=\"Abrir\" arguments=\"abrir:{id}\" activationType=\"foreground\"/>\
         <action content=\"Marcar como completada\" arguments=\"completar:{id}\" activationType=\"foreground\"/>\
         </actions></toast>",
        titulo = escapar(titulo)
    )
}

/// Por dónde llega un recordatorio.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum Entrega {
    Notificacion,
    /// El aviso de la ventana; `bloqueadas` si debió ser una notificación y Windows no la admitió.
    EnLaAplicacion {
        bloqueadas: bool,
    },
}

/// Decide por dónde llega: `notificar` solo se llama si la ventana no está a la vista; devuelve si Windows la mostró.
pub fn entregar(a_la_vista: bool, notificar: impl FnOnce() -> bool) -> Entrega {
    if a_la_vista {
        Entrega::EnLaAplicacion { bloqueadas: false }
    } else if notificar() {
        Entrega::Notificacion
    } else {
        Entrega::EnLaAplicacion { bloqueadas: true }
    }
}

#[cfg(test)]
mod pruebas {
    use super::*;

    #[test]
    fn ec15_el_toast_lleva_el_titulo_la_hora_y_los_dos_botones() {
        let x = xml("c-1", "Informe <final> & \"anexos\"\u{1}", 9);
        assert!(x.contains("<text>Informe &lt;final&gt; &amp; &quot;anexos&quot;</text>"));
        assert!(x.contains("<text>Recordatorio · 09:00</text>"));
        assert!(x.contains("arguments=\"abrir:c-1\""));
        assert!(x.contains("content=\"Marcar como completada\" arguments=\"completar:c-1\""));
    }

    #[test]
    fn ec15_los_argumentos_dicen_la_accion() {
        assert_eq!(accion("abrir:c-1"), Some(Accion::Abrir("c-1".into())));
        assert_eq!(
            accion("completar:c-1"),
            Some(Accion::Completar("c-1".into()))
        );
        for otro in ["", "abrir", "abrir:", "borrar:c-1"] {
            assert_eq!(accion(otro), None, "{otro}");
        }
    }

    #[test]
    fn s10_con_la_ventana_a_la_vista_no_hay_notificacion() {
        assert_eq!(
            entregar(true, || panic!("no se notifica")),
            Entrega::EnLaAplicacion { bloqueadas: false }
        );
        assert_eq!(entregar(false, || true), Entrega::Notificacion);
        assert_eq!(
            entregar(false, || false),
            Entrega::EnLaAplicacion { bloqueadas: true }
        );
    }
}
