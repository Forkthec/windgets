# TRASPASO: siguientes pasos para el próximo agente

Actualizado el lunes 30-nov-2026, 09:40 (hora de Colombia, UTC-5, según el reloj de la máquina de esa sesión), al
cerrar la sesión de Claude Code que hizo P64, P65 y P67 en adelante (del 29 al 30-nov). La anterior (P60 a P63) anotó las 16:45 del 29.
Entrega: martes 1-dic-2026, 4:00 p. m. Este archivo no reemplaza a [`RELEVO.md`](RELEVO.md): lo complementa con el
estado de hoy y con lo aprendido. Si algo de aquí choca con `git`, `COLA.md` o `RELEVO.md`, gana eso: **git gana sobre
cualquier apunte**.

## 1. Estado al cerrar

- `main` en `249889c`. Los PR de la cola desde #87 se fusionan con squash cuando su CI está en verde; la persona dio
  ese permiso a la sesión del 29-nov y el 30-nov pidió fusionar todo sin preguntar (ver §4).
- En curso: rama `paso-122-cierre` con EC-15, HU-01, HU-02, HU-03, F8-01, F9-02, PR contra `main`. Si sigue abierto, su CI manda.
- `COLA.md`: 146 piezas marcadas. La última fila de `RELEVO.md` §11 manda.
- Piezas cerradas en esta sesión, una por PR (fusionados con squash):

| PR | Pieza | Qué dejó | RD |
|---|---|---|---|
| #84 | MG-00, MG-02, EC-02, EC-14, AC-10 | Migración 0013 y SQLite 11; densidad sincronizada; velo con la variable `velo`; aviso del wallpaper en la ventana principal; manejador único de `session.expired` y EV-01 `token_expired` | RD-130, RD-131 |
| #85 | MG-03, MG-05, CF-02 | `preference_get` y `preference_set` con `app_density` (`PreferenceUpdate`, cada campo sin pisar el otro); fila «Densidad» en Configuración | RD-132 |
| #86 | CF-01 | Configuración con la tarjeta «Preferencias de la cuenta» (842 × 326) y sus tres filas | RD-133 |
| #87 | MG-06 | Forma, sombra, Oscurecer y Desenfocar en `ThemeContent` y en `theme_draft_update`, con sus códigos; R19 | — |
| #88 | MG-06t, MG-07r, MG-07 | Pruebas del contrato del borrador del tema y de aplicarlo | — |
| #89 | AN-05 | Arrastre y asentamiento de widgets y tarjetas; línea de inserción en el Kanban | RD-134 |
| #90 | — (defecto de AN-05) | La tarjeta que se arrastra en el Kanban se ve entera | RD-135 |
| #91 | PL-01 | Base del Planificador diario: saludo, resumen, filas y esqueleto | RD-136 |
| #92 | PL-01ar | Códigos de fecha y hora que no existen al asignar un bloque | — |
| #93 | PL-01c | «Próximas a vencer» y el foco al cerrar una ventana | RD-137 |
| P71 | PL-01a | Arrastrar una fila del Planificador diario le cambia la hora, con línea de inserción | RD-138 |
| P72 | PL-01b | Mini calendario del Planificador diario y lectura del día elegido | RD-139 |
| P73 | PL-02 | Tablero Kanban según la huella 204-704, arrastre con teclado y estados de carga y error | RD-140 |
| P74 | PL-03 | Calendario con rejilla de teclado, esqueleto, fallo de lectura con «Reintentar» y mes sin tarjetas | RD-141 |
| P75 | PL-04 | Panel del día de 325 con filas de 34, fecha larga, foco al abrir, esqueleto y fallo de lectura con «Reintentar» | RD-142 |
| P76 | PL-05 | «Mes y año» de 392 × 260 y «Escribir año» de 360 × 364 con teclado numérico en pantalla | RD-143 |
| P77 | PL-06 | Agenda diaria con los bloques de la huella, «Bloque pasado», avisos Advertencia al soltar y esqueleto | RD-144 |
| P78 | PL-06t | «Programar»: asignar y quitar un bloque de la Agenda diaria solo con el teclado | RD-145 |
| P79 | PL-07 | Reportes con las tarjetas de la huella, filtro de etiquetas desplegable, gráfica con foco y globo, y fallo de lectura con «Reintentar» | RD-146 |
| P80 | PL-08 | «Más reportes»: cuatro cifras y seis secciones con IPC-REP-06 `report_get_more`, y Reportes sin la tarjeta del marco | RD-147 |
| P81 | PL-09 | Etiquetas con las filas de la huella, «Editar» y «Eliminar» en cada una, esqueleto y fallos con su texto | RD-148 |
| P82 | PL-10 | Ventanas de etiqueta y columna de 420 con el campo de 372 × 34 y aviso si la columna no se elimina | RD-149 |
| P83 | PL-11 | Formulario de tarjeta de 560 con fichas de 22, aviso si no cargan las etiquetas y texto al fallar el guardado (R09, R13) | RD-150 |
| P84 | PL-12 | Detalle de tarjeta de 560 con «Eliminar» como papelera de 44 × 44 | RD-151 |
| P85 | PL-13 | «Mover a» es la ventana de la huella 204-2239 en lugar del submenú del «⋮» | RD-152 |
| P86 | PL-14 | Confirmaciones de eliminar con comillas « » y sus títulos, y aviso si la tarjeta no se puede eliminar | RD-153 |
| P87 | PL-EV32r | El Núcleo emite EV-32 `card_reminder_due` al empezar cada hora para las tarjetas programadas en ese bloque | RD-154 |
| P88 | EC-11, CF-06 | Reproductor con el fallo de lectura y los controles al 0,4 sin música; prueba de que Windi no tapa Configuración | RD-155 |
| P89 | AC-ESC | Inicio de sesión, Registro y las pantallas centradas a las medidas del Figma «Windgets (Copy)», con «Regresar» como flecha | RD-156 |
| P90 | WE-01a, WE-01b | Landing: título de la lámina, botón Principal, foco D6 y un aviso propio cuando se cae la red (R30) | RD-157 |
| P91 | EC-05, EC-06, EC-07, EC-10 | Widgets Tareas del día, Kanban, Clima y Texto: rótulos, casilla de 13,5, tarea vencida, vacíos y fallos visibles | RD-158 |
| P92 | WI-04, WI-05, WI-07, WI-09 | Windi: un mensaje por cada causa de fallo, «Reintentar» y propuesta descartada sin botones | RD-159 |
| P93 | AC-02, AC-03, AC-04, AC-09 | Pantallas de cuenta: errores del servidor en píldora con «×» y «Cerrar sesión» destructivo | RD-160 |
| P94 | PW-14 | Organizar widgets: título, barra flotante con «Cancelar» y «Listo», avisos en píldora y estado sin widgets | RD-161 |
| P95 | PL-DENS | La densidad «Cómoda» agranda las filas del Planificador diario y las tarjetas del Kanban | RD-162 |
| P96 | WI-06, WI-08r, WI-08, WI-10r, WI-10 | Windi: comillas « », celebración sin emoji y chip de color en la propuesta de crear etiqueta | RD-163 |
| P97 | C3-01, C3-04, L4-01, AN-02, TK-06v | Mensajes emergentes: píldora arriba a la derecha, máximo 3, entrada y salida animadas; prueba de animaciones sin pendientes | RD-164 |
| P98 | TK-02, TK-01v | Temas Rosa pastel y Enfoque en la interfaz; la prueba de tokens de los cuatro temas queda sin pendientes | RD-165 |
| P99 | PW-01 | Personalización con los pasos Tema, Fondo, Colores y tipografía y Widgets, y panel de 300 | RD-166 |
| P100 | PW-07 | Fondo con «Oscurecer» y «Desenfocar», pintados en la vista previa y en el escritorio | RD-167 |
| P101 | PW-02, PW-05 | «Mis temas» dentro del paso 1 y barra «Cancelar cambios», «Guardar» y «Aplicar» con su estado | RD-168 |
| P102 | PW-03, PW-04 | Ayuda y errores del nombre de un tema, y los avisos de máximo y de mismas propiedades como advertencia | RD-169 |
| P103 |  | Esquinas y sombra de los widgets en Personalización, en la vista previa y en el escritorio (PW-13 sigue abierta) | RD-170 |
| P104 | EC-09 | Contador del carrusel, animación pausada con su píldora y aviso cuando un widget de imagen no puede leer | RD-171 |
| P105 | WI-01, WI-02, WI-03 | Windi: botón de 48, panel de 351, mensajes con borde, campo en error y puntos de «Escribiendo…» | RD-172 |
| P106 | PW-06, PW-06c, PL-15, PW-15 | Confirmaciones de temas y widgets con sus títulos, descarte del Clima y prueba del panel de Windi superpuesto | RD-173 |
| P107 | PL-EV32 | La aplicación avisa cuando empieza el bloque horario de una tarjeta | RD-174 |
| P108 | AN-04, WI-11 | El panel de Windi entra y sale animado y «Enviar» tiene su nombre emergente | RD-175 |
| P109 |  | Traspaso al día: piezas sin cerrar y por qué, fusión de los PR apilados y lista de pruebas manuales | — |
| P110 | ER-05 | Errata de `label.limit_reached`, RD-106 con la regla del Clima, 50 familias y la cita de continuación | — |
| P111 | L4-06 | Ventanas emergentes con radio 10, borde de 1,5, sombra dura, título de 20 y confirmaciones de 424 o 512 | RD-176 |
| P112 | AC-05 | Identificadores de Verificar correo, Recuperar contraseña, código y Nueva contraseña | — |
| P113 |  | Dos defectos vistos en capturas: el botón de Windi tapaba «Aplicar» y «Nueva columna» cortaba los colores | RD-177 |
| P115 | PW-10 | Lista de widgets dentro del panel: botones «Organizar widgets» y «Agregar widget», filas compactas, esqueleto, «Reintentar» y aviso sin tema aplicado | RD-178 |
| P116 | PW-08, PW-09, PW-11 | Paletas en dos columnas, fuente elegida con «✓», ajuste por monitor con su nota, aviso si falla el selector de archivos y contador del Texto en error | RD-179 |
| P117 | PW-12r, PW-12 | Ventana «Configurar widget», orden `widget_settings_set` y ajustes pintados en el escritorio | RD-180 |
| P118 | PW-13 | «Original», «Reloj a la derecha» y «Kanban centrado» desde la lista de widgets | RD-181 |
| P119 | ER-04 | Aviso de error en las lecturas silenciosas de Personalización, Temas y mini calendario, y en el Reproductor y Noticias del escritorio | RD-182 |
| P120 | C3-02, C3-03, L4-07, L4-08, L4-09, CF-05 | Windi con velo y fondo inerte, variante Destructivo en las confirmaciones y cierre de las piezas del marco que ya estaban | RD-183 |
| P121 | EV-31, EC-01, EC-04, EC-08r, EC-08 | Evento `pointer_moved`, día y titular marcados, aviso si la capa no carga y errores de Noticias | RD-184 |
| P122 | EC-15, HU-01, HU-02, HU-03, F8-01, F9-02 | Manual de uso, pruebas y cierre, decisiones delegadas sobre lo que queda fuera de la v1 | RD-185 |

- **Commits perdidos de Codex:** los de la otra máquina posteriores a `77e24a2` (restricciones de la 0013, cierre de
  EC-02/EC-14 y el inicio de AC-10) nunca llegaron a GitHub. Se rehicieron en #84. Aparecieron en
  `D:\Documentos\GPI\windgets`, en la rama local `paso-60-migracion-0013` (`a61d55b` a `3a2ead3`; su rama remota ya no
  existe). **No** se suben encima; siguen ahí sin tocar.

## 2. Arranque

1. Lee completos [`docs/AGENTS.md`](../AGENTS.md) y [`RELEVO.md`](RELEVO.md); sigue el arranque de `RELEVO.md` §7.
2. Hora en Colombia: `Get-Date` (PowerShell).
3. `git fetch -q origin && git status -sb && git log --oneline -8`; `gh pr list --state open`. Si hay un PR de la cola
   abierto, pregunta antes de fusionarlo.
4. Si la CI de `main` está en rojo, arreglarla es la siguiente pieza.

## 3. Cómo verificar en esta máquina (Windows, `C:\Users\spart\Documentos\windgets`)

- **Node 24** (el repo pide 22; funciona). No hay `pnpm` en el PATH: `npx --yes pnpm@9.15.9 install --frozen-lockfile
  --config.engine-strict=false`. Python es `py`, no `python`.
- **Vitest:** desde `apps/desktop`, `node node_modules/vitest/vitest.mjs run` (desde la raíz, tres archivos no cargan).
- **TypeScript:** `node node_modules/typescript/bin/tsc -b apps/desktop --pretty false`.
- **Lint:** `node node_modules/eslint/bin/eslint.js --max-warnings 0 <rutas>` y `node node_modules/prettier/bin/prettier.cjs
  --check apps/desktop` (Prettier ignora `docs/`, `*.md`, `src/types/` y `src-tauri/`).
- **Playwright:** Chromium ya instalado (`node node_modules/@playwright/test/cli.js install chromium`). Levanta Vite a
  mano desde `apps/desktop` (`node node_modules/vite/bin/vite.js --port 1420 --strictPort`, en segundo plano) y corre
  `node node_modules/@playwright/test/cli.js test --reporter=line`. Apaga Vite al terminar.
- **SQLite:** `py -I docs/pruebas/prueba_sqlite.py docs/local/sqlite_esquema.sql` (137 comprobaciones).
- **Rust no compila aquí:** el Control de aplicaciones de Windows bloquea los build scripts de `target/` (os error 4551).
  `cargo fmt` sí funciona. Todo lo de Rust se verifica en la CI (unos 7 minutos por vuelta): escribe con cuidado y
  empuja una vez.
- **Tipos y textos generados:** `cargo test` escribe `apps/desktop/src/types/index.ts` y `messages.es.json`, y el paso
  `tipos` de la CI exige que no cambien. Sin cargo local, se editan a mano igual que los generaría ts-rs: orden
  alfabético de tipos; los `///` de Rust salen como JSDoc, así que en tipos nuevos usa `//`; `messages.es.json`
  ordenado por clave. Actualiza también `docs/tipos.ts` (la CI compara los dos). `scripts/verificar_tipos.mjs` no corre
  en Windows (rutas con barras invertidas): confía en la CI.
- **Docker:** el motor no arranca; `/verificar` no sirve aquí.
- **Figma:** esta cuenta no tiene acceso al archivo `A3Z03L20swFyo8qdP9jETF` (`create_session` rechazado). Trabaja con las
  huellas JSON de `apps/desktop/e2e/figma/` y las specs; `TRAZABILIDAD.md` queda en «Pendiente» hasta que alguien
  compare con el Figma.

### La otra máquina (`D:\Documentos\GPI\windgets`)

- Node 22 y `pnpm` 9.15.9 en el PATH; Python es `python`. No hay `cargo` en Windows.
- Rust sí se verifica en local con Docker (`docker desktop start`). La imagen `windgets-rust` (Rust 1.91.1 con las
  dependencias de Tauri) y los volúmenes `windgets-rust-target` y `windgets-cargo-home` ya existen:
  `docker run --rm -v "<repo>:/src" -v windgets-rust-target:/target -v windgets-cargo-home:/usr/local/cargo/registry
  -e CARGO_TARGET_DIR=/target -w /src windgets-rust cargo test --locked --manifest-path
  apps/desktop/src-tauri/Cargo.toml` (igual con `fmt --check` y `clippy`). Antes, `pnpm --filter desktop build`.
- Corre `cargo` desde la carpeta del paquete (`-w /src/apps/desktop/src-tauri`): desde la raíz no lee
  `.cargo/config.toml` y los tipos salen en `src-tauri/bindings/` (sin seguimiento; bórralo) y no en `src/types`.
- En PowerShell 5.1, un guion con comillas dobles para `bash -c` se rompe: escríbelo en un archivo y móntalo.

## 4. Qué sigue

La persona pidió el 29 y 30-nov: terminar todo lo que se pueda, **primero el diseño** y luego la funcionalidad;
fusionar en `main` cada PR con la CI en verde sin preguntar; **decidir por ella y por Paula** lo que haga falta,
eligiendo lo más conveniente y anotándolo en `DUDAS.md` como «decisión delegada»; y dejar este archivo al día.

### 4.1 Antes de publicar la versión (urgente)

1. **Aplicar en Supabase las migraciones que faltan** (`supabase db push`, cada una en su transacción). `DUDAS.md`
   (P43b) dice que `0011` y `0012` no se aplicaron, y no hay nota de que `0013_personalizacion_y_densidad.sql` se haya
   aplicado. La aplicación ya escribe las columnas de la 0013 (densidad, forma, sombra, Oscurecer, Desenfocar): sin
   ella la sincronización de temas y preferencias puede fallar. Estas sesiones no tocaron la nube.
2. **Instalador:** el 30-nov se lanzó el flujo `instalador` sobre `main` (corrida 46367584972): compila en Windows,
   prueba la instalación y deja `Windgets-Setup.exe` como artefacto. Revisa que esté en verde.
3. **Publicar:** el flujo `release` (botón «Run workflow» sobre `main`) publica la versión y despliega las funciones.
   Ninguna de estas sesiones lo lanzó.

### 4.2 Piezas sin cerrar (calcular sobre `COLA.md`)

| Piezas | Qué falta o por qué no se hizo |
|---|---|
| PW-08, PW-09, PW-10 | Composición del panel de 300; lo funcional ya existe |
| PW-11, PW-12r, PW-12 | Subpantallas de «Agregar widget» y «Configurar widget» (`WidgetPatch` en Rust) |
| PW-13 | Hecho forma y sombra; falta «Distribución predefinida» (`layout_preset` en el Núcleo) |
| C3-02, C3-03, L4-06, L4-07, L4-09 | Ranura de acciones, panel modal con velo e `inert`, ventanas |
| L4-08, AC-05, CF-05 | Selector de colores, `data-testid` de cuenta, «Reintentar» del indicador (sin orden en el contrato) |
| EV-31, EC-01, EC-04, EC-08r, EC-08 | Piden Rust de Windows (Raw Input): no se puede comprobar en Docker ni en la CI de Linux |
| S10-SP, EC-15r, EC-15 | Notificación de Windows: necesita Windows con Rust |
| IN-00 a IN-04, AN-08 | Instalador NSIS: necesita compilarlo y probarlo en Windows |
| ER-04, ER-05 | Fallos de tareas de fondo (sin superficie donde mostrarlos) y pendientes de documentos |
| HU-01 a HU-03, F8-01, F8-02, F9-01, F9-02 | Piezas sin marco, comparación con el Figma, prueba manual, HU y manual |

### 4.3 Probar a mano en Windows antes de entregar

1. Instalar y abrir la aplicación; iniciar sesión con correo y con Google.
2. Escritorio: widgets de Tareas del día (casilla), Kanban (arrastrar), Clima, Texto, Imagen, Carrusel y Animación.
3. Personalización: los cuatro pasos; «Oscurecer» y «Desenfocar» **sobre el escritorio real**; forma y sombra; aplicar.
4. Organizar widgets («Listo» y «Cancelar»), y el panel de Windi abierto sobre cada pantalla.
5. Recordatorio: una tarjeta con bloque horario muestra «Es la hora de «…».» al empezar la hora.

### 4.4 Pendiente de la persona (Paula o el equipo)

- Aprobar **HE-13-HU06** (`docs/hu_v13.md`) y revisar en `DUDAS.md` las decisiones delegadas y los textos PROPUESTA.
- Rosa pastel y Enfoque existen como colores de la app; para elegirlos falta una migración del catálogo en Supabase.
- C3-01 se rehízo sin los cambios que un compañero no subió: que no los suba encima.
- GitHub avisa de una vulnerabilidad moderada en las dependencias (Dependabot, alerta 2): sin revisar.

### 4.5 Ojo

- No pases Prettier sobre `apps/desktop/e2e` entero: reformatea las huellas de `e2e/figma` y rompe F6-05.
- Si cambias `messages.rs`, corre `cargo fmt`, clippy y `cargo test` en Docker y revisa su salida.
## 5. Lo que aprendí

- **Contratos con campos opcionales:** para guardar un campo sin pisar otro (`preference_set`) o para responder un
  código de lista y no un error de formato (`theme_draft_update`), el parámetro lleva campos `Option` sin tipo cerrado y
  el Núcleo valida.
- **Agregar un campo a `ThemeContent` o a `ThemeDraftPatch`** rompe los literales de las pruebas: unos 21 de Vitest (los
  arregla `tsc`) y unos 6 de Rust (solo los ve la CI). Busca `ThemeDraftPatch {` sin `-> ` delante y sin `..`.
- **Guardar columnas de la 0013:** `guardado::columnas` antes enlazaba todo como texto; ahora `guardado::enlazar` enlaza
  números y booleanos (0/1). Úsalo en cualquier escritura nueva de `theme` o `applied_theme`.
- **El Núcleo simulado** (`src/ipc/simulado.ts`) lo usan Playwright y la app fuera de Tauri. Si una pantalla lee una
  orden que el simulado no tiene, cae en el genérico y puede tapar botones en otras pruebas (pasó en CF-02 con
  `preference_get`). Agrega la orden al simulado y a `crearNucleo` (`screens/kanban/pruebas.tsx`).
- **Tarjeta del marco por pantalla:** `marco-tarjeta` lleva `data-pantalla`. Una pantalla con tarjeta de medida propia la
  ajusta desde su CSS (ejemplo: `configuracion.css`).
- **Sesión vencida:** toda orden de la ventana principal pasa por el invocador envuelto de `VentanaPrincipal`. Una
  generación por sesión descarta las respuestas viejas; no llames a `auth_sign_out` al vencer (el Núcleo ya borró el
  token).

## 6. Dudas abiertas de esta sesión (en `docs/DUDAS.md`)

EC-02 (`capa-velo`), EC-14 (píldora), AC-10 (dónde va la píldora; renovación del token), CF-02 (lectura fallida,
«Reintentar», pedido vacío), CF-01 (posición de los textos, «Preferencias de la cuenta» visible, `data-testid` del
encabezado, Rosa y Enfoque) y MG-06 (textos de R19, `layout_preset`, forma sin tipo cerrado, copia al aplicar). Para
Paula: los textos de R19 y de AC-10, y si «Preferencias de la cuenta» se ve como título.
