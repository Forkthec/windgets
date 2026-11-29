//! Pruebas del Núcleo de MG-06 (docs/implementacion/COLA.md; SPEC_Personalizacion_y_widgets.md PW-13, S13): el
//! borrador del tema acepta la forma y la sombra de los widgets, Oscurecer y Desenfocar; un valor fuera de su lista
//! responde su código, y el tema los guarda. También la ruta R19 (ERRORES_Y_PRUEBAS.md): sin borrador o con un tipo
//! de widget que no se configura, un código propio y no el genérico. Y MG-07r: aplicar el tema copia esas cuatro
//! columnas a `applied_theme`.

use super::pruebas_de_widgets::con_widgets_por_defecto;
use super::pruebas_del_tema_en_edicion::{MI_TEMA, OTRO_TEMA, con_temas};
use super::*;
use crate::servicio_del_planificador::pruebas::{USUARIO, bloquear};
use crate::tipos::ApplyMode;

const AHORA_MS: i64 = 1_793_600_000_000;

fn parche() -> ThemeDraftPatch {
    ThemeDraftPatch {
        template_id: None,
        background: None,
        colors: None,
        palette_id: None,
        font_id: None,
        font_size: None,
        widget_shape: None,
        widget_shadow: None,
        background_dim: None,
        background_blur_px: None,
    }
}

fn actualizar(
    base: &BaseLocal,
    servicio: &ServicioDePersonalizacion,
    p: ThemeDraftPatch,
) -> Result<ThemeDraftView, AppError> {
    bloquear(servicio.actualizar_borrador(base, USUARIO, &p))
}

#[test]
fn mg_06_valores_iniciales() {
    // Sin elegir: esquinas suaves, sin sombra, sin oscurecer ni desenfocar (valores por defecto de la 0013).
    let (base, servicio) = con_temas();
    let vista = bloquear(servicio.abrir_borrador(&base, USUARIO, None)).unwrap();
    assert_eq!(vista.content.widget_shape, WidgetShape::Suaves);
    assert!(!vista.content.widget_shadow);
    assert_eq!(vista.content.background_dim, 0);
    assert_eq!(vista.content.background_blur_px, 0);
    assert!(!vista.dirty);
}

#[test]
fn mg_06_cada_campo_cambia_la_vista_previa() {
    // Cada campo se guarda en el borrador con un solo `theme_draft_update` y deja «Cambios sin guardar».
    let (base, servicio) = con_temas();
    let vista = actualizar(
        &base,
        &servicio,
        ThemeDraftPatch {
            widget_shape: Some("redondas".into()),
            ..parche()
        },
    )
    .unwrap();
    assert_eq!(vista.content.widget_shape, WidgetShape::Redondas);
    assert!(vista.dirty);
    let vista = actualizar(
        &base,
        &servicio,
        ThemeDraftPatch {
            widget_shadow: Some(true),
            background_dim: Some(45),
            background_blur_px: Some(4),
            ..parche()
        },
    )
    .unwrap();
    // Lo anterior sigue.
    assert_eq!(vista.content.widget_shape, WidgetShape::Redondas);
    assert!(vista.content.widget_shadow);
    assert_eq!(vista.content.background_dim, 45);
    assert_eq!(vista.content.background_blur_px, 4);
}

#[test]
fn mg_06_cada_valor_fuera_de_la_lista_responde_su_codigo() {
    // PW-13 parte 8: un caso por código; el borrador no cambia.
    let (base, servicio) = con_temas();
    for (p, codigo, mensaje, campo) in [
        (
            ThemeDraftPatch {
                widget_shape: Some("ovaladas".into()),
                ..parche()
            },
            ErrorCode::WidgetShapeInvalid,
            "Elige una forma de la lista.",
            "widget_shape",
        ),
        (
            ThemeDraftPatch {
                background_dim: Some(20),
                ..parche()
            },
            ErrorCode::BackgroundDimInvalid,
            "Elige un nivel de oscurecimiento de la lista.",
            "background_dim",
        ),
        (
            ThemeDraftPatch {
                background_blur_px: Some(3),
                ..parche()
            },
            ErrorCode::BackgroundBlurInvalid,
            "Elige un nivel de desenfoque de la lista.",
            "background_blur_px",
        ),
    ] {
        let e = actualizar(&base, &servicio, p).unwrap_err();
        assert_eq!(e.code, codigo);
        assert_eq!(e.message, mensaje);
        assert_eq!(e.field.as_deref(), Some(campo));
    }
    // Un pedido con un valor bueno y otro malo tampoco cambia nada.
    let e = actualizar(
        &base,
        &servicio,
        ThemeDraftPatch {
            widget_shape: Some("rectas".into()),
            background_dim: Some(100),
            ..parche()
        },
    )
    .unwrap_err();
    assert_eq!(e.code, ErrorCode::BackgroundDimInvalid);
    let vista = bloquear(servicio.abrir_borrador(&base, USUARIO, None)).unwrap();
    assert_eq!(vista.content.widget_shape, WidgetShape::Suaves);
    assert!(!vista.dirty);
}

#[test]
fn mg_06_todos_los_valores_de_la_lista_se_aceptan() {
    let (base, servicio) = con_temas();
    for forma in ["rectas", "suaves", "redondas"] {
        actualizar(
            &base,
            &servicio,
            ThemeDraftPatch {
                widget_shape: Some(forma.into()),
                ..parche()
            },
        )
        .unwrap();
    }
    for nivel in [0, 15, 30, 45, 60] {
        let v = actualizar(
            &base,
            &servicio,
            ThemeDraftPatch {
                background_dim: Some(nivel),
                ..parche()
            },
        )
        .unwrap();
        assert_eq!(v.content.background_dim, nivel);
    }
    for px in [0, 2, 4] {
        let v = actualizar(
            &base,
            &servicio,
            ThemeDraftPatch {
                background_blur_px: Some(px),
                ..parche()
            },
        )
        .unwrap();
        assert_eq!(v.content.background_blur_px, px);
    }
}

#[test]
fn mg_06_guardar_escribe_las_columnas_del_tema_y_las_encola() {
    // Un solo guardado por tema (S13): las cuatro columnas de la 0013 en `theme`, con su tipo, y en el cambio
    // pendiente para sincronizar. Al volver a abrir, el borrador las trae.
    let (base, servicio) = con_temas();
    actualizar(
        &base,
        &servicio,
        ThemeDraftPatch {
            widget_shape: Some("rectas".into()),
            widget_shadow: Some(true),
            background_dim: Some(30),
            background_blur_px: Some(2),
            ..parche()
        },
    )
    .unwrap();
    bloquear(servicio.guardar_borrador(&base, USUARIO, AHORA_MS)).unwrap();
    let (forma, sombra, oscurecer, desenfocar): (String, i64, i64, i64) = bloquear(async {
        sqlx::query_as(
            "SELECT widget_shape, widget_shadow, background_dim, background_blur_px FROM theme WHERE id = ?",
        )
        .bind(MI_TEMA)
        .fetch_one(base.pool().await.unwrap())
        .await
        .unwrap()
    });
    assert_eq!(
        (forma.as_str(), sombra, oscurecer, desenfocar),
        ("rectas", 1, 30, 2)
    );
    let campos: String = bloquear(async {
        sqlx::query_scalar(
            "SELECT fields FROM pending_change WHERE entity_kind = 'theme' AND entity_id = ?",
        )
        .bind(MI_TEMA)
        .fetch_one(base.pool().await.unwrap())
        .await
        .unwrap()
    });
    let campos: serde_json::Value = serde_json::from_str(&campos).unwrap();
    assert_eq!(campos["widget_shape"]["value"], "rectas");
    assert_eq!(campos["widget_shadow"]["value"], true);
    assert_eq!(campos["background_dim"]["value"], 30);
    assert_eq!(campos["background_blur_px"]["value"], 2);

    let otro = ServicioDePersonalizacion::nuevo();
    let vista = bloquear(otro.abrir_borrador(&base, USUARIO, Some(MI_TEMA))).unwrap();
    assert_eq!(vista.content.widget_shape, WidgetShape::Rectas);
    assert!(vista.content.widget_shadow);
    assert_eq!(vista.content.background_dim, 30);
    assert_eq!(vista.content.background_blur_px, 2);
    assert!(!vista.dirty);
}

/// Forma, sombra, Oscurecer y Desenfocar de una fila de `theme` o de `applied_theme`.
fn columnas_de_apariencia(base: &BaseLocal, tabla: &str, id: &str) -> (String, i64, i64, i64) {
    bloquear(async {
        sqlx::query_as(&format!(
            "SELECT widget_shape, widget_shadow, background_dim, background_blur_px FROM {tabla} WHERE id = ?"
        ))
        .bind(id)
        .fetch_one(base.pool().await.unwrap())
        .await
        .unwrap()
    })
}

fn de_fabrica() -> (String, i64, i64, i64) {
    ("suaves".to_string(), 0, 0, 0)
}

fn elegida() -> (String, i64, i64, i64) {
    ("redondas".to_string(), 1, 45, 4)
}

fn parche_elegido() -> ThemeDraftPatch {
    ThemeDraftPatch {
        widget_shape: Some("redondas".into()),
        widget_shadow: Some(true),
        background_dim: Some(45),
        background_blur_px: Some(4),
        ..parche()
    }
}

#[test]
fn mg_07r_aplicar_un_tema_copia_forma_sombra_oscurecer_y_desenfocar() {
    // PW-13 parte 10: `theme_apply` lleva a `applied_theme` las cuatro columnas guardadas en el tema. Un tema que
    // solo difiere en ellas tiene cambios sin aplicar, y la copia se encola para sincronizar.
    let (base, servicio) = con_temas();
    actualizar(&base, &servicio, parche_elegido()).unwrap();
    bloquear(servicio.guardar_borrador(&base, USUARIO, AHORA_MS)).unwrap();
    // Guardar no toca la copia aplicada.
    assert_eq!(
        columnas_de_apariencia(&base, "applied_theme", USUARIO),
        de_fabrica()
    );
    let temas = bloquear(servicio.temas(&base, USUARIO)).unwrap();
    assert!(
        temas
            .iter()
            .any(|t| t.id.0 == MI_TEMA && t.has_unapplied_changes)
    );

    bloquear(servicio.aplicar_tema(&base, USUARIO, MI_TEMA, false, AHORA_MS)).unwrap();

    assert_eq!(
        columnas_de_apariencia(&base, "applied_theme", USUARIO),
        elegida()
    );
    let escritorio = bloquear(servicio.tema_aplicado(&base, USUARIO)).unwrap();
    assert_eq!(escritorio.content.widget_shape, WidgetShape::Redondas);
    assert!(escritorio.content.widget_shadow);
    assert_eq!(escritorio.content.background_dim, 45);
    assert_eq!(escritorio.content.background_blur_px, 4);
    let temas = bloquear(servicio.temas(&base, USUARIO)).unwrap();
    assert!(temas.iter().all(|t| !t.has_unapplied_changes));
    let campos: String = bloquear(async {
        sqlx::query_scalar(
            "SELECT fields FROM pending_change WHERE entity_kind = 'applied_theme' AND entity_id = ?",
        )
        .bind(USUARIO)
        .fetch_one(base.pool().await.unwrap())
        .await
        .unwrap()
    });
    let campos: serde_json::Value = serde_json::from_str(&campos).unwrap();
    assert_eq!(campos["widget_shape"]["value"], "redondas");
    assert_eq!(campos["widget_shadow"]["value"], true);
    assert_eq!(campos["background_dim"]["value"], 45);
    assert_eq!(campos["background_blur_px"]["value"], 4);

    // Con la copia al día, aplicar otra vez responde «Este tema ya está aplicado.».
    let e = bloquear(servicio.aplicar_tema(&base, USUARIO, MI_TEMA, false, AHORA_MS))
        .err()
        .unwrap();
    assert_eq!(e.code, ErrorCode::ThemeAlreadyApplied);

    // Aplicar otro tema reemplaza las cuatro columnas por las suyas.
    bloquear(servicio.aplicar_tema(&base, USUARIO, OTRO_TEMA, false, AHORA_MS)).unwrap();
    assert_eq!(
        columnas_de_apariencia(&base, "applied_theme", USUARIO),
        de_fabrica()
    );
}

#[test]
fn mg_07r_aplicar_sin_guardar_lleva_la_vista_previa_y_deja_el_tema_como_estaba() {
    let (base, servicio) = con_temas();
    actualizar(&base, &servicio, parche_elegido()).unwrap();
    bloquear(servicio.aplicar_borrador(&base, USUARIO, &ApplyMode::ApplyWithoutSaving, AHORA_MS))
        .unwrap();
    assert_eq!(
        columnas_de_apariencia(&base, "applied_theme", USUARIO),
        elegida()
    );
    assert_eq!(
        columnas_de_apariencia(&base, "theme", MI_TEMA),
        de_fabrica()
    );
}

#[test]
fn mg_06_r19_sin_borrador_responde_su_codigo() {
    // R19: sin borrador ya no es el genérico.
    let e = sin_borrador();
    assert_eq!(e.code, ErrorCode::DraftNotOpen);
    assert!(!e.message.is_empty());
    assert_ne!(e.code, ErrorCode::InternalUnexpected);
}

#[test]
fn mg_06_r19_configurar_un_widget_que_no_se_configura_responde_su_codigo() {
    // R19 (`agregar.rs`): solo Clima y Texto tienen «Configurar»; el Reloj responde su código y no el genérico.
    let (base, servicio) = con_widgets_por_defecto();
    let reloj: String = bloquear(async {
        sqlx::query_scalar("SELECT id FROM widget WHERE user_id = ? AND type = 'clock'")
            .bind(USUARIO)
            .fetch_one(base.pool().await.unwrap())
            .await
            .unwrap()
    });
    let e = bloquear(servicio.configurar_widget(
        &base,
        USUARIO,
        &reloj,
        super::agregar::Configuracion::Texto("hola"),
        AHORA_MS,
    ))
    .unwrap_err();
    assert_eq!(e.code, ErrorCode::WidgetNotConfigurable);
    assert!(!e.message.is_empty());
}
