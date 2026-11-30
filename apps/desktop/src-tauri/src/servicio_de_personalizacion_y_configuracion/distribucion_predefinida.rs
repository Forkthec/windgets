//! Distribuciones predefinidas de los cuatro widgets por defecto (PW-13): «Original», «Reloj a la derecha» y
//! «Kanban centrado». Las tres ocupan el mismo rectángulo que la distribución de la semilla, así que no pisan los
//! widgets agregados que estén fuera de él.
//!
//! Decisión delegada (docs/DUDAS.md): las medidas de las dos nuevas no están en los documentos; la distribución se
//! guarda al elegirla en el tema aplicado.

use super::agregar::REFERENCIA;
use super::reparacion::POR_DEFECTO;
use super::widgets::sin_tema_aplicado;
use super::*;
use crate::repositorios_y_archivos_locales::encolar_cambio;
use crate::servicio_de_sesion::instante;
use crate::servicio_del_planificador::campos;
use serde_json::Value;

pub(super) type Posiciones = [(&'static str, i64, i64, i64, i64); 4];

pub(super) fn posiciones(nombre: &str) -> Option<Posiciones> {
    match nombre {
        "original" => Some(POR_DEFECTO),
        "reloj-derecha" => Some([
            ("clock", 1080, 40, 320, 160),
            ("calendar", 1080, 220, 320, 340),
            ("daily_tasks", 40, 40, 360, 520),
            ("kanban", 420, 40, 640, 520),
        ]),
        "kanban-centrado" => Some([
            ("clock", 40, 40, 320, 160),
            ("calendar", 40, 220, 320, 340),
            ("daily_tasks", 1040, 40, 360, 520),
            ("kanban", 380, 40, 640, 520),
        ]),
        _ => None,
    }
}

impl ServicioDePersonalizacion {
    /// IPC-LAY-07 `layout_preset_apply` (PW-13): mueve los cuatro widgets por defecto del tema aplicado a la
    /// distribución elegida y devuelve sus identificadores.
    pub async fn aplicar_distribucion(
        &self,
        base: &BaseLocal,
        user_id: &str,
        nombre: &str,
        ahora_ms: i64,
    ) -> Result<Vec<String>, AppError> {
        let nuevas = posiciones(nombre).ok_or_else(|| {
            error(
                ErrorCode::LayoutPresetInvalid,
                messages::DISTRIBUCION_NO_VALIDA,
                Some("preset"),
            )
        })?;
        let tema = Self::id_del_tema_aplicado(base, user_id)
            .await?
            .ok_or_else(sin_tema_aplicado)?;
        let pool = base.pool().await.map_err(de_sqlx)?;
        let ahora = instante(ahora_ms).0;
        let (ancho_ref, alto_ref) = REFERENCIA;
        let mut movidos = Vec::new();
        let mut tx = pool.begin().await.map_err(de_sqlx)?;
        for (tipo, x, y, ancho, alto) in nuevas {
            let fila: Option<(String, String)> = sqlx::query_as(
                "SELECT w.id, w.widget_id FROM theme_widget w JOIN widget d ON d.id = w.widget_id \
                 WHERE w.user_id = ? AND w.theme_id = ? AND d.type = ?",
            )
            .bind(user_id)
            .bind(&tema)
            .bind(tipo)
            .fetch_optional(&mut *tx)
            .await
            .map_err(de_sqlx)?;
            let Some((id, widget)) = fila else { continue };
            let valores = [
                ("x", x),
                ("y", y),
                ("width", ancho),
                ("height", alto),
                ("ref_width", ancho_ref),
                ("ref_height", alto_ref),
            ];
            let como_json: Vec<(&str, Value)> =
                valores.iter().map(|(c, v)| (*c, Value::from(*v))).collect();
            let (fields, mods) = campos(&como_json, &ahora);
            sqlx::query(
                "UPDATE theme_widget SET x = ?, y = ?, width = ?, height = ?, ref_width = ?, ref_height = ?, \
                 field_mods = json_patch(field_mods, ?) WHERE id = ? AND user_id = ?",
            )
            .bind(x)
            .bind(y)
            .bind(ancho)
            .bind(alto)
            .bind(ancho_ref)
            .bind(alto_ref)
            .bind(mods.to_string())
            .bind(&id)
            .bind(user_id)
            .execute(&mut *tx)
            .await
            .map_err(de_sqlx)?;
            encolar_cambio(&mut tx, "theme_widget", &id, "upsert", &fields, &ahora)
                .await
                .map_err(de_sqlx)?;
            movidos.push(widget);
        }
        tx.commit().await.map_err(de_sqlx)?;
        Ok(movidos)
    }
}

#[cfg(test)]
mod pruebas {
    use super::*;

    fn se_cruzan(a: (i64, i64, i64, i64), b: (i64, i64, i64, i64)) -> bool {
        a.0 < b.0 + b.2 && b.0 < a.0 + a.2 && a.1 < b.1 + b.3 && b.1 < a.1 + a.3
    }

    #[test]
    fn pw13_ninguna_distribucion_encima_widgets_ni_sale_del_rectangulo_original() {
        for nombre in ["original", "reloj-derecha", "kanban-centrado"] {
            let p = posiciones(nombre).unwrap();
            for (i, a) in p.iter().enumerate() {
                assert!(
                    a.1 >= 40 && a.2 >= 40 && a.1 + a.3 <= 1400 && a.2 + a.4 <= 560,
                    "{nombre}"
                );
                for b in &p[i + 1..] {
                    assert!(
                        !se_cruzan((a.1, a.2, a.3, a.4), (b.1, b.2, b.3, b.4)),
                        "{nombre}: {} y {}",
                        a.0,
                        b.0
                    );
                }
            }
        }
        assert_eq!(posiciones("otra"), None);
    }
}
