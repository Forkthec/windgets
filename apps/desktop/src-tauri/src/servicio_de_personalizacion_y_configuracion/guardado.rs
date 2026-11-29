//! IPC-THEME-07 `theme_draft_save` (HE-02-HU11): guardar en el tema en edición los cambios de la vista previa
//! sin llevarlos al escritorio.

use serde_json::Value;

use super::*;
use crate::repositorios_y_archivos_locales::encolar_cambio;
use crate::servicio_de_sesion::{ConMensaje, instante};
use crate::servicio_del_planificador::{campos, resultado};
use crate::tipos::ThemeDraftSaveResult;

fn origen_a_texto(origen: &BackgroundSource) -> &'static str {
    match origen {
        BackgroundSource::TemplateDefault => "template_default",
        BackgroundSource::Catalog => "catalog",
        BackgroundSource::Own => "own",
    }
}

fn tamano_a_texto(tamano: &FontSize) -> &'static str {
    match tamano {
        FontSize::Small => "small",
        FontSize::Medium => "medium",
        FontSize::Large => "large",
    }
}

/// Las columnas del tema que guarda un `ThemeContent`, con el nombre de su columna (D-189, `datos.md`).
pub(super) fn columnas(contenido: &ThemeContent) -> Vec<(&'static str, Value)> {
    vec![
        ("template_id", Value::from(contenido.template_id.as_str())),
        (
            "background_source",
            Value::from(origen_a_texto(&contenido.background.source)),
        ),
        (
            "background_catalog_image_id",
            Value::from(contenido.background.catalog_image_id.clone()),
        ),
        (
            "background_uploaded_image_id",
            Value::from(
                contenido
                    .background
                    .uploaded_image_id
                    .as_ref()
                    .map(|id| id.0.clone()),
            ),
        ),
        (
            "color_primary",
            Value::from(contenido.colors.primary.0.to_uppercase()),
        ),
        (
            "color_secondary",
            Value::from(contenido.colors.secondary.0.to_uppercase()),
        ),
        (
            "color_text",
            Value::from(contenido.colors.text.0.to_uppercase()),
        ),
        ("palette_id", Value::from(contenido.palette_id.clone())),
        ("font_id", Value::from(contenido.font.id.as_str())),
        (
            "font_size",
            Value::from(tamano_a_texto(&contenido.font.size)),
        ),
        // MG-06 (S13): forma y sombra de los widgets, Oscurecer y Desenfocar.
        (
            "widget_shape",
            Value::from(forma_a_texto(&contenido.widget_shape)),
        ),
        ("widget_shadow", Value::from(contenido.widget_shadow)),
        ("background_dim", Value::from(contenido.background_dim)),
        (
            "background_blur_px",
            Value::from(contenido.background_blur_px),
        ),
    ]
}

/// Enlaza un valor de [`columnas`] con su tipo: texto o nulo, número, y booleano como 0 o 1 (las columnas de la
/// 0013 en SQLite). Antes de MG-06 todas eran texto.
pub(super) fn enlazar<'q>(
    consulta: sqlx::query::Query<'q, sqlx::Sqlite, sqlx::sqlite::SqliteArguments<'q>>,
    valor: &Value,
) -> sqlx::query::Query<'q, sqlx::Sqlite, sqlx::sqlite::SqliteArguments<'q>> {
    match valor {
        Value::Bool(b) => consulta.bind(i64::from(*b)),
        Value::Number(n) => consulta.bind(n.as_i64()),
        _ => consulta.bind(valor.as_str().map(str::to_string)),
    }
}

impl ServicioDePersonalizacion {
    /// Guarda el borrador en su tema; el escritorio, la copia aplicada y la aplicación no cambian (ET02, ET03,
    /// ET05). Sin cambios responde `draft.no_changes` (CA03). El tema inicial virtual se crea al guardar.
    pub async fn guardar_borrador(
        &self,
        base: &BaseLocal,
        user_id: &str,
        ahora_ms: i64,
    ) -> Result<ConMensaje<ThemeDraftSaveResult>, AppError> {
        self.abrir_borrador(base, user_id, None).await?;
        let borrador = self.con_borrador(|b| b.clone()).ok_or_else(inesperado)?;
        // RD-86: sin el tema, el `UPDATE` no cambiaría nada y «Guardar» diría que guardó.
        Self::comprobar_que_existe(base, user_id, &borrador.theme_id).await?;
        if !borrador.dirty() {
            return Err(error(
                ErrorCode::DraftNoChanges,
                messages::SIN_CAMBIOS_PARA_GUARDAR,
                None,
            ));
        }
        validar_colores(&borrador.contenido)?;
        // HE-02-HU11-ET06 (CA06): el tema en edición no puede quedar igual a otro tema del usuario; los cambios
        // siguen en la vista previa.
        if let Some(otro) = tema_con_el_mismo_contenido(
            base,
            user_id,
            &borrador.contenido,
            Some(&borrador.theme_id),
        )
        .await?
        {
            return Err(error(
                ErrorCode::ThemeContentDuplicate,
                &messages::con_nombre_del_tema(messages::TEMA_CON_LAS_MISMAS_PROPIEDADES, &otro),
                None,
            ));
        }
        let id = self
            .escribir_en_el_tema(base, user_id, ahora_ms, &borrador)
            .await?;

        let es_aplicado = Self::aplicado(base, user_id)
            .await?
            .is_some_and(|(aplicado, _)| aplicado == id);
        let mensaje = if es_aplicado {
            messages::CAMBIOS_GUARDADOS_EN_EL_TEMA_APLICADO.to_string()
        } else {
            messages::cambios_guardados_en_el_tema(&borrador.name)
        };
        Ok(ConMensaje {
            valor: ThemeDraftSaveResult {
                theme_id: Uuid(id),
                is_applied: es_aplicado,
            },
            mensaje: resultado("theme_draft_save", &mensaje),
        })
    }

    /// Escribe el borrador en su tema y lo encola en `pending_change`; el tema inicial virtual se crea con un
    /// `id` nuevo. El borrador queda sin cambios sin guardar. Devuelve el `id` del tema. Lo usan «Guardar»
    /// (HE-02-HU11) y «Guardar y aplicar» (HE-02-HU12-CA03).
    pub(super) async fn escribir_en_el_tema(
        &self,
        base: &BaseLocal,
        user_id: &str,
        ahora_ms: i64,
        borrador: &Borrador,
    ) -> Result<String, AppError> {
        datos_descargados(base, user_id, &borrador.contenido).await?;
        let pool = base.pool().await.map_err(de_sqlx)?;
        let ahora = instante(ahora_ms).0;
        let es_nuevo = borrador.theme_id == TEMA_INICIAL_VIRTUAL;
        let id = if es_nuevo {
            uuid::Uuid::new_v4().to_string()
        } else {
            borrador.theme_id.clone()
        };
        let nuevas = columnas(&borrador.contenido);
        let viejas = columnas(&borrador.guardado);
        let cambiadas: Vec<(&'static str, Value)> = if es_nuevo {
            nuevas
        } else {
            nuevas
                .into_iter()
                .zip(viejas)
                .filter(|(n, v)| n.1 != v.1)
                .map(|(n, _)| n)
                .collect()
        };
        let mut valores = cambiadas.clone();
        valores.push(("last_modified_at", Value::from(ahora.as_str())));
        let mut con_nombre = valores.clone();
        if es_nuevo {
            con_nombre.push(("name", Value::from(borrador.name.as_str())));
        }
        let (fields, mods) = campos(
            &con_nombre
                .iter()
                .map(|(c, v)| (*c, v.clone()))
                .collect::<Vec<_>>(),
            &ahora,
        );

        let mut tx = pool.begin().await.map_err(de_sqlx)?;
        if es_nuevo {
            let mut columnas_sql = vec!["id", "user_id", "created_at", "field_mods", "name"];
            columnas_sql.extend(valores.iter().map(|(c, _)| *c));
            let marcas = vec!["?"; columnas_sql.len()].join(", ");
            let sql = format!(
                "INSERT INTO theme ({}) VALUES ({marcas})",
                columnas_sql.join(", ")
            );
            let mut consulta = sqlx::query(&sql)
                .bind(&id)
                .bind(user_id)
                .bind(&ahora)
                .bind(mods.to_string())
                .bind(&borrador.name);
            for (_, valor) in &valores {
                consulta = enlazar(consulta, valor);
            }
            consulta.execute(&mut *tx).await.map_err(de_sqlx)?;
        } else {
            let asignaciones = valores
                .iter()
                .map(|(c, _)| format!("{c} = ?"))
                .collect::<Vec<_>>()
                .join(", ");
            let sql = format!(
                "UPDATE theme SET {asignaciones}, field_mods = json_patch(field_mods, ?) WHERE id = ? AND user_id = ?"
            );
            let mut consulta = sqlx::query(&sql);
            for (_, valor) in &valores {
                consulta = enlazar(consulta, valor);
            }
            consulta
                .bind(mods.to_string())
                .bind(&id)
                .bind(user_id)
                .execute(&mut *tx)
                .await
                .map_err(de_sqlx)?;
        }
        encolar_cambio(&mut tx, "theme", &id, "upsert", &fields, &ahora)
            .await
            .map_err(de_sqlx)?;
        tx.commit().await.map_err(de_sqlx)?;

        self.con_borrador(|b| {
            if let Some(actual) = b {
                actual.theme_id.clone_from(&id);
                actual.guardado = actual.contenido.clone();
                // Lo que se había aplicado sin guardar ya está en el tema (HE-02-HU12-ET04).
                actual.aplicado_sin_guardar = false;
            }
        });
        Ok(id)
    }
}

/// El tema y la copia aplicada referencian el perfil, la plantilla y la fuente (claves foráneas). Antes de la
/// primera descarga (`sync_pull`, `catalog_pull`) pueden faltar en la base local: en vez del error genérico se
/// responde `service.unavailable`. DUDA: HE-02-HU12 ningún CA define el mensaje. Valor usado: «No pudimos
/// completar la operación. Intenta de nuevo más tarde.» (RT-04-CA13).
pub(super) async fn datos_descargados(
    base: &BaseLocal,
    user_id: &str,
    contenido: &ThemeContent,
) -> Result<(), AppError> {
    let pool = base.pool().await.map_err(de_sqlx)?;
    let presentes: i64 = sqlx::query_scalar(
        "SELECT (SELECT COUNT(*) FROM profile WHERE user_id = ?)          + (SELECT COUNT(*) FROM catalog_template WHERE id = ?)          + (SELECT COUNT(*) FROM catalog_font WHERE id = ?)",
    )
    .bind(user_id)
    .bind(&contenido.template_id)
    .bind(&contenido.font.id)
    .fetch_one(pool)
    .await
    .map_err(de_sqlx)?;
    if presentes < 3 {
        return Err(error(
            ErrorCode::ServiceUnavailable,
            messages::SERVICIO_NO_DISPONIBLE,
            None,
        ));
    }
    Ok(())
}

/// Los tres colores del tema son obligatorios (`color.required`, HE-02-HU05).
/// HE-03-HU02-ET13, HE-02-HU11-ET06: el nombre de otro tema del usuario con la misma plantilla, imagen de fondo,
/// colores del tema, paleta, tipografía y tamaño del texto; los widgets no cuentan. `excepto` es el propio tema.
pub(super) async fn tema_con_el_mismo_contenido(
    base: &BaseLocal,
    user_id: &str,
    contenido: &ThemeContent,
    excepto: Option<&str>,
) -> Result<Option<String>, AppError> {
    let pool = base.pool().await.map_err(de_sqlx)?;
    let filas = sqlx::query(&format!(
        "SELECT id, name, palette_id, {COLUMNAS_DEL_TEMA} FROM theme WHERE user_id = ? ORDER BY name"
    ))
    .bind(user_id)
    .fetch_all(pool)
    .await
    .map_err(de_sqlx)?;
    for fila in &filas {
        let id: String = fila.try_get("id").map_err(de_sqlx)?;
        if excepto == Some(id.as_str()) {
            continue;
        }
        if contenido_de_fila(fila).map_err(de_sqlx)? == *contenido {
            return Ok(Some(fila.try_get("name").map_err(de_sqlx)?));
        }
    }
    Ok(None)
}

pub(super) fn validar_colores(contenido: &ThemeContent) -> Result<(), AppError> {
    for (campo, color) in [
        ("colors.primary", &contenido.colors.primary),
        ("colors.secondary", &contenido.colors.secondary),
        ("colors.text", &contenido.colors.text),
    ] {
        if color.0.trim().is_empty() {
            return Err(error(
                ErrorCode::ColorRequired,
                messages::CAMPO_OBLIGATORIO,
                Some(campo),
            ));
        }
    }
    Ok(())
}
