//! Pruebas del Núcleo de HE-04-HU07 (agregar el widget Imagen estática). La vista tiene las suyas en
//! Widgets.test.tsx y en ImagenEstatica.test.tsx.

use super::pruebas_de_imagenes::{archivo, carpeta, jpeg, png};
use super::pruebas_de_widgets::{con_widgets_por_defecto, lista};
use super::pruebas_del_tema_en_edicion::T;
use super::*;
use crate::servicio_del_planificador::pruebas::{USUARIO, bloquear};
use crate::tipos::{ImageRef, ImageSource, ImportPurpose, WidgetConfig};

const AHORA_MS: i64 = 1_794_657_600_000;

fn con_catalogo() -> (BaseLocal, ServicioDePersonalizacion) {
    let (base, servicio) = con_widgets_por_defecto();
    bloquear(async {
        sqlx::query(
            "INSERT INTO catalog_image (id, name, storage_path, thumbnail_path, width, height, sort_order, fetched_at) \
             VALUES ('mar', 'Mar', 'i/mar.jpg', 'i/mar-t.jpg', 1920, 1080, 1, ?)",
        )
        .bind(T)
        .execute(base.pool().await.unwrap())
        .await
        .unwrap();
    });
    (base, servicio)
}

fn importar(
    servicio: &ServicioDePersonalizacion,
    base: &BaseLocal,
    nombre: &str,
    contenido: &[u8],
) -> Result<crate::tipos::ImageImportResult, AppError> {
    let dir = carpeta();
    let ruta = archivo(&dir, nombre, contenido);
    bloquear(servicio.importar_imagen(
        base,
        USUARIO,
        &ruta,
        &ImportPurpose::StaticImage,
        &dir.join("files"),
        AHORA_MS,
    ))
}

fn rectangulo(base: &BaseLocal, widget_id: &str) -> (i64, i64, i64, i64) {
    bloquear(async {
        sqlx::query_as("SELECT x, y, width, height FROM theme_widget WHERE widget_id = ?")
            .bind(widget_id)
            .fetch_one(base.pool().await.unwrap())
            .await
            .unwrap()
    })
}

#[test]
fn ca_he_04_hu07_ca01() {
    // HE-04-HU07-CA01 · Con una imagen propia JPG: agrega y activa el widget de 320 × 180 en la primera posición
    // libre (ET02, ET06).
    let (base, servicio) = con_catalogo();
    let subida = importar(&servicio, &base, "foto.jpg", &jpeg()).unwrap();
    let imagen = ImageRef {
        source: ImageSource::Own,
        catalog_image_id: None,
        uploaded_image_id: Some(subida.uploaded_image_id.clone()),
    };
    let w = bloquear(servicio.agregar_imagen_estatica(&base, USUARIO, &imagen, AHORA_MS)).unwrap();
    assert!(w.is_active);
    assert_eq!(w.display_name, "Imagen estática");
    assert_eq!(
        w.config,
        WidgetConfig::StaticImageConfig(crate::tipos::StaticImageConfig {
            base_image_ref: imagen
        })
    );
    assert_eq!(rectangulo(&base, &w.widget_id.0), (1400, 0, 320, 180));
    assert!(
        lista(&base, &servicio)
            .iter()
            .any(|x| x.widget_id == w.widget_id)
    );
}

#[test]
fn ca_he_04_hu07_ca02() {
    // HE-04-HU07-CA02 · Con una imagen del catálogo de imágenes (ET03); una que no está en el catálogo no se agrega.
    let (base, servicio) = con_catalogo();
    let imagen = ImageRef {
        source: ImageSource::Catalog,
        catalog_image_id: Some("mar".into()),
        uploaded_image_id: None,
    };
    let w = bloquear(servicio.agregar_imagen_estatica(&base, USUARIO, &imagen, AHORA_MS)).unwrap();
    assert_eq!(
        w.config,
        WidgetConfig::StaticImageConfig(crate::tipos::StaticImageConfig {
            base_image_ref: imagen
        })
    );
    let otra = ImageRef {
        source: ImageSource::Catalog,
        catalog_image_id: Some("no-existe".into()),
        uploaded_image_id: None,
    };
    assert_eq!(
        bloquear(servicio.agregar_imagen_estatica(&base, USUARIO, &otra, AHORA_MS))
            .unwrap_err()
            .code,
        ErrorCode::ImageNotFound
    );
}

#[test]
fn ca_he_04_hu07_ca03() {
    // HE-04-HU07-CA03 · «mapa.gif»: formato no permitido, no se acepta.
    let (base, servicio) = con_catalogo();
    let e = importar(&servicio, &base, "mapa.gif", b"GIF89a").unwrap_err();
    assert_eq!(e.code, ErrorCode::ImageFormatNotAllowed);
    assert_eq!(
        e.message,
        "Formato no permitido. Selecciona imágenes JPG, JPEG o PNG."
    );
}

#[test]
fn ca_he_04_hu07_ca04() {
    // HE-04-HU07-CA04 · «foto.png» de 25 MB: supera el máximo de 20 MB, no se acepta.
    let (base, servicio) = con_catalogo();
    let mut grande = png(3, 2);
    grande.resize(25 * 1024 * 1024, 0);
    let e = importar(&servicio, &base, "foto.png", &grande).unwrap_err();
    assert_eq!(e.code, ErrorCode::ImageTooLarge);
    assert_eq!(e.message, "La imagen supera el tamaño máximo de 20 MB.");
}

// HE-04-HU08 · Agregar el widget Carrusel de imágenes.

fn del_catalogo() -> ImageRef {
    ImageRef {
        source: ImageSource::Catalog,
        catalog_image_id: Some("mar".into()),
        uploaded_image_id: None,
    }
}

fn propia(servicio: &ServicioDePersonalizacion, base: &BaseLocal) -> ImageRef {
    let subida = importar(servicio, base, "foto.jpg", &jpeg()).unwrap();
    ImageRef {
        source: ImageSource::Own,
        catalog_image_id: None,
        uploaded_image_id: Some(subida.uploaded_image_id),
    }
}

fn carrusel(
    servicio: &ServicioDePersonalizacion,
    base: &BaseLocal,
    imagenes: &[ImageRef],
    intervalo: Option<i64>,
) -> Result<crate::tipos::WidgetItem, AppError> {
    bloquear(servicio.agregar_carrusel(base, USUARIO, imagenes, intervalo, AHORA_MS))
}

#[test]
fn ca_he_04_hu08_ca01() {
    // HE-04-HU08-CA01 · 3 imágenes y el intervalo por defecto: 5 s (ET04), 480 × 270 en la primera posición libre
    // (ET08), activo.
    let (base, servicio) = con_catalogo();
    let imagenes = vec![del_catalogo(), del_catalogo(), del_catalogo()];
    let w = carrusel(&servicio, &base, &imagenes, None).unwrap();
    assert!(w.is_active);
    assert_eq!(
        w.config,
        WidgetConfig::CarouselConfig(crate::tipos::CarouselConfig {
            items: imagenes,
            interval_seconds: Some(5),
        })
    );
    assert_eq!(rectangulo(&base, &w.widget_id.0), (1400, 0, 480, 270));
}

#[test]
fn ca_he_04_hu08_ca02() {
    // HE-04-HU08-CA02 · 1 propia y 2 del catálogo, en el orden elegido (ET02).
    let (base, servicio) = con_catalogo();
    let imagenes = vec![del_catalogo(), propia(&servicio, &base), del_catalogo()];
    let w = carrusel(&servicio, &base, &imagenes, Some(5)).unwrap();
    let WidgetConfig::CarouselConfig(c) = w.config else {
        panic!("no es un carrusel")
    };
    assert_eq!(c.items, imagenes);
}

#[test]
fn ca_he_04_hu08_ca03() {
    // HE-04-HU08-CA03 · Con 1 imagen no se agrega (ET07).
    let (base, servicio) = con_catalogo();
    let e = carrusel(&servicio, &base, &[del_catalogo()], None).unwrap_err();
    assert_eq!(e.code, ErrorCode::CarouselTooFew);
    assert_eq!(
        e.message,
        "Selecciona al menos 2 imágenes para el carrusel."
    );
}

#[test]
fn ca_he_04_hu08_ca04() {
    // HE-04-HU08-CA04 · Máximo fijo de 10 imágenes (ET05, ET06); 10 sí.
    let (base, servicio) = con_catalogo();
    let e = carrusel(&servicio, &base, &vec![del_catalogo(); 11], None).unwrap_err();
    assert_eq!(e.code, ErrorCode::CarouselTooMany);
    assert_eq!(e.message, "Puedes agregar máximo 10 imágenes al carrusel.");
    assert!(carrusel(&servicio, &base, &vec![del_catalogo(); 10], None).is_ok());
}

#[test]
fn ca_he_04_hu08_ca05() {
    // HE-04-HU08-CA05 · «mapa.gif» no se acepta (ET03).
    let (base, servicio) = con_catalogo();
    let e = importar(&servicio, &base, "mapa.gif", b"GIF89a").unwrap_err();
    assert_eq!(
        e.message,
        "Formato no permitido. Selecciona imágenes JPG, JPEG o PNG."
    );
}

#[test]
fn ca_he_04_hu08_ca06() {
    // HE-04-HU08-CA06 · «foto.png» de 25 MB no se acepta.
    let (base, servicio) = con_catalogo();
    let mut grande = png(3, 2);
    grande.resize(25 * 1024 * 1024, 0);
    let e = importar(&servicio, &base, "foto.png", &grande).unwrap_err();
    assert_eq!(e.message, "La imagen supera el tamaño máximo de 20 MB.");
}

#[test]
fn ca_he_04_hu08_ca07() {
    // HE-04-HU08-CA07 · Intervalo de 2 o de 61 s: mensaje en el campo Intervalo; 3 y 60 sí.
    let (base, servicio) = con_catalogo();
    let tres = vec![del_catalogo(), del_catalogo(), del_catalogo()];
    for fuera in [2, 61] {
        let e = carrusel(&servicio, &base, &tres, Some(fuera)).unwrap_err();
        assert_eq!(e.code, ErrorCode::IntervalOutOfRange);
        assert_eq!(e.message, "El intervalo debe estar entre 3 y 60 segundos.");
        assert_eq!(e.field.as_deref(), Some("interval_seconds"));
    }
    for dentro in [3, 60] {
        assert!(carrusel(&servicio, &base, &tres, Some(dentro)).is_ok());
    }
}

// HE-04-HU09 · Agregar el widget Animación.

fn con_animaciones() -> (BaseLocal, ServicioDePersonalizacion) {
    let (base, servicio) = con_catalogo();
    bloquear(async {
        sqlx::query(
            "INSERT INTO catalog_animation (id, name, storage_path, thumbnail_path, format, sort_order, fetched_at) \
             VALUES ('olas', 'Olas', 'a/olas.webm', 'a/olas-t.jpg', 'webm', 1, ?)",
        )
        .bind(T)
        .execute(base.pool().await.unwrap())
        .await
        .unwrap();
    });
    (base, servicio)
}

#[test]
fn ca_he_04_hu09_ca01() {
    // HE-04-HU09-CA01 · Con una animación del catálogo (ET02): activa, 320 × 180 en la primera posición libre
    // (ET09). El catálogo trae la miniatura, el nombre y el formato (ET01).
    let (base, servicio) = con_animaciones();
    let catalogo = bloquear(servicio.animaciones(&base, std::path::Path::new(""))).unwrap();
    assert_eq!(
        catalogo.iter().map(|a| a.name.as_str()).collect::<Vec<_>>(),
        ["Olas"]
    );
    assert_eq!(
        catalogo[0].format,
        Some(crate::tipos::CatalogItemFormat::Webm)
    );
    let w = bloquear(servicio.agregar_animacion(&base, USUARIO, "olas", AHORA_MS)).unwrap();
    assert!(w.is_active);
    assert_eq!(
        w.config,
        WidgetConfig::AnimationConfig(crate::tipos::AnimationConfig {
            animation_id: "olas".into()
        })
    );
    assert_eq!(rectangulo(&base, &w.widget_id.0), (1400, 0, 320, 180));
    assert!(bloquear(servicio.agregar_animacion(&base, USUARIO, "no-existe", AHORA_MS)).is_err());
}

// HE-04-HU10 · Agregar el widget Texto.

#[test]
fn ca_he_04_hu10_ca01() {
    // HE-04-HU10-CA01 · «Estudiar redes a las 6»: activo, 320 × 160 en la primera posición libre (ET02, ET06), sin
    // fuente ni tamaño propios (ET04: la configuración solo trae el texto).
    let (base, servicio) = con_catalogo();
    let w = bloquear(servicio.agregar_texto(&base, USUARIO, " Estudiar redes a las 6 ", AHORA_MS))
        .unwrap();
    assert!(w.is_active);
    assert_eq!(
        w.distinguishing_value.as_deref(),
        Some("Estudiar redes a las 6")
    );
    assert_eq!(
        w.config,
        WidgetConfig::TextConfig(crate::tipos::TextConfig {
            text: "Estudiar redes a las 6".into()
        })
    );
    assert_eq!(rectangulo(&base, &w.widget_id.0), (1400, 0, 320, 160));
}

#[test]
fn ca_he_04_hu10_ca02() {
    // HE-04-HU10-CA02 · Vacío o con solo espacios: no se agrega (la vista deshabilita «Agregar», ET03).
    let (base, servicio) = con_catalogo();
    for texto in ["", "   "] {
        assert!(bloquear(servicio.agregar_texto(&base, USUARIO, texto, AHORA_MS)).is_err());
    }
    assert_eq!(lista(&base, &servicio).len(), 4);
}

#[test]
fn ca_he_04_hu10_ca03() {
    // HE-04-HU10-CA03 · 201 caracteres: mensaje en el campo Texto (ET05); 200 sí.
    let (base, servicio) = con_catalogo();
    let e =
        bloquear(servicio.agregar_texto(&base, USUARIO, &"a".repeat(201), AHORA_MS)).unwrap_err();
    assert_eq!(e.code, ErrorCode::TextTooLong);
    assert_eq!(e.message, "El texto no puede superar los 200 caracteres.");
    assert_eq!(e.field.as_deref(), Some("text"));
    assert!(bloquear(servicio.agregar_texto(&base, USUARIO, &"a".repeat(200), AHORA_MS)).is_ok());
}

// HE-04-HU11 · Agregar el widget Reproductor de música. La lectura de la sesión de Windows (SMTC) se prueba a mano
// en Windows 11 (ET09); la regla de los controles, en controlador_multimedia.rs.

#[test]
fn ca_he_04_hu11_ca01_agregar() {
    // HE-04-HU11-CA01 · Agrega y activa el Reproductor de música, de 320 × 160 en la primera posición libre (ET10);
    // va una sola vez (ET04).
    let (base, servicio) = con_catalogo();
    let w = bloquear(servicio.agregar_reproductor(&base, USUARIO, AHORA_MS)).unwrap();
    assert!(w.is_active);
    assert_eq!(w.display_name, "Reproductor de música");
    assert_eq!(rectangulo(&base, &w.widget_id.0), (1400, 0, 320, 160));
    assert_eq!(
        bloquear(servicio.agregar_reproductor(&base, USUARIO, AHORA_MS))
            .unwrap_err()
            .code,
        ErrorCode::WidgetAlreadyAdded
    );
}

#[test]
fn pw_07r_imagen_no_guardada() {
    // PW-07r (ruta R20): si la carpeta de datos no deja escribir (aquí es un archivo, no una carpeta), la subida
    // responde `IMAGEN_NO_GUARDADA` con su mensaje y no `internal.unexpected`.
    let (base, servicio) = con_catalogo();
    let dir = carpeta();
    let ruta = archivo(&dir, "foto.jpg", &jpeg());
    let ocupado = dir.join("files");
    std::fs::write(&ocupado, b"no es una carpeta").unwrap();
    let e = bloquear(servicio.importar_imagen(
        &base,
        USUARIO,
        &ruta,
        &ImportPurpose::StaticImage,
        &ocupado,
        AHORA_MS,
    ))
    .unwrap_err();
    assert_eq!(
        (e.code, e.message.as_str()),
        (
            ErrorCode::ServiceUnavailable,
            "No pudimos guardar la imagen. Intenta de nuevo."
        )
    );
}
