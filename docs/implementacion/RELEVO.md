# RELEVO: cómo tomar, seguir y traspasar las tareas de la fase 7

Última actualización: viernes 27-nov-2026 (hora colombiana, UTC-5). Entrega: **martes 1-dic-2026, 4:00 p. m. (UTC-5)**.

Este es el primer archivo que lee quien llega sin contexto y el último que actualiza al irse. Cada **sesión** de Claude Code
(una cuenta o un chat nuevo de cualquiera de las 4 personas) toma tareas (piezas) de `COLA.md` y, al terminar o al
quedarse sin límite de uso (≈ 5 h), deja el **traspaso** escrito para la siguiente. **El objetivo es todo `COLA.md`**:
se implementa hasta donde se pueda antes de la entrega, en el orden de la cola. Si sigues este archivo de arriba abajo, puedes empezar
sin preguntarle nada a nadie.

> **Cómo pedírselo a Claude.** En un chat nuevo, en la carpeta del repo, escribe:
> «Lee `docs/implementacion/RELEVO.md` completo y síguelo: arranca, toma la siguiente pieza de `COLA.md` y al irte deja tu
> fila en §11».

---

## §1. Qué estamos haciendo

- **Objetivo:** que la app de escritorio Windgets (`apps/desktop`, Tauri: Rust + React/TypeScript) funcione y quede igual
  a los prototipos del Figma **A3Z03L20swFyo8qdP9jETF** («Windgets (Copy)») en los **cuatro temas** (claro, oscuro, Rosa y
  Enfoque). Todas las funciones nuevas que dibujan los prototipos se implementan.
- **Fases** (`PLAN.md`): 0-3 documentos (hechas), 4 auditoría, 5 subir los documentos (este PR), 6 herramientas de prueba
  (son las primeras piezas de la cola), **7 implementación por tareas**, 8 pruebas finales contra los prototipos,
  9 documentación final y entrega.
- **Orden de autoridad** cuando dos fuentes chocan: Figma A3Z03 → `docs/rediseno.md` y sus RD → HU, CA, ET y
  `docs/contratos.md` → `docs/rediseno_cambios_implementacion.md`. Lo que el Figma dibuja y ningún CA define se hace como
  está dibujado y se anota en `docs/DUDAS.md`.
- **Quién decide:** las decisiones de producto (V-xx de `DECISIONES.md` §1 y las filas nuevas) las responde Paula. Todo
  lo demás (implementar, revisar, verificar, ramas, PR y fusiones) lo decide el equipo.

## §2. Mapa de documentos (qué leer y para qué)

Todo está en `docs/implementacion/`, salvo donde se dice otra cosa.

| Archivo | Para qué sirve | Cuándo lo lees |
|---|---|---|
| `RELEVO.md` (este) | Arranque, ciclo de trabajo, salida y bitácora de traspasos | Siempre, primero |
| `COLA.md` | Las 155 piezas en orden, con talla, archivos, dependencias, bloqueos y pruebas. Se marca `[x]` al cerrar | Siempre, para elegir pieza |
| `SPEC_*.md` (8) | Qué construir en cada área: medidas, tokens, textos literales, ids de nodo del Figma, tabla «capa → `data-testid`» y parte 9 con las piezas | Solo la de tu pieza |
| `DECISIONES.md` | Todas las decisiones vigentes. **§1 (V-01..V-07)** espera respuesta explícita de Paula; en el resto, la columna «Paula cambia a:» vacía significa aprobada | Si tu pieza tiene bloqueo V-xx o dudas de un valor |
| `TRAZABILIDAD.md` | Cada marco del Figma × 4 temas → pieza y prueba. Estados: Pendiente / Verde / Manual | Al cerrar una pieza (marcas sus filas) y en la fase 8 |
| `ERRORES_Y_PRUEBAS.md` | Catálogo de errores (códigos, mensajes, conflictos C-xx) y qué prueba cubre cada uno | Si tu pieza toca errores o mensajes |
| `TEMAS_Y_TOKENS.md` | Los cuatro temas: cada variable con su valor y contrastes | Piezas TK-* y todo lo visual |
| `ANIMACIONES.md` | Transiciones, duraciones y `prefers-reduced-motion` | Piezas con movimiento |
| `CONSISTENCIA.md` | Reglas que cruzan áreas (alias de códigos §6, D1-D17) | Si una spec parece contradecir a otra |
| `PLAN.md` | El plan completo y sus reglas | Si una regla de aquí no te alcanza |
| `PROMPT_CONTINUAR.md`, `TRASPASO_NOCHE.md` | Historia de cómo se escribieron los documentos | Casi nunca |
| `.trabajo/figma/F*.md` y `.trabajo/figma/huellas/*.json` | Inventario medido del Figma (445 huellas JSON) que citan las specs | Cuando la spec cita `F*.md`, y en las piezas F6-* |
| `.trabajo/DECISIONES_PAULA_26nov.md` | Las decisiones de Paula del 26-nov; las specs lo citan como **DP** | Cuando una fila cita `DP:nn` |
| `docs/rediseno*.md` | Spec del rediseño (RD-01..RD-106) y sus documentos de apoyo | Cuando la spec cita un RD |

`.trabajo/` está en `.gitignore`: en git solo entraron (a la fuerza) `figma/`, `DECISIONES_PAULA_26nov.md` y los tres
archivos que citan los documentos. Lo demás de `.trabajo/` (por ejemplo `ESTADO.md` y `bitacora.md`) es un apunte local
de cada máquina y **no** es fuente de verdad: la fuente es git, los PR y este archivo.

**Aún no existen** `LEEME.md` ni `PRUEBAS_Y_CIERRE.md` (los pide la fase 3; la pieza F9-02 los completa). Mientras no
existan, este archivo hace de entrada.

## §3. Preparar tu máquina (una vez por persona)

1. **Repo:** `git clone` del repo de Windgets y `git checkout` de la rama de trabajo (§5).
2. **Herramientas:** Git, `gh` con sesión iniciada (`gh auth status`), Docker Desktop (la skill `/verificar` corre la CI
   en un contenedor; no hace falta Rust ni Node 22 instalados) y, para correr la app de verdad, Rust y Node como dice el
   `README` del repo.
3. **Claude Code** abierto en la carpeta del repo. Las skills `/retomar`, `/verificar`, `/cerrar-paso` y
   `/siguiente-paso` vienen en `.claude/skills/` del repo. Los agentes `implementador`, `verificador` y `revisor` no vienen en el
   repo; si tu perfil no los tiene, trabaja sin agentes y respeta igual «una pieza a la vez».
4. **Conector de Figma** con tu propia cuenta (§4).
5. **Guardia:** algunos perfiles tienen un hook (`guardia_git.py`) que impide push a `main`/`develop`, push con fuerza y
   PR que no sean borrador. Si el tuyo lo tiene, no lo esquives ni lo debilites: abre el PR en borrador y fusiona desde
   GitHub. Ramas y PR, como el equipo prefiera (§5).
6. **Secretos:** solo `.env.example` está en el repo, con valores vacíos. Tu `.env` real nunca se sube.

## §4. Figma: acceso, cupo y reglas

- **Solo lectura.** Con `use_figma` nada se crea, mueve, renombra ni borra. Nunca `get_metadata` de páginas enteras.
  Si un prototipo parece mal, se anota en `DECISIONES.md`; el Figma no se toca.
- **Cupo por cuenta:** Education o Professional con asiento Full/Dev: **≈ 200 llamadas al día y 10 por minuto**. Starter o
  asientos View/Collab: 20 **al mes** (no sirve). Al empezar, `whoami` para ver plan y asiento. Si tu cuenta no alcanza,
  pide acceso con asiento Full o que lea alguien con cupo; anótalo en tu fila de §7.
- **Comprueba los ids:** los ids de los documentos se escribieron sobre el A3Z03. Haz `get_design_context` de `79:5` y
  confirma que es el mismo marco. Si trabajas en una copia y no coincide, lee el original con permiso de vista.
- **Ahorra llamadas:** primero la spec y las huellas JSON (`.trabajo/figma/huellas/<id>.json`, y desde F6-05 en
  `apps/desktop/e2e/figma/`); el conector solo para comprobar: `get_design_context` en claro y **una** muestra de otro
  tema, y **una** `get_screenshot` al final de la pieza. No se repite por tema.

## §5. Rama, push y PR

- **Ramas y PR:** cada quien los organiza como quiera. Hoy los documentos están en la rama `paso-45-documentos-rediseno`
  (PR [#69](https://github.com/Forkthec/windgets/pull/69)).
- **Fusión:** cuando se vaya a hacer un traspaso (para que la siguiente sesión parta de lo último) o cuando el equipo lo
  decida.
- **Antes de empezar y antes de cada push:** `git pull --rebase`, para no pisar el trabajo de la sesión anterior.

## §6. Reglas que no se negocian

1. **No inventes funciones.** Lo que no está en un CA, una ET, un contrato, un modelo de `docs/` o el Figma no se construye.
2. **Commit por pieza** (un commit por capacidad si la pieza es grande), y **cada commit compila**. Títulos:
   `rediseno: <verbo y objeto>`, `HE-nn-HUnn: <verbo y objeto>`, `RT-nn: <tema>` o `infra: <tema>`. **Sin
   `[IA-ASISTIDO]`** en el título ni en el cuerpo; el commit termina con el trailer
   `Co-Authored-By: <modelo> <noreply@anthropic.com>`. La marca `[IA-ASISTIDO]` va solo en el título del PR.
3. **Pruebas:** una prueba por CA, ejecutada y en verde. Mientras construyes, solo las del módulo tocado y la geometría de
   sus pantallas. La verificación completa (`/verificar` con todos los pasos) una vez, sobre la punta, al cerrar un bloque.
   No se borra ninguna prueba ni se baja ninguna regla.
4. **Errores visibles:** todo fallo previsible tiene su código estable y un mensaje claro en el campo que corresponde;
   nunca termina en el genérico (`INTERNAL_ERROR`, 500, «Ocurrió un error»). Los errores de un formulario se devuelven
   todos a la vez. Compruébalo con una petición real, no solo leyendo.
5. **Migraciones:** una aplicada no se edita; se crea una nueva en `supabase/migrations/` y su equivalente en
   `docs/local/`. La única migración nueva prevista es la `0013` de la pieza **MG-00**.
6. **Lo «NO DEFINIDO»** va a `docs/DUDAS.md` con el valor neutro usado. Nunca inventes el valor de una V-xx abierta.
7. **Nada generado con IA se sube** al Drive ni a otro sitio compartido sin el sí de Paula para ese archivo (el código y
   los documentos de este repo en la rama de trabajo ya están autorizados). Nada se borra para siempre: solo papelera.
8. **Archivos compartidos:** catálogo de errores, `tokens.css`/`marco.css`, Postman, `contratos.md`, `DUDAS.md` y
   migraciones tienen una pieza dueña (tabla de `COLA.md` §1). Cada pieza escribe solo en su bloque sembrado por SEED-01.
9. **Hora:** siempre Colombia (UTC-5). En PowerShell `Get-Date`; Git Bash muestra UTC. Las horas de `gh` terminan en `Z`:
   réstales 5 h.

## §7. Arranque de cada sesión (10 pasos)

1. **Hora** con `Get-Date` (PowerShell).
2. **Lee la última fila de §11** (la bitácora): ahí está la pieza a medias y la siguiente.
3. **Git y CI:**
   `git fetch -q origin`, `git status --short --branch`, `git stash list`,
   `git log --oneline --decorate -10`,
   `gh pr list --state open --json number,title,headRefName,baseRefName,isDraft`,
   `gh pr checks <n>` de cada PR abierto. **Git gana** sobre cualquier apunte.
4. **Concilia:**
   - Cambios sin commit en tu máquina: son tu pieza a medias; lee el diff y sigue desde ahí.
   - Un commit que `COLA.md` no marca: márcalo `[x]` si tiene prueba y CI en verde.
   - Un commit sin push: `git pull --rebase` y push normal.
5. **CI en rojo** en tu rama de trabajo o en `main`: arreglarlo es la siguiente pieza, antes que cualquier otra.
6. **Figma:** `whoami` (plan y asiento) y `get_design_context` de `79:5` para confirmar los ids (§4).
7. **Mira las V-xx.** En `DECISIONES.md` §1, una V-xx está **resuelta** solo si la columna «Paula cambia a:» tiene
   texto o hay un commit/mensaje de Paula que la responde. Si está vacía, sigue abierta y sus piezas no se tocan.
8. **Elige pieza:** la primera `[ ]` de `COLA.md` cuyo «Depende de» esté todo en `[x]` y cuyo «Bloqueada por» esté vacío o
   resuelto. Las primeras, en el orden de `COLA.md`, son las de la fase 6: F6-05, F6-01a…F6-04a, SEED-01, S10-SP, TK-*, MG-00.
9. **Reserva la pieza:** agrega en §11 una fila con hora, tu nombre y cuenta, y la pieza «en curso»; commit
   `infra: tomar <ID>` y push. Así nadie toma la misma.
10. **Lee la spec de la pieza** (sección y parte 9) antes de escribir código.

## §8. Ciclo de una pieza (`PLAN.md` fase 7, «Cada pieza»)

1. **Lee su spec**: medidas, tokens, textos literales, ids de nodo y la tabla «capa → `data-testid`».
2. **Comprueba con el conector** los nodos de la pieza: `get_design_context` en claro y una muestra de otro tema.
3. **Implementa.** Pon cada `data-testid` que pide la spec. Colores solo por token (`tokens.css`), nunca hex sueltos.
   Morado y cian nunca en el mismo control; donde el Figma los junte, tinta `#0F2A33`; el cian solo como relleno, con
   texto `#0B2A2E`.
4. **Pruebas del módulo** (Vitest/`cargo test`) y la **geometría** de sus pantallas (Playwright contra la huella JSON:
   ±2 px en cajas, color exacto por token, misma fuente, mismo texto; 1200×800 y 960×600).
5. **Una comparación** con `get_screenshot` del nodo frente a la app. Si hay diferencias, corrígelas dentro de la pieza:
   **máximo dos vueltas**. Lo que siga distinto va a `DECISIONES.md` (fila nueva, «Paula cambia a:» vacía) o a una pieza
   nueva al final de `COLA.md`.
6. **Commit** (§6 regla 2), `git pull --rebase`, push, y marca `[x]` en `COLA.md` y «Verde» en sus filas de
   `TRAZABILIDAD.md` cuando la CI quede en verde. Lo que no se puede automatizar se marca «Manual».

**Tallas** (`PLAN.md`): S ≈ 10 % del límite de 5 h, M ≈ 25 %, L ≈ 45 %. Si una L no te cabe en lo que te queda, no la
empieces: toma una S o una M.

## §9. Al irte (o cuando te quede poco cupo)

Hazlo **antes** de que se acabe el límite: con menos de ~15 % de cupo, deja de construir y cierra.

1. **Deja un commit que compile.** Si la pieza está a medias y no hay un punto que compile, no la subas a medias:
   guárdala con `git stash push -m "<ID> a medias"` en tu máquina, o súbela en una rama aparte
   `paso-NN-<ID>-a-medias` (nunca a una rama que otros usan) y nómbrala en tu fila.
2. **Llena tu fila** en la bitácora de abajo (reemplaza «en curso» por lo real):
   fecha y hora (UTC-5), quién y cuenta, rama y punta (`git rev-parse --short HEAD`) con o sin push, piezas cerradas `[x]`,
   pieza a medias (qué falta, archivos, pruebas en rojo con su mensaje), estado de la CI, cupo de Figma gastado,
   decisiones nuevas para Paula (ID de la fila en `DECISIONES.md`) y siguiente pieza.
3. **Commit** `infra: dejar el traspaso de <nombre>` y push.

## §10. Qué hacer si…

- **`main` o la rama de trabajo están en rojo:** la siguiente pieza es arreglarlo. No sigas la cola con la CI rota.
- **Tu pieza depende de una decisión abierta:** no la construyas ni inventes el valor. Salta a la siguiente pieza libre
  y anota la pregunta en tu fila. Las V-01..V-07 se respondieron el 27-nov (§12); si aparece una nueva, va así.
- **`git pull --rebase` da conflicto en un archivo compartido:** conserva los dos bloques (cada pieza tiene el suyo);
  si no es obvio, para y pregunta en el grupo. Nunca resuelvas con push con fuerza.
- **El spike S10 (notificación de Windows con botones) falla:** ya está decidido (V-03): solo aviso en la app. Escribe el
  resultado del spike en `DECISIONES.md` y sigue con EC-15r/EC-15 con esa decisión.
- **Se acaba tu cupo de Figma:** para de abrir nodos y trabaja con las huellas JSON y las specs, que traen los valores
  medidos. Anótalo en tu fila.
- **Un comando se bloquea por el guardia** (en los perfiles que lo tienen): no lo esquives ni lo debilites. Deja el
  comando exacto en tu fila para que lo corra una persona.
- **La spec y el Figma no coinciden:** gana el Figma (§1, orden de autoridad); anótalo en `DUDAS.md` y, si cambia una
  regla, en `DECISIONES.md`.
- **No sabes si algo está en el alcance:** si no está en un CA, ET, contrato, modelo o el Figma, no se hace.

## §11. Bitácora de traspasos

La **última fila manda**. Una fila por sesión: se abre al tomar la pieza (§7 paso 9) y se completa al irse (§9).

| Fecha y hora (UTC-5) | Quién y cuenta | Rama y punta | Cerradas `[x]` | A medias (falta, archivos, pruebas en rojo) | CI | Cupo Figma | Decisiones para Paula | Siguiente |
|---|---|---|---|---|---|---|---|---|
| 2026-11-27 (ejemplo de formato) | Ana, cuenta B | `paso-45-documentos-rediseno` @ `abc1234`, con push | F6-05, F6-01a | TK-01: falta la sección de Rosa en `tokens.css`; `tokens_cuatro_temas` en rojo | verde | 38 de 200 | fila nueva D-31 en `DECISIONES.md` | TK-01 |
| 2026-11-27 | Documentos (fases 0-3) | `paso-45-documentos-rediseno` @ `0fd1427`, con push; PR #69 en borrador | Fases 0-3 (documentos) | Faltan `LEEME.md` y `PRUEBAS_Y_CIERRE.md` (F9-02); V-01..V-07 respondidas el 27-nov | — | — | — | F6-05 (primera de `COLA.md`) |
| 2026-11-27 14:52 a 16:19 | JDiegoG12 (Claude Code, cuenta de Figma con asiento Full en equipo Education) | `paso-46-herramientas-prueba` @ `7665f30`, con push; sin PR | F6-05, F6-01a, F6-04a, F6-02, F6-03 (fase 6 completa) | Ninguna. Ojo: `8c8e639` no compila con `tsc -b`; lo corrige `995e490`. Al verificar en local corre también `build` (`tsc -b` revisa las pruebas de `src/`). Para quien sigue: las pruebas de tokens (`src/ui/tema/tokens_cuatro_temas.test.ts`) y de movimiento (`src/ui/tema/movimiento.test.ts`, `e2e/ANIMACIONES.spec.ts`) tienen una lista `PENDIENTES`: cada pieza TK-* o AN-* borra sus líneas al cerrar. Cada pantalla nueva registra sus filas `data-testid` en `e2e/geometria/pantallas.ts` y las mide con `compararPantalla` (`e2e/geometria/arnes.ts`). `pnpm --filter desktop comparar` deja la evidencia en `.trabajo/comparacion/` | verde (`7665f30`) | 1 de 200 (`whoami`); `79:5` sin comprobar: es una página entera y §4 prohíbe leerla con `get_metadata` | fila nueva FC-HUELLAS en `DECISIONES.md` §7 (solo 57 huellas son completas; F6-02 mide con la spec cuando la huella no trae caja) | SEED-01 (M); luego S10-SP o C3-01 |
| 2026-11-27 16:40 a 17:02 | JDiegoG12 (Claude Code) | `paso-47-siembra` @ `5dff077`, con push; sin PR (la fase 6 se fusionó en `main` con el PR #70, `fd3ebb6`) | SEED-01 | Ninguna. Bloques por área sembrados en `errores.rs`, `messages.rs`, `tokens.css`, `marco.css`, `contratos.md` y `DUDAS.md`: cada pieza escribe solo en el suyo. Sin Postman: no hay API HTTP (anotado en `DUDAS.md`, P47). **C3-01** cierra unos «cambios locales» que no están en git ni en ninguna rama: lo cierra quien los tenga en su máquina. **S10-SP** necesita Rust y Windows para correr el spike: esta máquina no tiene Rust | verde (`5dff077`) | 0 | — | TK-01 (M, libre); C3-05 y C3-06 (S, libres); S10-SP en una máquina con Rust |
| 2026-11-27 17:20 a 17:45 | JDiegoG12 (Claude Code) | `paso-48-temas-y-tokens` @ la punta, con push; sin PR (SEED-01 se fusionó en `main` con el PR #71, `e6a44ce`) | TK-01 | Ninguna. **TK-02 bloqueada por V-08** (nueva, `DECISIONES.md` §1): Rosa y Enfoque no tienen plantilla en el catálogo ni sus tres colores definidos, y el código reconoce un tema de Windgets por esos tres colores. De TK-02 dependen TK-01v, L4-08 y PW-01 | verde (`cf9f2e1`) | 0 | **V-08** para Paula | TK-03 (M) o TK-05 (M), libres; TK-04 (S) necesita las fuentes Quicksand y Space Grotesk |
| 2026-11-27 18:01 a 18:15 | JDiegoG12 (Claude Code) | `paso-49-radios-trazos-sombras` @ `b9de2ae`, con push; PR del bloque abierto (TK-01 se fusionó en `main` con el PR #72, `712dfd4`) | TK-03 | Ninguna. Los tokens de §2 y §4 de `TEMAS_Y_TOKENS.md` están en el bloque TK-03 de `tokens.css` (nombres `--wg-radio-*`, `--wg-trazo-*`, `--wg-sombra-*`, `--wg-separacion-foco`, `--wg-radio-anillo-foco*`); `aplicarTokens` escribe `--wg-sombra-color`. Ningún control los usa aún: cada pieza los aplica a sus controles (sin geometría propia en TK-03, no hay pantalla nueva). La forma del widget (Rectas/Base/Redondas) la aplica PW-11 sobre `--wg-radio-widgets`. TK-05 cambia `--wg-radio`, `--wg-borde-ancho` y `--wg-sombra` (§8.3). TK-02 sigue bloqueada por V-08 | verde en `/verificar` (lint, build, tipos, Vitest 1147); CI del PR | 0 | — (V-08 sigue abierta) | TK-05 (M, libre); TK-04 (S) necesita las fuentes |
| 2026-11-27 18:20 a 18:45 | JDiegoG12 (Claude Code) | `paso-50-tokens-valores` @ `972a9b4`, con push; PR del bloque abierto (TK-03 se fusionó en `main` con el PR #73, `93b9363`) | TK-05 | Ninguna. Anotado como **RD-107** en `docs/rediseno.md` (contradice HE-02-HU06-ET05: tamaños ahora 12, 14 y 18 px; y el color de la opción elegida de RD-99, que pasa a `seleccion`). Los trazos que eran `--wg-borde-ancho` × 2 quedan fijos en 2 px (`--wg-trazo-seleccion`) para no engrosarse con el trazo de 1,5. `--wg-mensaje-error` sigue solo para el botón destructivo principal (RD-72, P44-417). Dos dudas nuevas en `DUDAS.md` (P47): relleno de estado de los temas derivados y fuente del tema por defecto (Rubik, sin cambio). En `tokens_cuatro_temas.test.ts` solo quedan las líneas de TK-02 | verde en `/verificar` (lint, build, tipos, Vitest 1159, Playwright 85); CI del PR | 0 | Las dos dudas de TK-05 (`DUDAS.md` P47); V-08 sigue abierta | C3-05 o C3-06 (S, libres); TK-06 (M, V-04 ya respondida); TK-04 necesita las fuentes |
| 2026-11-27 18:50 a 19:20 | JDiegoG12 (Claude Code) | `paso-51-ojos-y-clima` @ `59f2c52`, con push; PR del bloque abierto (TK-05 se fusionó en `main` con el PR #74, `0db10ff`) | C3-05 | Ninguna. Anotado como **RD-108**. `OjosDeWindi` dibuja los ojos en las coordenadas del Windi de 48 (prop `estado`: `reposo`, `escribiendo`, `cerrados`); nuevo `DibujoDeWindi` (cuerpo `#FFCA22` con trazo `borde`, boca, ojos) en `ui/OjosDeWindi/`. Sin el cuerpo, los ojos `#27152B` no se verían en los temas oscuros, así que el botón flotante, la cabecera del panel y el widget usan ya el dibujo, con sus tamaños de antes (28 y 64). **Para C3-03 y WI-*:** el botón de 48, las ondas, el punto de propuesta, quitar el dibujo de la cabecera (MB-05 «sin ojos en la cabecera») y pasar `estado="cerrados"` sin conexión o con error. Sin huella JSON del nodo: la geometría de los ojos se mide en Vitest contra F0b §3 y los trazos del Figma | verde en `/verificar` (lint, build, tipos, Vitest 1169, Playwright 85); CI del PR | 4 llamadas (`create_session`, `get_metadata` y dos `get_design_context` de `2004:334`) | — | C3-06 (S, libre); TK-06 (M) |
| 2026-11-27 19:30 a 19:50 | JDiegoG12 (Claude Code) | `paso-52-iconos` @ `e8cc5ec`, con push; PR del bloque abierto (C3-05 se fusionó en `main` con el PR #75, `121592e`) | C3-06 | Ninguna. Se construyó MB-28 (el título «Íconos del clima» de `COLA.md` no coincide con su spec; los del clima siguen en P43b-407; anotado en `DUDAS.md`). Anotado como **RD-109**. Íconos nuevos en `ui/Iconos`: `IconoSincronizado`, `IconoSinConexion`, `IconoSincronizando` (giro, dibujo neutro en `DUDAS.md`); `IconoAlerta` redibujado del Figma. Ninguna pantalla usa aún los tres nuevos: los pone el indicador (MB-04). `movimiento.test.ts`: una línea nueva en `PENDIENTES` para AN-06 (`.wg-icono--girando` con 1s linear hasta que existan `--dur-giro` y `--ease-lineal`) | verde en `/verificar` (lint, build, tipos, Vitest 1185, Playwright 85); CI del PR | 3 llamadas (`get_design_context` de `2003:187`, `2251:4951`, `80:57`) | Las dos de C3-06 en `DUDAS.md` | TK-06 (M); TK-04 necesita las fuentes |
| 2026-11-28 02:42 a 03:00 | JDiegoG12 (Claude Code) | `paso-53-movimiento` @ `c8c1d98`, con push; PR del bloque abierto (C3-06 se fusionó en `main` con el PR #76, `faef3a4`) | TK-06 | Ninguna. Tokens de `ANIMACIONES.md` §3 en un bloque `:root` TK-06 de `tokens.css` (`--dur-*`, `--ease-*`, `--mov-*`); ningún control los usa aún: los aplican AN-01 a AN-07. Regla 10: un solo bloque `prefers-reduced-motion` en `tokens.css` (los `--mov-*` a 0, `--dur-corto` y `--dur-medio` a 100 ms, `animation: none` en los lazos); los cuatro bloques sueltos que había (aviso, carga, «Sincronizando…», ojos) se juntaron en él, sin cambio a la vista. Quitar `transform` de los FLIP, la perilla y el progreso (regla 10 c) queda para la pieza AN de cada uno, en ese mismo bloque. En `movimiento.test.ts` salen las 14 líneas de TK-06; quedan las de AN-02, AN-06 y AN-07. `ANIMACIONES.spec.ts` no tenía líneas de TK-06. La fila de reserva decía 27-nov: ya era 28-nov en Colombia | verde en `/verificar` (lint, build, tipos, Vitest 1190, Playwright 85); CI del PR | 0 | — | AN-01, AN-03, AN-06 o AN-07 (ya sin bloqueo de TK-06); TK-04 necesita las fuentes |
| 2026-11-28 03:18 a 03:30 | JDiegoG12 (Claude Code) | `paso-54-carga` @ `245ab8d`, con push; PR del bloque abierto (TK-06 se fusionó en `main` con el PR #77, `c3e5b0d`) | AN-06 | Ninguna. Anotado como **RD-110** (cambia HE-13-HU02-ET15: el indicador visible de carga espera 200 ms; el título y `aria-busy`, de inmediato). A-32: nuevo `ui/Esqueleto` (`Esqueleto` y `useEsqueleto`, retraso 200 ms y permanencia 300 ms) en `screens/reports/Seccion.tsx`, con la forma del Figma `217:16400` dada en `ANIMACIONES.md` (sin llamada al Figma); el giro `.wg-cargando` se quitó de `tokens.css` (era su único uso). A-36: el texto del indicador lleva `key` por estado y entra con fundido (`@starting-style`). A-31: `.wg-icono--girando` con `--dur-giro` y `--ease-lineal`. A-33: solo prueba (ya no se movía). En `movimiento.test.ts` quedan las líneas de AN-02 y AN-07. Dos dudas en `DUDAS.md` (retraso como montaje; giro de carga sin uso) | verde en `/verificar` (lint, build, tipos, Vitest 1203, Playwright 87); CI del PR | 0 | Las dos de AN-06 en `DUDAS.md` | AN-07 (S), AN-01 o AN-03 (M); TK-04 necesita las fuentes |
| 2026-11-28 03:47 a 03:55 | JDiegoG12 (Claude Code) | `paso-55-calendario-y-windi` @ `081e05c`, con push; PR del bloque abierto (AN-06 se fusionó en `main` con el PR #78, `a02ad0e`) | AN-07 | Ninguna. Anotado como **RD-111**. A-20: hover `superficie_baja` (E18) del día en `screens/calendar/calendario.css`, mensual y semanal, sin tocar los días con estado. A-21 y A-22b: solo pruebas (ya no se movían). A-22: `OjosDeWindi` termina el ciclo abierto hasta `animationiteration` (con «reducir movimiento», se quita ya) y el lazo usa los tokens; la prueba en vivo de A-22 queda en Vitest (en el IPC simulado Windi responde al instante). A-24: `@starting-style` en `.wg-windi__mensaje`. A-37: solo la transición de opacidad del campo; el estado «Sin conexión» (0,5 y 0,4) es de WI-04 y la opacidad de «Enviar», de AN-03 (dudas en `DUDAS.md`). En `movimiento.test.ts` solo queda la línea de AN-02 | verde en `/verificar` (lint, build, tipos, Vitest 1212, Playwright 91); CI del PR | 0 | Las dos de AN-07 en `DUDAS.md` | AN-01 o AN-03 (M, libres); AN-05 espera V-05; TK-04 necesita las fuentes |
| 2026-11-28 04:00 a 04:30 | JDiegoG12 (Claude Code) | `paso-56-ventanas-y-menus` @ `2b86386`, con push; PR del bloque abierto (AN-07 se fusionó en `main` con el PR #79, `87a217f`) | AN-01 | Ninguna. Sin commit de reserva (se olvidó; la pieza no la tenía nadie). Anotado como **RD-112**. Nuevo `ui/movimiento/useSalidaAnimada.ts`: `useSalidaAnimada` (menú ⋮ y calendario flotante de `SelectorFecha`), `useEntradaAnimada` y `salirConCopia` (ventana emergente: la desmonta quien la abre, así que sale una copia inerte; duda en `DUDAS.md`). A-02b: velo transparente en la ventana apilada. Pruebas ajustadas: cuatro de `VentanaEmergente.test.tsx` esperan con `waitFor` a que se quite la copia (§7); las de `MenuDeAcciones` y `Confirmacion` pasan sin cambios porque lo que sale queda fuera del árbol accesible. **Para AN-02:** el aviso puede usar el mismo hook | verde en `/verificar` (lint, build, tipos, Vitest 1226, Playwright 95); CI del PR | 0 | Las dos de AN-01 en `DUDAS.md` | AN-03 (M, libre); AN-02 espera C3-04; AN-04 espera V-06; TK-04 necesita las fuentes |
| 2026-11-28 05:18 a 05:40 | JDiegoG12 (Claude Code) | `paso-57-hover-y-foco` @ `7ae8c73`, con push; PR del bloque abierto (AN-01 se fusionó en `main` con el PR #80, `f810c9a`) | AN-03 | Ninguna. Anotado como **RD-113**. Bloque AN-03 en `tokens.css` (una `transition` por control de la tabla de §7, `:active` en `--dur-instante`, anillo transparente de base, hover E1 con `:where`, hover del campo, mensaje con fundido, perilla con `transform` y `--wg-recorrido-perilla` en `tokens.css`, `marco.css` y `configuracion.css`); contorno de la tarjeta en `kanban.css`. **Corrige TK-06:** el bloque único de «reducir movimiento» iba antes que las reglas de los lazos y perdía por orden; sus reglas llevan ahora `:root` delante (prueba nueva en vivo en `ANIMACIONES.spec.ts`, que inserta los lazos). Tres ayudas `estilo` de e2e (`rediseno-botones`, `-marco`, `-widgets`) esperan el fin de las transiciones del elemento antes de leer. Dos dudas en `DUDAS.md` (hover de las variantes; listas que suman AN-05 y WI-04) | verde en `/verificar` (lint, build, tipos, Vitest 1255, Playwright 100); CI del PR | 0 | Las dos de AN-03 en `DUDAS.md` | Ver `TRASPASO.md` §5: L4-02, L4-03, L4-04, L4-10, AN-05 y AN-04 libres (V-05 y V-06 respondidas en §12); AN-02 espera C3-04 y TK-06v espera AN-02 |
| 2026-11-28 10:46 a 12:21 | JDiegoG12 (Claude Code en la nube) | `claude/gallant-einstein-aidcig` @ la punta, con push; sin PR (esta sesión solo puede empujar a esa rama) | L4-02, L4-04, CF-03, L4-03, L4-10, L4-05, EC-12, L4-11 (**RD-126**), L4-12 (**RD-127**), EC-13 (**RD-128**), EC-03 (**RD-129**), L4-13 (fila FC-L413 en `DECISIONES.md` §7), TK-04 (fuentes: Nunito 500/600/700, Quicksand y Space Grotesk 400/500/700 desde `@fontsource`), CF-03r, CF-04r, CF-04 (**RD-125**), AC-10r, PW-07r (Rust: R25, R05, R14 y R20 con su código y mensaje; `cargo test` 1139), AC-01 (**RD-123**: las pantallas de cuenta toman los tokens de «Windgets claro» u «oscuro» en su raíz; `cuenta.css` sin hex) | **AC-02 a medias** (sin código a medias): hecho lo que no es geometría (**RD-124**: ejemplo y contador del correo, `data-testid`); la geometría pasa a la pieza nueva **AC-ESC** (L, al final de `COLA.md`), que reescala todas las pantallas de cuenta a la vez.  **AN-04 a medias, sin código a medias:** A-08 y A-12 hechos y subidos (**RD-122**); A-10 y A-11 (panel de Windi) esperan a Paula (`ANIMACIONES.md` §8, punto 5; `DUDAS.md`), por eso AN-04 sigue `[ ]`. L4-05 (**RD-121**): el calendario no borra la fecha al pulsar dos veces y devuelve el foco al botón; sin rango (ninguna HU lo fija). L4-10 en tres commits: barra (**RD-118**, 176 de ancho, `marco`/`sobre_marco`, opción actual en `detalle`, aviso `PREFERENCIA_MENU_NO_GUARDADA`), disposición y encabezado (**RD-119**, contenido sobre `fondo`, tarjeta radio 8 con borde `linea` en y = 104) e indicador (**RD-120**, una línea con ícono y «· N pendientes»). Anotados como **RD-114** (botón), **RD-115** (interruptor: una sola regla de 44 × 24 en `tokens.css`), **RD-117** (campo de texto: 36, radio 9, `superficie`, `borde_campo`, error 2 `error` con ícono de 16) y **RD-116** (inicio automático: descripción, avisos en la píldora de la ventana, ruta R06 con el texto nuevo `NO_PUDIMOS_LEER_EL_INICIO_AUTOMATICO` en el bloque CF de `messages.rs`). `tokens.css`: el Principal con el puntero encima conserva `accion` y lleva la capa `tinta` al 14 % como sombra interior (`--wg-capa-puntero`), sombra `--wg-sombra-boton`; `marco.css` ya no pisa el deshabilitado ni el foco del botón. `wg-boton--peligro` (confirmación roja) queda para **L4-07** y el respaldo del Destructivo para **TK-02** (las dos en `DUDAS.md`). En esta máquina hay Node 22 y Rust, sin Docker en marcha: se verifica directo (para Rust hubo que instalar `libwebkit2gtk-4.1-dev` y `libgtk-3-dev` con `apt-get`); Playwright necesita `launchOptions.executablePath: '/opt/pw-browsers/chromium'` (config temporal, no se sube) | verde en local (lint, build, tipos, Vitest 1255, Playwright 125, `cargo test`); sin CI de PR | 0 | Las de L4-02, L4-03 y CF-03 en `DUDAS.md` (el texto PROPUESTA de R06 es para Paula) | AC-02 a AC-09 (ya sin AC-01); AN-05 (M); CF-05: sus textos ya están (RD-120), pero ocultar el indicador mientras hay aviso y el aviso G1f con «Reintentar» esperan el área de avisos nueva (C3-01, L4-01); CF-01: la fila Densidad espera CF-02 y MG-00 |
| 2026-11-28 17:28 | Codex | `paso-60-migracion-0013` @ `9777dcb` | MG-00 | Migración 0013 verificada en PostgreSQL y SQLite, incluida la actualización desde P59 | CI #570 verde sobre `9777dcb` tras corregir el fallo de #569 | 0 | - | MG-02 implementada: PostgreSQL verifica los dos campos sincronizables. Pendiente CI y extensión Rust MG-03/MG-05 |
| 2026-11-29 13:00 a 13:40 | Claude Code (cuenta de Juan Vela) | `paso-60-migracion-0013` @ la punta, con push; PR en borrador | MG-02 (CI verde sobre `77e24a2`), EC-02 (**RD-130**: el velo de la ventana emergente usa `velo`), EC-14 (el aviso del wallpaper es de la ventana principal; prueba en `Capa.test.tsx`), AC-10 (**RD-131**: manejador único de `session.expired` y EV-01 `token_expired`; `SesionVencida.test.tsx`, 16 casos) | Ninguna. Los commits locales de Codex posteriores a `77e24a2` (restricciones de la 0013, cierre de EC-02/EC-14 y el inicio de AC-10) nunca llegaron a GitHub; se rehicieron aquí desde la rama remota. Si aparecen, **no** se suben encima: esta rama ya los cubre. SQLite 137 comprobaciones (restricciones de cada lista cerrada y densidad independiente de la vista de tarjetas). Dudas nuevas en `DUDAS.md`: EC-02 `capa-velo`, EC-14 píldora, AC-10 píldora y renovación del token | local: Vitest 1320, `tsc -b`, eslint y prettier de lo tocado; CI del PR | 0 | Las dos de AC-10 en `DUDAS.md` | MG-03 y MG-05 (Rust, `cargo` ya está en esta máquina), luego CF-02; AC-ESC, PL-01, WI-04, CF-01, AN-05 |
| 2026-11-29 13:55 a 14:30 | Claude Code | `paso-61-densidad` @ la punta, con push; PR en borrador | MG-03, MG-05, CF-02 (**RD-132**) | Ninguna. `preference_get` devuelve `app_density`; `preference_set` recibe `PreferenceUpdate` (los dos campos opcionales) y guarda solo los que llegan; EV-26 lleva las dos. `Segmentado` acepta `testId` (grupo y opción) y `etiquetaOculta`. `crearNucleo` responde `preference_get` por defecto. La geometría de la fila (838,126; 184×36) y la tarjeta de 326 quedan para CF-01. **En esta máquina `cargo` no compila**: el Control de aplicaciones de Windows bloquea los build scripts de `target/` (os error 4551); Rust se verificó en la CI | verde en la CI de `17afaba` (cargo test, clippy, tipos); local: Vitest 1327, `tsc -b`, eslint | 0 | Tres de CF-02 en `DUDAS.md` (lectura fallida, «Reintentar», pedido vacío) | CF-01 (ya sin CF-02), PL-DENS (necesita PL-03), MG-06 |
| 2026-11-29 14:50 a 15:40 | Claude Code | `paso-62-configuracion` @ la punta, con push; PR en borrador (P61 se fusionó en `main` con el PR #85, `1878806`) | CF-01 (**RD-133**) | Ninguna. La tarjeta del marco lleva `data-pantalla` y en Configuración mide `min(842, zona − 48)` × 326 sin relleno; las filas van en posición absoluta con los controles en las y de la huella. `configuracion-inicio` pasa a `configuracion-fila-inicio` (spec). Playwright corre ya en esta máquina: `node node_modules/@playwright/test/cli.js install chromium` y Vite a mano en el 1420 (`node node_modules/vite/bin/vite.js --port 1420`). Sin acceso al archivo de Figma desde esta cuenta (`create_session` rechazado): TRAZABILIDAD sigue en «Pendiente» | local: Vitest 1328, Playwright 137, `tsc -b`, eslint, prettier; CI del PR | 1 (rechazada) | Las cuatro de CF-01 en `DUDAS.md` | MG-06 (Rust), CF-05/CF-06 (esperan C3-01 y L4-01) |
| 2026-11-29 15:50 a 16:45 | Claude Code | `paso-63-borrador-tema` @ la punta, con push; PR en borrador (P62 se fusionó en `main` con el PR #86, `88bd639`) | MG-06 | Ninguna. `ThemeContent` lleva `widget_shape`, `widget_shadow`, `background_dim` y `background_blur_px`; `theme_draft_update` los valida (tres códigos nuevos con texto PROPUESTA) y el guardado los escribe con su tipo (`guardado::enlazar`). R19 con `draft.not_open` y `widget.not_configurable`. `theme_apply` ya copia las columnas (misma lista): a MG-07r le falta su prueba. `layout_preset` queda para PW-13. Ver `TRASPASO.md` (reescrito) | verde en la CI de `9cf0e57` (cargo test, clippy, tipos); local: Vitest 1328, `tsc -b` | 0 | Cuatro de MG-06 en `DUDAS.md` (textos de R19 para Paula) | MG-06t, MG-07r |
| 2026-11-29 16:05 a 16:20 | Claude Code (cuenta de Sofii141) | `paso-64-tema-ts` @ la punta, con push; PR en borrador #88, apilado sobre `paso-63-borrador-tema` (#87, sin fusionar) | MG-06t, MG-07r, MG-07 | Ninguna. Solo pruebas: `src/ipc/temas.test.ts` (10 casos) y dos `mg_07r_*` en `pruebas_de_apariencia.rs`; el código de producción ya cumplía desde MG-06. En esta máquina (`D:\Documentos\GPI\windgets`) Rust se verifica en Docker (`TRASPASO.md` §3) | local: `cargo test` 1156, `fmt` y clippy en Docker (sobre `09209d2`), Vitest 1338, lint, build; CI de #88 en verde sobre `079bece` | 0 | — | AN-05 o PL-01 |
| 2026-11-29 16:25 a 16:40 | Claude Code (cuenta de Sofii141) | `paso-65-arrastre` @ la punta, con push; PR en borrador #89, apilado sobre `paso-64-tema-ts` (#88) | AN-05 (**RD-134**) | Ninguna. `ui/movimiento/asentar.ts` (FLIP con `wg-asentando`) sirve para otros asentamientos. Queda anotado en `DUDAS.md` un defecto anterior: la tarjeta que se arrastra a otra columna del Kanban queda recortada por la lista. Falta probar a mano la edición en el escritorio de Windows | local: Vitest 1357, lint, build, `tsc -b`; Playwright 142 de 143 (`rediseno-cuenta` RD-19 falló una vez y pasó al repetir); CI de #89 en verde sobre `3bff975` | 0 | Cinco de AN-05 en `DUDAS.md` | PL-01 (M) o PW-12r (L) |
| 2026-11-29 16:40 a 17:00 | Claude Code (cuenta de Sofii141) | `paso-66-recorte-kanban` @ `415a51a` más esta fila, con push; PR en borrador #90, apilado sobre `paso-65-arrastre` (#89) | Fuera de `COLA.md`: la tarjeta arrastrada ya no queda recortada por la lista del Kanban (**RD-135**; cierra la entrada de AN-05 en `DUDAS.md`) | Ninguna. Se trabajó en un worktree aparte (`D:\Documentos\GPI\windgets-paso-66`). Al fusionar #89, cambiar la base de #90 a `main` | local: lint, build, Vitest 1358, Playwright 149; CI de #90 sin revisar | 0 | — | PL-01 (M) o PW-12r (L) |
| 2026-11-29 17:55 a 18:17 | Claude Code (cuenta de Sofii141) | `paso-67-planificador` @ la punta, con push; PR contra `main` | PL-01 (**RD-136**; el `[x]` entra con la fusión, que solo se hace con la CI en verde) | Ninguna. La línea de inserción queda para PL-01a y «Nueva tarjeta» en el encabezado para C3-02. El Núcleo simulado recuerda el alias de quien inició sesión. El Planificador diario ya no lleva la tarjeta del marco. P66 (#90, otra sesión) corrigió el recorte del Kanban | local: Vitest 1362, Playwright 152, `cargo test` 1156, `fmt`, clippy, lint y build | 0 | Siete de PL-01 en `DUDAS.md` (texto de `PERFIL_NO_DISPONIBLE`, fila, vacío) | PL-01br, PL-01c o PL-01ar |
| 2026-11-29 18:19 a 18:28 | Claude Code (cuenta de Sofii141) | `paso-68-arrastre-planificador` @ la punta, con push; PR contra `main` (P67 se fusionó con el PR #91, `463b7aa`) | PL-01ar (el `[x]` entra con la fusión, que solo se hace con la CI en verde) | Ninguna. Para generar los tipos con Docker, `cargo test` se corre desde `apps/desktop/src-tauri` (`TRASPASO.md` §3) | local: `cargo test` 1158, `fmt`, clippy, Vitest 1362, lint, `tsc -b` | 0 | Una de PL-01ar en `DUDAS.md` (código y texto de la hora que no existe) | PL-01a, PL-01br o PL-01c |
| 2026-11-29 18:28 a 18:43 | Claude Code (cuenta de Sofii141) | `paso-69-proximas` @ la punta, con push; PR contra `main` (P68 se fusionó con el PR #92, `9f7c1f7`) | PL-01c (**RD-137**; el `[x]` entra con la fusión, que solo se hace con la CI en verde) | Ninguna. Además, arreglo de foco en `VentanaPrincipal` (RT-02): al cerrar cualquier ventana el foco se perdía en `body`; jsdom no lo ve, se prueba en Playwright. Lo que sigue en la cola: PL-01a (arrastre, ya con PL-01ar), PL-01br (Rust: `date` en `planner_get_today`) y PL-01b (mini calendario, debajo del panel) | local: Vitest 1367, Playwright 154, `cargo test` 1158, `fmt`, clippy, lint y build | 0 | Tres de PL-01c en `DUDAS.md` (textos PROPUESTA) | PL-01a o PL-01br |
| 2026-11-29 18:44 a 18:54 | Claude Code (cuenta de Sofii141) | `paso-70-planificador-fecha` @ la punta, con push; PR contra `main` (P69 se fusionó con el PR #93, `a01fec1`) | PL-01br (el `[x]` entra con la fusión, que solo se hace con la CI en verde) | Ninguna. En esta máquina `rediseno-cuenta.spec.ts` (RD-19 y RD-21) falla a veces al correr toda la tanda y pasa solo; la CI pasa | local: `cargo test` 1161, `fmt`, clippy, Vitest 1367, Playwright 153 de 154 (RD-19, intermitente), lint y build | 0 | Una de PL-01br en `DUDAS.md` | PL-01b (mini calendario, ya libre) o PL-01a (arrastre) |
| 2026-11-29 18:57 a 19:08 | Claude Code (cuenta de Sofii141) | `paso-71-arrastre-planificador` @ la punta, con push; PR contra `main` | PL-01a (el `[x]` entra con la fusión, que solo se hace con la CI en verde) | Ninguna. `useArrastreDeLaLista` repite el patrón de AN-05 (retener y asentar). `dnd-kit` agrega una región con rol de estado: las pruebas miran los mensajes sin ella | local: Vitest 1383, Playwright 157, lint, build y `tsc -b` | 0 | Dos de PL-01a en `DUDAS.md` | PL-01b o PL-02 |
| 2026-11-29 19:08 a 19:25 | Claude Code (cuenta de Sofii141) | `paso-72-mini-calendario` @ la punta, con push; PR contra `main` | PL-01b (el `[x]` entra con la fusión, que solo se hace con la CI en verde) | Ninguna. Con esto PL-01 y sus partidas quedan hechas. `PLANIFICADOR_NO_CARGA` cubre también la primera lectura | local: Vitest 1390, Playwright 159, `cargo test` 1161, clippy, lint y build; `cargo fmt` aplicado | 0 | Tres de PL-01b en `DUDAS.md` | PL-02 (Tablero Kanban) |
| 2026-11-29 19:26 a 19:40 | Claude Code (cuenta de Sofii141) | `paso-73-tablero` @ la punta, con push; PR contra `main` | PL-02 (el `[x]` entra con la fusión, que solo se hace con la CI en verde) | Ninguna. `abrirPantalla` espera el esqueleto del tablero. `rediseno-cuenta.spec.ts` (RD-19, RD-21) sigue intermitente en esta máquina | local: Vitest 1401, Playwright 164 de 165 (RD-21, intermitente), `cargo test` 1161, `fmt`, clippy, lint y build | 0 | Tres de PL-02 en `DUDAS.md` | PL-03 (Calendario) |
| 2026-11-29 19:45 a 20:00 | Claude Code (cuenta de Sofii141) | `paso-74-calendario` @ la punta, con push; PR contra `main` | PL-03 (el `[x]` entra con la fusión, que solo se hace con la CI en verde) | Ninguna. `rediseno-cuenta.spec.ts` (RD-21) sigue intermitente en esta máquina | local: Vitest 1420, Playwright 166 de 167 (RD-21, intermitente), `cargo test` 1161, `fmt`, clippy, lint y build | 0 | Cinco de PL-03 en `DUDAS.md` | PL-04 (Panel del día) |
| 2026-11-29 20:01 a 20:14 | Claude Code (cuenta de Sofii141) | `paso-75-panel-del-dia` @ la punta, con push; PR contra `main` | PL-04 (el `[x]` entra con la fusión, que solo se hace con la CI en verde) | Ninguna. El núcleo simulado no emite `cards_changed` al crear desde el Calendario; la prueba vuelve a abrir el panel | local: Vitest 1423, Playwright 169, `cargo test` 1161, `fmt`, clippy, lint y build | 0 | Tres de PL-04 en `DUDAS.md` | PL-05 (Mes y año y «Escribir año») |
| 2026-11-29 20:15 a 20:26 | Claude Code (cuenta de Sofii141) | `paso-76-mes-y-anio` @ la punta, con push; PR contra `main` | PL-05 (el `[x]` entra con la fusión, que solo se hace con la CI en verde) | Ninguna. `rediseno-cuenta.spec.ts` (RD-19) sigue intermitente en esta máquina | local: Vitest 1431, Playwright 170 de 171 (RD-19, intermitente), `cargo test` 1161, `fmt`, clippy, lint y build | 0 | Tres de PL-05 en `DUDAS.md` | PL-06 (Agenda diaria) |
| 2026-11-29 20:27 a 20:36 | Claude Code (cuenta de Sofii141) | `paso-77-agenda` @ la punta, con push; PR contra `main` | PL-06 (el `[x]` entra con la fusión, que solo se hace con la CI en verde) | Ninguna. `tokens.css` alineaba arriba la cuadrícula: con los bloques nuevos dejaba de desplazarse sola; ahora ocupa el alto. `rediseno-cuenta.spec.ts` (RD-19) sigue intermitente en esta máquina | local: Vitest 1433, Playwright 173 de 174 (RD-19, intermitente), lint y build; sin cambios de Rust | 0 | Cuatro de PL-06 en `DUDAS.md` | PL-06t («Programar» por teclado) |
| 2026-11-29 20:37 a 20:45 | Claude Code (cuenta de Sofii141) | `paso-78-programar` @ la punta, con push; PR contra `main` | PL-06t (el `[x]` entra con la fusión, que solo se hace con la CI en verde) | Ninguna. `rediseno-cuenta.spec.ts` (RD-21) sigue intermitente en esta máquina | local: Vitest 1439, Playwright 174 de 175 (RD-21, intermitente), lint y build; sin cambios de Rust | 0 | Dos de PL-06t en `DUDAS.md` | PL-07 (Reportes) |
| 2026-11-29 20:42 a 20:55 | Claude Code (cuenta de Sofii141) | `paso-79-reportes` @ la punta, con push; PR contra `main` | PL-07 (el `[x]` entra con la fusión, que solo se hace con la CI en verde) | Ninguna. El núcleo simulado ahora responde los reportes. `rediseno-cuenta.spec.ts` (RD-21) sigue intermitente en esta máquina | local: Vitest 1445, Playwright 176 de 177 (RD-21, intermitente), `cargo test` 1161, `fmt`, clippy, lint y build | 0 | Cuatro de PL-07 en `DUDAS.md` | PL-08 (Más reportes) |
| 2026-11-29 20:55 a 21:10 | Claude Code (cuenta de Sofii141) | `paso-80-mas-reportes` @ la punta, con push; PR contra `main` | PL-08 (el `[x]` entra con la fusión, que solo se hace con la CI en verde) | `pnpm types:check` falla en Windows por las rutas con `\`; se corrió con las rutas corregidas (252 tipos iguales) y la CI lo repite | local: Vitest 1451, Playwright 179, `cargo test` 1172, `fmt`, clippy, lint y build | 0 | HE-13-HU06 nueva en `hu_v13.md` y cuatro de PL-08 en `DUDAS.md` | PL-09 (Etiquetas) |
| 2026-11-29 21:10 a 21:20 | Claude Code (cuenta de Sofii141) | `paso-81-etiquetas` @ la punta, con push; PR contra `main` | PL-09 (el `[x]` entra con la fusión, que solo se hace con la CI en verde) | Ninguna. El núcleo simulado ahora guarda las etiquetas que se crean | local: Vitest 1453, Playwright 180, `cargo test` 1172, `fmt`, clippy, lint y build | 0 | Tres de PL-09 en `DUDAS.md` | PL-10 (formularios de etiqueta y de columna) |
| 2026-11-29 21:21 a 21:31 | Claude Code (cuenta de Sofii141) | `paso-82-formularios` @ la punta, con push; PR contra `main` | PL-10 (el `[x]` entra con la fusión, que solo se hace con la CI en verde) | Ninguna. `rediseno-cuenta.spec.ts` (RD-21) sigue intermitente en esta máquina | local: Vitest 1454, Playwright 181 de 182 (RD-21, intermitente), `cargo test` 1172, `fmt`, clippy, lint y build | 0 | Una de PL-10 en `DUDAS.md` | PL-11 (Formulario de tarjeta) |
| 2026-11-29 21:28 a 21:41 | Claude Code (cuenta de Sofii141) | `paso-83-formulario-tarjeta` @ la punta, con push; PR contra `main` | PL-11 (el `[x]` entra con la fusión, que solo se hace con la CI en verde) | Ninguna. `rediseno-cuenta.spec.ts` (RD-19) sigue intermitente en esta máquina | local: Vitest 1456, Playwright 183 de 184 (RD-19, intermitente), lint y build; sin cambios de Rust | 0 | Dos de PL-11 en `DUDAS.md` | PL-12 (Detalle de tarjeta) |
| 2026-11-29 21:39 a 21:53 | Claude Code (cuenta de Sofii141) | `paso-84-detalle` @ la punta, con push; PR contra `main` | PL-12 (el `[x]` entra con la fusión, que solo se hace con la CI en verde) | Ninguna | local: Vitest 1456, Playwright 185, lint y build; sin cambios de Rust | 0 | Una de PL-12 en `DUDAS.md` | PL-13 (Mover a) |
| 2026-11-29 21:45 a 22:03 | Claude Code (cuenta de Sofii141) | `paso-85-mover-a` @ la punta, con push; PR contra `main` | PL-13 (el `[x]` entra con la fusión, que solo se hace con la CI en verde) | Ninguna. Se borró `tarjeta/MoverA.tsx`, que quedó sin uso. `rediseno-cuenta.spec.ts` (RD-19) sigue intermitente en esta máquina | local: Vitest 1457, Playwright 185 de 186 (RD-19, intermitente), lint y build; sin cambios de Rust | 0 | Una de PL-13 en `DUDAS.md` | PL-14 (confirmaciones) |
| 2026-11-29 21:55 a 22:11 | Claude Code (cuenta de Sofii141) | `paso-86-confirmaciones` @ la punta, con push; PR contra `main` | PL-14 (el `[x]` entra con la fusión, que solo se hace con la CI en verde) | Ninguna. `rediseno-cuenta.spec.ts` (RD-21) sigue intermitente en esta máquina | local: Vitest 1457, Playwright 185 de 186 (RD-21, intermitente), `cargo test` 1172, `fmt`, clippy, lint y build | 0 | Una de PL-14 en `DUDAS.md` | PL-EV32r (EV-32 en Rust); PL-15 espera WI-01 (bloqueada por C3-01) |
| 2026-11-29 22:03 a 22:22 | Claude Code (cuenta de Sofii141) | `paso-87-recordatorios` @ la punta, con push; PR contra `main` | PL-EV32r (el `[x]` entra con la fusión, que solo se hace con la CI en verde) | PL-EV32 (la vista) queda pendiente: el texto del aviso con la ventana enfocada no está definido | local: Vitest 1457, `cargo test` 1175, `fmt`, clippy, lint y tipos iguales | 0 | Una de PL-EV32r en `DUDAS.md` | EC-11 (Reproductor) |
| 2026-11-29 22:15 a 22:36 | Claude Code (cuenta de Sofii141) | `paso-88-reproductor` @ la punta, con push; PR contra `main` | EC-11, CF-06 (el `[x]` entra con la fusión, que solo se hace con la CI en verde) | Se arregló la prueba intermitente `rediseno-cuenta.spec.ts` (RD-19, RD-21): medía antes de que cargaran las fuentes | local: Vitest 1459, Playwright 187 de 187 en dos corridas seguidas, `cargo test` 1175, `fmt`, clippy, lint y build | 0 | Una de EC-11 en `DUDAS.md` | EC-05 (ver TRASPASO §4) |
| 2026-11-29 22:37 a 22:52 | Claude Code (cuenta de Sofii141) | `paso-89-cuenta-escala` @ la punta, con push; PR contra `main` | AC-ESC (el `[x]` entra con la fusión, que solo se hace con la CI en verde) | El archivo de Figma `A3Z03L20swFyo8qdP9jETF` sí se pudo leer desde esta cuenta (el traspaso decía que no desde la otra máquina) | local: Vitest 1459, Playwright 190, lint y build; sin cambios de Rust | 0 | Una de AC-ESC en `DUDAS.md` | WE-01a (landing) y EC-05 (widget de tareas) |
| 2026-11-29 22:55 a 23:07 | Claude Code (cuenta de Sofii141) | `paso-90-landing` @ la punta, con push; PR contra `main` | WE-01a, WE-01b (el `[x]` entra con la fusión, que solo se hace con la CI en verde) | La persona pidió el 29-nov terminar primero todo el diseño y después la funcionalidad, trabajando de noche | local: Playwright de la landing 30 y las 3 nuevas, build y lint | 0 | Una de WE-01 en `DUDAS.md` | Widgets del escritorio, Windi y pantallas de cuenta |
| 2026-11-29 23:08 a 23:18 | Claude Code (cuenta de Sofii141) | `paso-91-widgets` @ la punta, con push; PR contra `main` | EC-05, EC-06, EC-07, EC-10 (el `[x]` entra con la fusión, que solo se hace con la CI en verde) | La persona pidió el 29-nov probar en local solo lo necesario; la corrida completa la hace la CI antes de fusionar | local: Vitest 1467, Playwright 190, `cargo test` 1175, `fmt`, clippy, lint y build | 0 | Una de EC-05 a EC-10 en `DUDAS.md` | Windi (WI-04 a WI-11) y pantallas de cuenta (AC-02 a AC-09) |
| 2026-11-29 23:19 a 23:23 | Claude Code (cuenta de Sofii141) | `paso-92-windi` @ la punta, con push; PR contra `main` | WI-04, WI-05, WI-07, WI-09 (el `[x]` entra con la fusión, que solo se hace con la CI en verde) | En local solo las pruebas del módulo, por indicación de la persona; la corrida completa es la de la CI | local: Vitest de Windi y del panel (110), tipos y `cargo fmt`; el resto, en la CI | 0 | Una de WI-04 en `DUDAS.md` | Pantallas de cuenta (AC-02 a AC-09), CF-05 y PW-14 |
| 2026-11-29 23:24 a 23:37 | Claude Code (cuenta de Sofii141) | `paso-93-cuenta` @ la punta, con push; PR contra `main` | AC-02, AC-03, AC-04, AC-09 (el `[x]` entra con la fusión, que solo se hace con la CI en verde) | La CI de P92 falló por constantes repetidas en `messages.rs`; se arregló en su rama. Desde ahora, todo cambio de Rust pasa `fmt`, clippy y `cargo test` en local | local: Vitest de cuenta, Configuración y ventana principal (280), lint y tipos; `cargo test` 1175 tras el arreglo | 0 | Una de AC-02 a AC-09 en `DUDAS.md` | AC-05, AC-06 y AC-08 (identificadores), CF-05 y PW-14 |
| 2026-11-29 23:38 a 23:42 | Claude Code (cuenta de Sofii141) | `paso-94-sincronizacion` @ la punta, con push; PR contra `main` | PW-14 (el `[x]` entra con la fusión, que solo se hace con la CI en verde) | CF-05 no se hizo: su «Reintentar» no tiene orden en el contrato y espera C3-01 | local: Vitest de edición (32) y `ui`, tipos, `fmt`, clippy y `cargo test` 1175 | 0 | Una de PW-14 en `DUDAS.md` | PL-DENS, WI-08 y WI-10, EV-31 |

## §12. Decisiones del 27-nov que cambian la implementación

Detalle en `DECISIONES.md` §1 (columna «Paula cambia a:»), `COLA.md` «Cierre» y `TRAZABILIDAD.md` «Decidido el 27-nov».

| Tema | Decisión | Qué cambia |
|---|---|---|
| V-04 avisos | **D7**: franja superior (y=4), un aviso visible, ancho máx. min(480, 966 − miga − 16). El Error se queda hasta cerrarlo | Se rehacen `MensajeResultado` y `tokens.css` (C3-01 y piezas de V-04) y se ajustan las specs que cita la fila V-04 |
| V-02 errores | Se aplican C-13, C-17, C-18, C-19 y C-20 | C-19: el literal del Figma «Error de sincronización · N pendientes» reemplaza el de HE-01-HU01-CA05 |
| V-03 recordatorio | Si el spike no logra botones: solo aviso en la app | Sin notificación de Windows en ese caso |
| V-01 segundo plano | Todo visible: código estable y aviso | ER-04 |
| V-05 P43 | Se corrigen los 8 previsibles | PW-10, PL-02, PL-13 |
| V-06 | D15 ventana maximizada; D17 ejemplos de formato | AC-01..AC-04, ventana principal |
| V-07 | Contrastes: ajustar la variable lo mínimo; Q1-Q3 y textos propuestos, aprobados | TK-*, catálogo |
| Alcance | Objetivo todo; tallas aprobadas; CF en L6; PL-DENS aparte; R11→PW-11, R12→AC-01, R27-R29→instalador | — |
| Marcos | `236:142` → MB-27; `2003:266` referencia; MB-02: comprobar el tema de cada versión en el Figma | — |
| Pruebas | Manual: escritorio, instalador, escala, bandeja, notificaciones. HE-06-HU04-CA04 se retira (CA06). Los 13 de Escritorio llevan prueba | — |
| Specs | Aprobadas para empezar; se revisan después y pueden cambiar | — |
