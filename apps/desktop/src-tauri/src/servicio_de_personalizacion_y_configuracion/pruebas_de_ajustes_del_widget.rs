//! PW-12 (S13): un caso por valor fuera de lista y el guardado de los ajustes de un widget.

use serde_json::Value;

use super::apariencia_del_widget::valores_del_cambio;
use crate::tipos::{ErrorCode, Hex, ThemeColors, WidgetPatch};

fn codigo(tipo: &str, cambio: WidgetPatch) -> ErrorCode {
    valores_del_cambio(tipo, &cambio).unwrap_err().code
}

#[test]
fn pw12_cada_valor_fuera_de_su_lista_tiene_su_codigo() {
    let texto = |t: &str| Some(t.to_string());
    let base = WidgetPatch::default;
    assert_eq!(
        codigo(
            "clock",
            WidgetPatch {
                opacity_pct: Some(30),
                ..base()
            }
        ),
        ErrorCode::WidgetOpacityInvalid
    );
    assert_eq!(
        codigo(
            "clock",
            WidgetPatch {
                font_size: texto("huge"),
                ..base()
            }
        ),
        ErrorCode::WidgetFontSizeInvalid
    );
    assert_eq!(
        codigo(
            "calendar",
            WidgetPatch {
                hour_cycle: texto("h12"),
                ..base()
            }
        ),
        ErrorCode::WidgetFormatInvalid
    );
    assert_eq!(
        codigo(
            "clock",
            WidgetPatch {
                week_start: texto("sunday"),
                ..base()
            }
        ),
        ErrorCode::WidgetFormatInvalid
    );
    assert_eq!(
        codigo(
            "clock",
            WidgetPatch {
                appearance_mode: texto("free"),
                ..base()
            }
        ),
        ErrorCode::WidgetAppearanceInvalid
    );
    assert_eq!(
        codigo(
            "clock",
            WidgetPatch {
                appearance_mode: texto("palette"),
                ..base()
            }
        ),
        ErrorCode::WidgetAppearanceInvalid
    );
    let malo = ThemeColors {
        primary: Hex("rojo".into()),
        secondary: Hex("#000000".into()),
        text: Hex("#FFFFFF".into()),
    };
    assert_eq!(
        codigo(
            "clock",
            WidgetPatch {
                appearance_mode: texto("free"),
                colors: Some(malo),
                ..base()
            }
        ),
        ErrorCode::ColorInvalid
    );
}

#[test]
fn pw12_un_cambio_valido_escribe_solo_sus_columnas() {
    let cambio = WidgetPatch {
        opacity_pct: Some(50),
        font_size: Some("theme".into()),
        hour_cycle: Some("h12".into()),
        ..WidgetPatch::default()
    };
    assert_eq!(
        valores_del_cambio("clock", &cambio).unwrap(),
        vec![
            ("opacity_pct", Value::from(50)),
            ("font_size_override", Value::Null),
            ("clock_hour_cycle", Value::from("h12")),
        ]
    );
    assert!(
        valores_del_cambio("clock", &WidgetPatch::default())
            .unwrap()
            .is_empty()
    );
}
