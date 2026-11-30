//! Ajustes de cada widget en el tema aplicado (PW-12, S13): apariencia, transparencia, tamaño del texto, formato de
//! la hora y primer día de la semana. Viven en `theme_widget` (columnas de la migración 0013).
//!
//! Decisión delegada (docs/DUDAS.md): como el interruptor de la lista, el cambio se guarda al elegirlo en el tema
//! aplicado; no pasa por el borrador de Personalización.

use serde_json::Value;
use sqlx::Row as _;

use super::widgets::sin_tema_aplicado;
use super::*;
use crate::repositorios_y_archivos_locales::encolar_cambio;
use crate::servicio_de_sesion::instante;
use crate::servicio_del_planificador::campos;
use crate::tipos::{FontSize, ThemeColors, WidgetPatch, WidgetSettings};

const TRANSPARENCIAS: [i64; 5] = [0, 25, 50, 75, 100];

const COLUMNAS: &str = "SELECT w.widget_id, d.type, w.id, w.field_mods, w.appearance_mode, w.appearance_palette_id, \
     w.appearance_color_primary, w.appearance_color_secondary, w.appearance_color_text, w.opacity_pct, \
     w.font_size_override, w.clock_hour_cycle, w.calendar_week_start, \
     p.color_primary AS paleta_primary, p.color_secondary AS paleta_secondary, p.color_text AS paleta_text \
     FROM theme_widget w JOIN widget d ON d.id = w.widget_id \
     LEFT JOIN catalog_palette p ON p.id = w.appearance_palette_id \
     WHERE w.user_id = ? AND w.theme_id = ?";

fn invalido(codigo: ErrorCode, texto: &str, campo: &'static str) -> AppError {
    error(codigo, texto, Some(campo))
}

fn es_color(valor: &str) -> bool {
    valor.len() == 7 && valor.starts_with('#') && valor[1..].chars().all(|c| c.is_ascii_hexdigit())
}

fn ajustes_de_la_fila(fila: &sqlx::sqlite::SqliteRow) -> Result<WidgetSettings, AppError> {
    let texto = |c: &str| fila.try_get::<Option<String>, _>(c).map_err(de_sqlx);
    let modo = texto("appearance_mode")?.unwrap_or_else(|| "theme".into());
    // Los colores que se pintan: los de la paleta elegida o los libres; con «Paleta del tema», ninguno.
    let prefijo = match modo.as_str() {
        "palette" => Some("paleta_"),
        "free" => Some("appearance_color_"),
        _ => None,
    };
    let colors = match prefijo {
        Some(p) => {
            let trio = (
                texto(&format!("{p}primary"))?,
                texto(&format!("{p}secondary"))?,
                texto(&format!("{p}text"))?,
            );
            match trio {
                (Some(a), Some(b), Some(c)) => Some(ThemeColors {
                    primary: Hex(a),
                    secondary: Hex(b),
                    text: Hex(c),
                }),
                _ => None,
            }
        }
        None => None,
    };
    // El formato de la hora y el inicio de semana solo cuentan si la persona los eligió: sin elegir, el Reloj sigue
    // el formato de Windows (D-214).
    let mods: Value = serde_json::from_str(&texto("field_mods")?.unwrap_or_default())
        .unwrap_or_else(|_| Value::from(serde_json::Map::new()));
    let elegido = |columna: &str, valor: Option<String>| mods.get(columna).and(valor);
    Ok(WidgetSettings {
        widget_id: Uuid(fila.try_get("widget_id").map_err(de_sqlx)?),
        appearance_mode: modo,
        palette_id: texto("appearance_palette_id")?,
        colors,
        opacity_pct: fila.try_get("opacity_pct").map_err(de_sqlx)?,
        font_size: match texto("font_size_override")?.as_deref() {
            Some("small") => Some(FontSize::Small),
            Some("medium") => Some(FontSize::Medium),
            Some("large") => Some(FontSize::Large),
            _ => None,
        },
        hour_cycle: elegido("clock_hour_cycle", texto("clock_hour_cycle")?),
        week_start: elegido("calendar_week_start", texto("calendar_week_start")?),
    })
}

/// Lo que se escribe en `theme_widget` con un cambio ya validado. `tipo` es el del widget.
pub(super) fn valores_del_cambio(
    tipo: &str,
    cambio: &WidgetPatch,
) -> Result<Vec<(&'static str, Value)>, AppError> {
    let mut valores: Vec<(&'static str, Value)> = Vec::new();
    if let Some(op) = cambio.opacity_pct {
        if !TRANSPARENCIAS.contains(&op) {
            return Err(invalido(
                ErrorCode::WidgetOpacityInvalid,
                messages::TRANSPARENCIA_NO_VALIDA,
                "opacity_pct",
            ));
        }
        valores.push(("opacity_pct", Value::from(op)));
    }
    if let Some(tamano) = cambio.font_size.as_deref() {
        let valor = match tamano {
            "theme" => Value::Null,
            "small" | "medium" | "large" => Value::from(tamano),
            _ => {
                return Err(invalido(
                    ErrorCode::WidgetFontSizeInvalid,
                    messages::TAMANO_DE_WIDGET_NO_VALIDO,
                    "font_size",
                ));
            }
        };
        valores.push(("font_size_override", valor));
    }
    let formato = || {
        invalido(
            ErrorCode::WidgetFormatInvalid,
            messages::FORMATO_DE_WIDGET_NO_VALIDO,
            "format",
        )
    };
    if let Some(ciclo) = cambio.hour_cycle.as_deref() {
        if tipo != "clock" || !["h23", "h12"].contains(&ciclo) {
            return Err(formato());
        }
        valores.push(("clock_hour_cycle", Value::from(ciclo)));
    }
    if let Some(dia) = cambio.week_start.as_deref() {
        if tipo != "calendar" || !["monday", "sunday"].contains(&dia) {
            return Err(formato());
        }
        valores.push(("calendar_week_start", Value::from(dia)));
    }
    let apariencia = || {
        invalido(
            ErrorCode::WidgetAppearanceInvalid,
            messages::APARIENCIA_NO_VALIDA,
            "appearance_mode",
        )
    };
    match cambio.appearance_mode.as_deref() {
        None => {
            if cambio.palette_id.is_some() || cambio.colors.is_some() {
                return Err(apariencia());
            }
        }
        Some("theme") => valores.push(("appearance_mode", Value::from("theme"))),
        Some("palette") => {
            let paleta = cambio.palette_id.as_deref().ok_or_else(apariencia)?;
            valores.push(("appearance_mode", Value::from("palette")));
            valores.push(("appearance_palette_id", Value::from(paleta)));
        }
        Some("free") => {
            let c = cambio.colors.as_ref().ok_or_else(apariencia)?;
            for (columna, color) in [
                ("appearance_color_primary", &c.primary),
                ("appearance_color_secondary", &c.secondary),
                ("appearance_color_text", &c.text),
            ] {
                if !es_color(&color.0) {
                    return Err(invalido(
                        ErrorCode::ColorInvalid,
                        messages::COLOR_INVALIDO,
                        "colors",
                    ));
                }
                valores.push((columna, Value::from(color.0.to_uppercase())));
            }
            valores.push(("appearance_mode", Value::from("free")));
        }
        Some(_) => return Err(apariencia()),
    }
    Ok(valores)
}

const AJUSTES: [&str; 9] = [
    "appearance_mode",
    "appearance_palette_id",
    "appearance_color_primary",
    "appearance_color_secondary",
    "appearance_color_text",
    "opacity_pct",
    "font_size_override",
    "clock_hour_cycle",
    "calendar_week_start",
];

/// Los ajustes que una fila de `theme_widget` tiene elegidos (están en `field_mods`), con su valor.
pub(super) fn elegidos_de_la_fila(
    fila: &sqlx::sqlite::SqliteRow,
) -> Result<Vec<(&'static str, Value)>, AppError> {
    let mods: Value =
        serde_json::from_str(&fila.try_get::<String, _>("field_mods").map_err(de_sqlx)?)
            .unwrap_or(Value::Null);
    AJUSTES
        .iter()
        .filter(|columna| mods.get(**columna).is_some())
        .map(|columna| {
            let valor = if *columna == "opacity_pct" {
                Value::from(fila.try_get::<i64, _>(*columna).map_err(de_sqlx)?)
            } else {
                Value::from(
                    fila.try_get::<Option<String>, _>(*columna)
                        .map_err(de_sqlx)?,
                )
            };
            Ok((*columna, valor))
        })
        .collect()
}

/// Escribe ajustes en una fila de `theme_widget`. Los nombres de columna salen de las listas fijas de este módulo,
/// nunca de lo que llega.
pub(super) async fn escribir(
    tx: &mut sqlx::Transaction<'_, sqlx::Sqlite>,
    user_id: &str,
    id: &str,
    valores: &[(&'static str, Value)],
    mods: &Value,
) -> Result<(), AppError> {
    let asignaciones: Vec<String> = valores.iter().map(|(c, _)| format!("{c} = ?")).collect();
    let sentencia = format!(
        "UPDATE theme_widget SET {}, field_mods = json_patch(field_mods, ?) WHERE id = ? AND user_id = ?",
        asignaciones.join(", ")
    );
    let mut q = sqlx::query(&sentencia);
    for (_, valor) in valores {
        q = match valor {
            Value::Number(n) => q.bind(n.as_i64()),
            otro => q.bind(otro.as_str().map(str::to_string)),
        };
    }
    q.bind(mods.to_string())
        .bind(id)
        .bind(user_id)
        .execute(&mut **tx)
        .await
        .map_err(de_sqlx)?;
    Ok(())
}

impl ServicioDePersonalizacion {
    /// Los ajustes de los widgets del tema aplicado, para pintarlos en la capa.
    pub async fn ajustes_de_los_widgets(
        &self,
        base: &BaseLocal,
        user_id: &str,
    ) -> Result<Vec<WidgetSettings>, AppError> {
        let Some(tema) = Self::id_del_tema_aplicado(base, user_id).await? else {
            return Ok(Vec::new());
        };
        let pool = base.pool().await.map_err(de_sqlx)?;
        sqlx::query(COLUMNAS)
            .bind(user_id)
            .bind(&tema)
            .fetch_all(pool)
            .await
            .map_err(de_sqlx)?
            .iter()
            .map(ajustes_de_la_fila)
            .collect()
    }

    /// IPC-WID-10 `widget_settings_set` (PW-12): cambia los ajustes de un widget del tema aplicado y los devuelve.
    /// Sin ningún campo en el cambio solo los lee.
    pub async fn ajustar_widget(
        &self,
        base: &BaseLocal,
        user_id: &str,
        widget_id: &str,
        cambio: &WidgetPatch,
        ahora_ms: i64,
    ) -> Result<WidgetSettings, AppError> {
        let tema = Self::id_del_tema_aplicado(base, user_id)
            .await?
            .ok_or_else(sin_tema_aplicado)?;
        let pool = base.pool().await.map_err(de_sqlx)?;
        let consulta = format!("{COLUMNAS} AND w.widget_id = ?");
        let fila = sqlx::query(&consulta)
            .bind(user_id)
            .bind(&tema)
            .bind(widget_id)
            .fetch_optional(pool)
            .await
            .map_err(de_sqlx)?
            .ok_or_else(widget_no_existe)?;
        let tipo: String = fila.try_get("type").map_err(de_sqlx)?;
        let valores = valores_del_cambio(&tipo, cambio)?;
        if valores.is_empty() {
            return ajustes_de_la_fila(&fila);
        }
        if let Some(paleta) = cambio.palette_id.as_deref() {
            let activa: Option<String> =
                sqlx::query_scalar("SELECT id FROM catalog_palette WHERE id = ? AND is_active = 1")
                    .bind(paleta)
                    .fetch_optional(pool)
                    .await
                    .map_err(de_sqlx)?;
            if activa.is_none() {
                return Err(invalido(
                    ErrorCode::PaletteNotFound,
                    messages::PALETA_NO_DISPONIBLE,
                    "palette_id",
                ));
            }
        }
        let id: String = fila.try_get("id").map_err(de_sqlx)?;
        let ahora = instante(ahora_ms).0;
        let (fields, mods) = campos(&valores, &ahora);
        let mut tx = pool.begin().await.map_err(de_sqlx)?;
        escribir(&mut tx, user_id, &id, &valores, &mods).await?;
        encolar_cambio(&mut tx, "theme_widget", &id, "upsert", &fields, &ahora)
            .await
            .map_err(de_sqlx)?;
        tx.commit().await.map_err(de_sqlx)?;
        let fila = sqlx::query(&consulta)
            .bind(user_id)
            .bind(&tema)
            .bind(widget_id)
            .fetch_one(pool)
            .await
            .map_err(de_sqlx)?;
        ajustes_de_la_fila(&fila)
    }
}
