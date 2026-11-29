//! Las preferencias de la cuenta (IPC-DESK-12 `preference_get`, IPC-DESK-13 `preference_set`): la vista de las
//! tarjetas del tablero Kanban (HE-09-HU07) y la densidad de la aplicación (CF-02, MG-05). Se guardan en
//! `user_preference` y se sincronizan, así se conservan al volver a abrir la aplicación (HE-09-HU07-ET05, CA-D3).
//! Cada campo se guarda solo: guardar uno no pisa el otro (CA-D4).

use super::*;
use crate::tipos::{Preference, PreferenceAppDensity, PreferenceBoardCardView, PreferenceUpdate};

fn texto(vista: &PreferenceBoardCardView) -> &'static str {
    match vista {
        PreferenceBoardCardView::Compact => "compact",
        PreferenceBoardCardView::Expanded => "expanded",
    }
}

fn texto_de_densidad(densidad: &PreferenceAppDensity) -> &'static str {
    match densidad {
        PreferenceAppDensity::Compact => "compact",
        PreferenceAppDensity::Comfortable => "comfortable",
    }
}

impl<C: Calendario> ServicioDelPlanificador<C> {
    /// La vista y la densidad elegidas; las compactas si nunca se eligieron (HE-09-HU07-ET02, CA-D1).
    pub async fn preferencias(&self, user_id: &str) -> Result<Preference, AppError> {
        let pool = self.base.pool().await.map_err(de_sqlx)?;
        let fila: Option<(String, String)> = sqlx::query_as(
            "SELECT board_card_view, app_density FROM user_preference WHERE user_id = ?",
        )
        .bind(user_id)
        .fetch_optional(pool)
        .await
        .map_err(de_sqlx)?;
        let (vista, densidad) = fila.unzip();
        Ok(Preference {
            board_card_view: if vista.as_deref() == Some("expanded") {
                PreferenceBoardCardView::Expanded
            } else {
                PreferenceBoardCardView::Compact
            },
            app_density: if densidad.as_deref() == Some("comfortable") {
                PreferenceAppDensity::Comfortable
            } else {
                PreferenceAppDensity::Compact
            },
        })
    }

    /// Guarda la vista elegida y la encola para sincronizar (HE-09-HU07-ET05).
    pub async fn guardar_vista(
        &self,
        user_id: &str,
        vista: &PreferenceBoardCardView,
    ) -> Result<(), AppError> {
        self.guardar_preferencias(
            user_id,
            &PreferenceUpdate {
                board_card_view: Some(vista.clone()),
                app_density: None,
            },
        )
        .await
        .map(|_| ())
    }

    /// Guarda solo los campos que llegan, los encola para sincronizar y devuelve las preferencias resultantes
    /// (MG-05, CA-D4). Sin ningún campo no escribe nada.
    pub async fn guardar_preferencias(
        &self,
        user_id: &str,
        cambios: &PreferenceUpdate,
    ) -> Result<Preference, AppError> {
        let mut valores: Vec<(&str, &'static str)> = Vec::new();
        if let Some(vista) = &cambios.board_card_view {
            valores.push(("board_card_view", texto(vista)));
        }
        if let Some(densidad) = &cambios.app_density {
            valores.push(("app_density", texto_de_densidad(densidad)));
        }
        if valores.is_empty() {
            return self.preferencias(user_id).await;
        }
        let pool = self.base.pool().await.map_err(de_sqlx)?;
        let ahora = instante(self.calendario.ahora_ms()).0;
        let lista: Vec<(&str, Value)> =
            valores.iter().map(|(c, v)| (*c, Value::from(*v))).collect();
        let (fields, mods) = campos(&lista, &ahora);
        let mut tx = pool.begin().await.map_err(de_sqlx)?;
        let existe: i64 =
            sqlx::query_scalar("SELECT COUNT(*) FROM user_preference WHERE user_id = ?")
                .bind(user_id)
                .fetch_one(&mut *tx)
                .await
                .map_err(de_sqlx)?;
        // Los nombres de columna salen de la lista fija de arriba, nunca del pedido.
        let columnas: Vec<&str> = valores.iter().map(|(c, _)| *c).collect();
        if existe == 0 {
            let sql = format!(
                "INSERT INTO user_preference (id, user_id, created_at, field_mods, {}) VALUES (?, ?, ?, ?{})",
                columnas.join(", "),
                ", ?".repeat(columnas.len())
            );
            let mut consulta = sqlx::query(&sql)
                .bind(user_id)
                .bind(user_id)
                .bind(&ahora)
                .bind(mods.to_string());
            for (_, valor) in &valores {
                consulta = consulta.bind(*valor);
            }
            consulta.execute(&mut *tx).await.map_err(de_sqlx)?;
        } else {
            let asignaciones: Vec<String> = columnas.iter().map(|c| format!("{c} = ?")).collect();
            let sql = format!(
                "UPDATE user_preference SET {}, field_mods = json_patch(field_mods, ?) WHERE user_id = ?",
                asignaciones.join(", ")
            );
            let mut consulta = sqlx::query(&sql);
            for (_, valor) in &valores {
                consulta = consulta.bind(*valor);
            }
            consulta
                .bind(mods.to_string())
                .bind(user_id)
                .execute(&mut *tx)
                .await
                .map_err(de_sqlx)?;
        }
        encolar_cambio(
            &mut tx,
            "user_preference",
            user_id,
            "upsert",
            &fields,
            &ahora,
        )
        .await
        .map_err(de_sqlx)?;
        tx.commit().await.map_err(de_sqlx)?;
        self.preferencias(user_id).await
    }
}
