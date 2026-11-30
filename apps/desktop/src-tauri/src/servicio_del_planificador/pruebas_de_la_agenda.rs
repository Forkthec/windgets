//! Pruebas del Núcleo de HE-11-HU01 (consultar la agenda diaria). El calendario de prueba dice que hoy es el
//! 14/11/2026 y son las 14:25.

use super::pruebas::*;
use super::*;

fn agenda(servicio: &ServicioDelPlanificador<CalendarioDePrueba>, dia: &str) -> AgendaDay {
    bloquear(servicio.agenda(USUARIO, dia)).unwrap()
}

fn titulos_del_bloque(dia: &AgendaDay, hora: usize) -> Vec<String> {
    dia.blocks[hora]
        .cards
        .iter()
        .map(|t| t.title.clone())
        .collect()
}

fn sin_horario(dia: &AgendaDay) -> Vec<String> {
    dia.unscheduled.iter().map(|t| t.title.clone()).collect()
}

#[test]
fn ca_he_11_hu01_ca01() {
    // HE-11-HU01-CA01 · Hoy a las 14:25: 24 bloques de 00:00 a 23:00 con la hora actual (ET01), «Estudiar
    // redes» en el bloque de las 16 (ET03) y en Tarjetas sin horario solo «Pagar la luz» (ET04).
    let servicio = con_semilla();
    let redes = tarjeta_en(&servicio, POR_HACER, "Estudiar redes", "2026-11-20", 1024.0);
    con_bloque(&servicio, &redes, "2026-11-14", 16);
    tarjeta_en(&servicio, POR_HACER, "Pagar la luz", "2026-11-20", 2048.0);
    tarjeta_en(&servicio, HECHO, "Leer capítulo 3", "2026-11-20", 1024.0);
    let dia = agenda(&servicio, "2026-11-14");
    assert_eq!(dia.date, DateIso("2026-11-14".into()));
    assert!(dia.is_today);
    assert_eq!(dia.current_hour, Some(Hour(14)));
    let horas: Vec<u8> = dia.blocks.iter().map(|b| b.hour.0).collect();
    assert_eq!(horas, (0..24).collect::<Vec<u8>>());
    assert_eq!(titulos_del_bloque(&dia, 16), ["Estudiar redes"]);
    assert_eq!(sin_horario(&dia), ["Pagar la luz"]);
    assert!(dia.blocks[13].is_past && !dia.blocks[14].is_past);
}

#[test]
fn ca_he_11_hu01_ca02() {
    // HE-11-HU01-CA02 · Día siguiente: sus bloques, con «Estudiar redes» a las 09 (ET06); ninguno ya pasó.
    let servicio = con_semilla();
    let redes = tarjeta_en(&servicio, POR_HACER, "Estudiar redes", "2026-11-20", 1024.0);
    con_bloque(&servicio, &redes, "2026-11-15", 9);
    let dia = agenda(&servicio, "2026-11-15");
    assert!(!dia.is_today);
    assert_eq!(dia.current_hour, None);
    assert_eq!(titulos_del_bloque(&dia, 9), ["Estudiar redes"]);
    assert!(dia.blocks.iter().all(|b| !b.is_past));
    assert!(agenda(&servicio, "2026-11-14").blocks[9].cards.is_empty());
}

#[test]
fn ca_he_11_hu01_ca03() {
    // HE-11-HU01-CA03 · Día anterior: «Leer capítulo 3» a las 08; todos sus bloques ya pasaron.
    let servicio = con_semilla();
    let leer = tarjeta_en(
        &servicio,
        POR_HACER,
        "Leer capítulo 3",
        "2026-11-20",
        1024.0,
    );
    con_bloque(&servicio, &leer, "2026-11-13", 8);
    let dia = agenda(&servicio, "2026-11-13");
    assert_eq!(titulos_del_bloque(&dia, 8), ["Leer capítulo 3"]);
    assert!(dia.blocks.iter().all(|b| b.is_past));
}

#[test]
fn ca_he_11_hu01_ca04() {
    // HE-11-HU01-CA04 · Todo en Hecho o con bloque: Tarjetas sin horario vacío (la vista muestra «No tienes
    // tarjetas pendientes por programar.», ET05).
    let servicio = con_semilla();
    tarjeta_en(&servicio, HECHO, "Hecha", "2026-11-20", 1024.0);
    let con = tarjeta_en(&servicio, EN_PROGRESO, "Con bloque", "2026-11-20", 1024.0);
    con_bloque(&servicio, &con, "2026-11-18", 10);
    assert!(agenda(&servicio, "2026-11-14").unscheduled.is_empty());
}

#[test]
fn ca_he_11_hu01_ca06() {
    // HE-11-HU01-CA06 · Sin conexión: la agenda sale solo de la base local (ET08); no hay llamada a la nube.
    let servicio = con_semilla();
    let redes = tarjeta_en(&servicio, POR_HACER, "Estudiar redes", "2026-11-20", 1024.0);
    con_bloque(&servicio, &redes, "2026-11-14", 16);
    assert_eq!(
        titulos_del_bloque(&agenda(&servicio, "2026-11-14"), 16),
        ["Estudiar redes"]
    );
}

fn asignar(
    servicio: &ServicioDelPlanificador<CalendarioDePrueba>,
    id: &str,
    dia: &str,
    hora: u8,
) -> Result<ConMensaje<Card>, AppError> {
    bloquear(servicio.asignar_bloque(
        USUARIO,
        CardAssignTimeBlockParams {
            card_id: Uuid(id.into()),
            date: DateIso(dia.into()),
            hour: Hour(hora),
        },
    ))
}

#[test]
fn pl_01ar_r17_una_fecha_que_no_existe_responde_su_codigo() {
    // ERRORES_Y_PRUEBAS.md R17: antes caía en el genérico. La tarjeta sigue sin bloque.
    let servicio = con_semilla();
    let id = tarjeta_en(&servicio, POR_HACER, "Estudiar redes", "2026-11-20", 1024.0);
    for dia in ["2026-13-40", "", "14/11/2026", "999-01-01"] {
        let e = asignar(&servicio, &id, dia, 16).err().unwrap();
        assert_eq!(e.code, ErrorCode::DueDateInvalid, "{dia}");
        assert_eq!(e.message, "Diligencia una fecha válida.");
        assert_eq!(e.field.as_deref(), Some("date"));
    }
    assert_eq!(
        sin_horario(&agenda(&servicio, "2026-11-14")),
        ["Estudiar redes"]
    );
}

#[test]
fn pl_01ar_r17_una_hora_que_no_existe_responde_su_codigo() {
    let servicio = con_semilla();
    let id = tarjeta_en(&servicio, POR_HACER, "Estudiar redes", "2026-11-20", 1024.0);
    for hora in [24, 255] {
        let e = asignar(&servicio, &id, "2026-11-14", hora).err().unwrap();
        assert_eq!(e.code, ErrorCode::TimeBlockInvalid, "{hora}");
        assert_eq!(e.message, "Elige una hora entre las 00:00 y las 23:00.");
        assert_eq!(e.field.as_deref(), Some("hour"));
    }
    // La última hora del día sí existe.
    asignar(&servicio, &id, "2026-11-14", 23).unwrap();
}

#[test]
fn ca_he_11_hu02_ca01() {
    // HE-11-HU02-CA01 · Desde Tarjetas sin horario al bloque de las 16 de hoy: queda en el bloque, sale del
    // panel y responde «Tarjeta asignada al bloque 16:00 – 17:00.» (ET09). (El CA usa las 10:00 a las 08:30; el
    // calendario de prueba marca las 14:25.)
    let servicio = con_semilla();
    let id = tarjeta_en(&servicio, POR_HACER, "Estudiar redes", "2026-11-20", 1024.0);
    let r = asignar(&servicio, &id, "2026-11-14", 16).unwrap();
    assert_eq!(
        r.mensaje.message,
        "Tarjeta asignada al bloque 16:00 – 17:00."
    );
    assert_eq!(
        (r.valor.scheduled_date, r.valor.scheduled_hour),
        (Some(DateIso("2026-11-14".into())), Some(Hour(16)))
    );
    let dia = agenda(&servicio, "2026-11-14");
    assert_eq!(titulos_del_bloque(&dia, 16), ["Estudiar redes"]);
    assert!(dia.unscheduled.is_empty());
    let pendiente: i64 = contar(
        &servicio,
        "SELECT count(*) FROM pending_change WHERE entity_kind = 'card' \
         AND json_extract(fields, '$.scheduled_hour.value') = 16",
    );
    assert_eq!(pendiente, 1);
}

#[test]
fn ca_he_11_hu02_ca02() {
    // HE-11-HU02-CA02 · Dos tarjetas en el mismo bloque, una debajo de la otra (ET04, ET05).
    let servicio = con_semilla();
    let redes = tarjeta_en(&servicio, POR_HACER, "Estudiar redes", "2026-11-20", 1024.0);
    let leer = tarjeta_en(
        &servicio,
        POR_HACER,
        "Leer capítulo 3",
        "2026-11-20",
        2048.0,
    );
    asignar(&servicio, &redes, "2026-11-14", 16).unwrap();
    asignar(&servicio, &leer, "2026-11-14", 16).unwrap();
    assert_eq!(
        titulos_del_bloque(&agenda(&servicio, "2026-11-14"), 16),
        ["Estudiar redes", "Leer capítulo 3"]
    );
}

#[test]
fn ca_he_11_hu02_ca03() {
    // HE-11-HU02-CA03 · Cambiar de bloque: sale del anterior; una tarjeta ocupa un solo bloque (ET03).
    let servicio = con_semilla();
    let id = tarjeta_en(&servicio, POR_HACER, "Estudiar redes", "2026-11-20", 1024.0);
    asignar(&servicio, &id, "2026-11-14", 16).unwrap();
    let r = asignar(&servicio, &id, "2026-11-14", 18).unwrap();
    assert_eq!(
        r.mensaje.message,
        "Tarjeta asignada al bloque 18:00 – 19:00."
    );
    let dia = agenda(&servicio, "2026-11-14");
    assert!(dia.blocks[16].cards.is_empty());
    assert_eq!(titulos_del_bloque(&dia, 18), ["Estudiar redes"]);
}

#[test]
fn ca_he_11_hu02_ca04() {
    // HE-11-HU02-CA04 · A las 14:25 el bloque de las 09 ya terminó: no asigna (ET06, ET10). El de las 14 aún no
    // termina y sí se puede; un día anterior tampoco se puede.
    let servicio = con_semilla();
    let id = tarjeta_en(&servicio, POR_HACER, "Estudiar redes", "2026-11-20", 1024.0);
    for (dia, hora) in [("2026-11-14", 9), ("2026-11-14", 13), ("2026-11-13", 20)] {
        let e = asignar(&servicio, &id, dia, hora).unwrap_err();
        assert_eq!(
            (e.code, e.message.as_str()),
            (
                ErrorCode::TimeBlockPast,
                "No puedes asignar tarjetas a un bloque horario que ya pasó."
            )
        );
    }
    assert_eq!(
        agenda(&servicio, "2026-11-14").unscheduled.len(),
        1,
        "sigue sin horario"
    );
    assert!(asignar(&servicio, &id, "2026-11-14", 14).is_ok());
}

#[test]
fn ca_he_11_hu02_ca05() {
    // HE-11-HU02-CA05 · Un día posterior a la fecha límite: no asigna (ET08, ET11); el mismo día sí.
    let servicio = con_semilla();
    let id = tarjeta_en(&servicio, POR_HACER, "Pagar la luz", "2026-11-21", 1024.0);
    let e = asignar(&servicio, &id, "2026-11-22", 10).unwrap_err();
    assert_eq!(
        (e.code, e.message.as_str()),
        (
            ErrorCode::TimeBlockAfterDueDate,
            "No puedes programar la tarjeta después de su fecha límite."
        )
    );
    assert!(asignar(&servicio, &id, "2026-11-21", 10).is_ok());
}

fn quitar(
    servicio: &ServicioDelPlanificador<CalendarioDePrueba>,
    id: &str,
) -> Result<ConMensaje<Card>, AppError> {
    bloquear(servicio.quitar_bloque(
        USUARIO,
        CardUnassignTimeBlockParams {
            card_id: Uuid(id.into()),
        },
    ))
}

#[test]
fn ca_he_11_hu03_ca01() {
    // HE-11-HU03-CA01 · Quitar «Estudiar redes» del bloque «10:00 – 11:00»: sale del bloque, vuelve al panel
    // Tarjetas sin horario, no se elimina (ET02) y responde «Tarjeta quitada del horario.» (ET03). El cambio
    // queda en la cola de sincronización.
    let servicio = con_semilla();
    let id = tarjeta_en(&servicio, POR_HACER, "Estudiar redes", "2026-11-20", 1024.0);
    con_bloque(&servicio, &id, "2026-11-14", 10);
    let r = quitar(&servicio, &id).unwrap();
    assert_eq!(r.mensaje.message, "Tarjeta quitada del horario.");
    assert_eq!(
        (r.valor.scheduled_date, r.valor.scheduled_hour),
        (None, None)
    );
    let dia = agenda(&servicio, "2026-11-14");
    assert!(titulos_del_bloque(&dia, 10).is_empty());
    assert_eq!(
        dia.unscheduled
            .iter()
            .map(|t| t.title.as_str())
            .collect::<Vec<_>>(),
        ["Estudiar redes"]
    );
    assert_eq!(contar(&servicio, "SELECT count(*) FROM card"), 1);
    let pendiente: i64 = contar(
        &servicio,
        "SELECT count(*) FROM pending_change WHERE entity_kind = 'card' \
         AND json_type(fields, '$.scheduled_hour.value') = 'null'",
    );
    assert_eq!(pendiente, 1);
    // Una tarjeta que ya no existe (DP-04).
    let e = quitar(&servicio, "00000000-0000-4000-8000-0000000000ff").unwrap_err();
    assert_eq!(
        (e.code, e.message.as_str()),
        (ErrorCode::CardNotFound, "Esta tarjeta ya no existe.")
    );
}

#[test]
fn ca_he_11_hu03_ca02() {
    // HE-11-HU03-CA02 · «Estudiar redes», con fecha límite mañana y en el bloque de las 10 de hoy, sale del
    // planificador diario (y del widget Tareas del día, que lo lee) al quitarla del bloque (ET04, ET05).
    let servicio = con_semilla();
    let id = tarjeta_en(&servicio, POR_HACER, "Estudiar redes", "2026-11-15", 1024.0);
    con_bloque(&servicio, &id, "2026-11-14", 10);
    let titulos = |s: &ServicioDelPlanificador<CalendarioDePrueba>| -> Vec<String> {
        bloquear(s.planificador_de_hoy(USUARIO))
            .unwrap()
            .items
            .into_iter()
            .map(|i| i.card.title)
            .collect()
    };
    assert_eq!(titulos(&servicio), ["Estudiar redes"]);
    quitar(&servicio, &id).unwrap();
    assert!(titulos(&servicio).is_empty());
}

// EV-32 `card_reminder_due` (PL-01, S10; PL-EV32r).

/// Una tarjeta programada el 14/11/2026 a la hora dada; si `completada`, ya está en Hecho.
fn programada(
    servicio: &ServicioDelPlanificador<CalendarioDePrueba>,
    hora: i64,
    completada: bool,
) -> String {
    let id = super::pruebas_de_reportes::tarjeta_del_reporte(
        servicio,
        "task",
        "2026-11-01",
        "2026-11-20",
        completada.then_some("2026-11-14"),
    );
    bloquear(async {
        sqlx::query(
            "UPDATE card SET scheduled_date = '2026-11-14', scheduled_hour = ? WHERE id = ?",
        )
        .bind(hora)
        .bind(&id)
        .execute(servicio.base().pool().await.unwrap())
        .await
        .unwrap();
    });
    id
}

fn dia(texto: &str) -> chrono::NaiveDate {
    chrono::NaiveDate::parse_from_str(texto, "%Y-%m-%d").unwrap()
}

#[test]
fn ev_32_avisa_al_empezar_la_hora_y_una_sola_vez() {
    let hoy = dia("2026-11-14");
    let mut vigia = VigiaDeRecordatorios::nuevo(hoy, 14);
    // La hora que ya había empezado al abrir no se avisa.
    assert_eq!(vigia.revisar(hoy, 14), None);
    assert_eq!(vigia.revisar(hoy, 15), Some((hoy, 15)));
    assert_eq!(vigia.revisar(hoy, 15), None);
    let tarjetas = vec![("a".to_string(), "Estudiar".to_string())];
    assert_eq!(vigia.por_avisar((hoy, 15), tarjetas.clone()), tarjetas);
    // El reloj retrocede y vuelve: no se repite el aviso de esa tarjeta en ese bloque.
    assert_eq!(vigia.revisar(hoy, 14), Some((hoy, 14)));
    assert_eq!(vigia.revisar(hoy, 15), Some((hoy, 15)));
    assert!(vigia.por_avisar((hoy, 15), tarjetas.clone()).is_empty());
    // Reprogramada a otro bloque, sí se avisa.
    assert_eq!(vigia.por_avisar((hoy, 16), tarjetas.clone()), tarjetas);
    // Al día siguiente a la misma hora es otro bloque.
    let manana = dia("2026-11-15");
    assert_eq!(vigia.revisar(manana, 15), Some((manana, 15)));
}

#[test]
fn ev_32_solo_las_tarjetas_no_completadas_de_ese_bloque() {
    let servicio = con_semilla();
    let a = programada(&servicio, 15, false);
    programada(&servicio, 15, true);
    programada(&servicio, 16, false);
    let del_bloque =
        bloquear(servicio.tarjetas_por_recordar(USUARIO, dia("2026-11-14"), 15)).unwrap();
    assert_eq!(del_bloque, vec![(a, "T".to_string())]);
    let otro_dia =
        bloquear(servicio.tarjetas_por_recordar(USUARIO, dia("2026-11-15"), 15)).unwrap();
    assert!(otro_dia.is_empty());
    let otra_cuenta =
        bloquear(servicio.tarjetas_por_recordar("otra-cuenta", dia("2026-11-14"), 15)).unwrap();
    assert!(otra_cuenta.is_empty());
}
