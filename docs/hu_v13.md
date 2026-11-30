# HU v13 · Funcionalidades nuevas del rediseño final

Borradores de las historias de usuario de las funcionalidades 🆕 que Paula aprobó el 24-nov-2026
(`docs/rediseno_final_backend.md` §0.1 y §5). Cada una se redacta aquí con sus CA y ET antes de construirla y se
copia a la hoja v13 y a su `HE-nn.md` en la edición final. **La aprobación de cada HU es la fusión del PR que la
agrega**: si Paula pide cambios, se cambian aquí y en el código antes de fusionar.

Formato: el de la v12 (Dado / Cuando / Entonces). Los textos entre «…» son literales; «⚠ texto a confirmar» marca
los que el documento del rediseño deja abiertos.

---

## HE-14-HU11 · Abrir el chat de Windi desde el botón flotante (D-07) · P40

**Como** persona que usa Windgets, **quiero** abrir el chat de Windi desde cualquier pantalla **para** pedirle
algo sin dejar lo que estoy haciendo.

| CA | Dado | Cuando | Entonces |
|---|---|---|---|
| CA01 | que tengo la sesión iniciada en cualquier pantalla de la ventana principal | selecciono el botón flotante con los ojos de Windi, abajo a la derecha | se abre el panel de Windi a la derecha, encima de la pantalla, sin cambiar la pantalla ni la miga de pan |
| CA02 | que tengo el panel de Windi abierto | selecciono «×» o presiono Esc | el panel se cierra y vuelve el botón flotante |
| CA03 | que conversé con Windi y tengo una propuesta sin responder | cierro el panel y lo vuelvo a abrir | veo la misma conversación y la propuesta sigue con «Confirmar» y «Rechazar» |
| CA04 | que Windi está respondiendo | miro el botón flotante o el encabezado del panel | los ojos parpadean mientras se ve «Escribiendo…» |
| CA05 | que el menú lateral está a la vista | lo reviso | no tiene la opción «Agente de IA» |

| ET | Especificación |
|---|---|
| ET01 | Botón flotante de 40 px, esquina inferior derecha (16 px de los bordes), en todas las pantallas con sesión. Dos óvalos (ojos) del color `accion` del tema sobre `superficie_alta`. Nombre accesible y tooltip «Windi». |
| ET02 | Panel lateral derecho de 360 px de ancho y todo el alto de la ventana, con encabezado (ojos de 28 px y «Windi» en 13 px) y «×» (tooltip «Cerrar»). Esc lo cierra salvo que haya una ventana emergente abierta. |
| ET03 | La conversación es la de HE-14-HU01 a HU10 (IPC-WIN-01 a 04), sin cambios de contrato. Mensajes de 14 px, sin la ilustración de Windi; propuesta compacta; campo de una línea que crece; contador «<n> / 2000» pequeño. |
| ET04 | Los mensajes emergentes (RD-63) quedan encima del panel. |
| ET05 | `app_open_screen { screen: 'windi' }` y la última pantalla guardada `'windi'` abren el panel sobre la pantalla actual. |
| ET06 | Con «reducir movimiento» de Windows los ojos no parpadean. |

Reemplaza en la edición final: P-IA-01 «Agente de IA» (`interfaz.md`), la opción del menú de RT-01 y la miga de
HE-14-HU01.

---

## HE-04-HU14 · Agregar el widget Windi al escritorio (D-07, A-07) · P40

**Como** persona que usa Windgets, **quiero** tener a Windi en el escritorio **para** abrir su chat sin buscar la
aplicación.

| CA | Dado | Cuando | Entonces |
|---|---|---|---|
| CA01 | que estoy en Agregar widget | reviso los widgets locales | veo «Windi» con la descripción «Abrir el chat con Windi desde el escritorio.» (⚠ texto a confirmar) |
| CA02 | que no tengo el widget Windi | lo agrego | aparece activo en el escritorio, en la primera posición libre, con los dos ojos del color de acción del tema |
| CA03 | que ya tengo el widget Windi | intento agregarlo otra vez | no se agrega otro y se muestra el mensaje de widget ya agregado (como Noticias, HE-04-HU04-ET04) |
| CA04 | que tengo el widget Windi en el escritorio | lo selecciono | se abre la ventana principal al frente con el panel de Windi abierto (HE-06-HU08) |
| CA05 | que tengo el widget Windi | lo elimino desde la lista de widgets | se quita del escritorio (no es un widget por defecto) |

| ET | Especificación |
|---|---|
| ET01 | Tipo `windi` en `widget.type` (migración `0009_widget_windi.sql` y esquema local versión 9). Uno solo por cuenta: entra en `uq_widget_singleton`. |
| ET02 | Tamaño inicial 120 × 120; mínimo 80 × 80 (HE-05-HU03-ET02). |
| ET03 | Es interactivo (HE-06-HU01-ET01): al soltar el botón sin arrastrar pide `app_open_screen { screen: 'windi' }`. |
| ET04 | Sin configuración (como Noticias). La apariencia propia llega con la HU v13 de «Apariencia del widget» (D-18). |

---

## HE-07-HU01-CA13 y HE-07-HU04-CA14 · Bloque horario en el Formulario de tarjeta (D-20) · P41

CA nuevos de HU existentes (`docs/rediseno_final_backend.md` §4.5). No es una funcionalidad 🆕: reutiliza HE-11-HU02
(`card_assign_time_block`) y HE-11-HU03 (`card_unassign_time_block`).

| CA | Dado | Cuando | Entonces |
|---|---|---|---|
| HE-07-HU01-CA13 | que tengo abierto el Formulario de tarjeta en modo creación | diligencio los campos obligatorios, elijo en «Bloque horario» una fecha y una hora en punto, y selecciono «Guardar» | se crea la tarjeta y queda asignada a ese bloque horario |
| HE-07-HU04-CA14 | que edito una tarjeta con bloque horario | elijo «Sin bloque horario» y guardo | la tarjeta se actualiza y se quita de su bloque horario |

| ET | Especificación |
|---|---|
| ET-a | «Bloque horario» es opcional: fecha (DD/MM/AAAA con calendario flotante, sin días pasados ni posteriores a la fecha límite) y hora en punto de 00:00 a 23:00 con «Sin bloque horario» primero; las horas que ya pasaron hoy quedan deshabilitadas. |
| ET-b | Con fecha y sin hora, o con hora y sin fecha, el campo vacío muestra «Este campo es obligatorio.». |
| ET-c | Al guardar, primero `card_create` o `card_update` y, si el bloque cambió, `card_assign_time_block` o `card_unassign_time_block`. Si el bloque falla (`time_block.past`, `time_block.after_due_date`), la tarjeta queda guardada y se muestra el error del bloque como mensaje de error. |

---

## HE-13-HU06 · Consultar más reportes (D-12) · P80

**Como** persona que usa Windgets, **quiero** ver el detalle del reporte **para** saber en qué etiquetas, tipos,
prioridades y columnas se reparte mi trabajo y cuánto tardo en completarlo.

| CA | Dado | Cuando | Entonces |
|---|---|---|---|
| CA01 | que estoy en Reportes con tarjetas | selecciono «Ver más reportes» | veo «Más reportes» con las cifras «Vencidas», «Pendientes», «Completadas» y «A tiempo», y las secciones «Completadas por etiqueta», «Completadas por tipo», «Vencidas por prioridad», «Tarjetas por columna», «Próximos 7 días» y «Tiempo medio de completado» |
| CA02 | que tengo tarjetas con fecha límite en el rango | reviso las secciones | las completadas se cuentan por etiqueta y por tipo, las vencidas por prioridad (con «Sin prioridad»), las tarjetas por columna, las pendientes de hoy y los 6 días siguientes por día, y el tiempo medio en días |
| CA03 | que elegí un rango y etiquetas | abro «Más reportes» y regreso con «Regresar a Reportes» | las secciones usan esos filtros y al volver siguen igual |
| CA04 | que una sección no tiene tarjetas que contar | la reviso | veo «No hay datos para este rango de fechas y estos filtros.» |
| CA05 | que la lectura falla | reviso «Más reportes» | veo «No se pudo cargar el reporte.» (⚠ texto a confirmar) con «Reintentar» |

| ET | Especificación |
|---|---|
| ET01 | IPC-REP-06 `report_get_more` calcula las seis secciones en el Núcleo con la base local, sin conexión, con los filtros de IPC-REP-03 a 05 (hasta 3 etiquetas). «Cumplimiento por estado» sale de IPC-REP-04 y 05. |
| ET02 | Completadas, vencidas y columnas salen de las tarjetas con fecha límite en el rango, para que las cifras coincidan. |
| ET03 | «Próximos 7 días» no depende del rango. Hoy y mañana van en el color de las pendientes (D-03). |
| ET04 | Tiempo medio: promedio de los días entre la creación y el completado de las completadas del rango, redondeado. |
| ET05 | Cifras de 64 de alto y tarjetas en 3 columnas, sin desplazar la pantalla a 960 × 600 (huella `204-1581`). |

Reemplaza en la edición final: `HE-13.md` (HU nueva) e IPC nuevo en `contratos.md`.
