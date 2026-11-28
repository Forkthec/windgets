# TRASPASO: cómo seguir la fase 7 desde aquí

Escrito el sábado 28-nov-2026, 15:55 (hora de Colombia, UTC-5), al cerrar la sesión de JDiegoG12 con Claude Code en
la nube. Entrega: **martes 1-dic-2026, 4:00 p. m. (UTC-5)**.

Este archivo es para un agente que **no tiene la memoria de la sesión anterior**. Todo lo que necesitas está en el
repositorio: este archivo dice dónde. Si algo de aquí choca con `git`, `COLA.md` o `RELEVO.md`, gana eso: **git gana
sobre cualquier apunte**. Reemplaza al `TRASPASO.md` del 28-nov a las 05:50.

## 1. Estado al cerrar

- `main` está en `1b9af5e` (P59, PR [Forkthec/windgets#83](https://github.com/Forkthec/windgets/pull/83), fusionado
  con squash, CI de GitHub en verde). No quedan PR abiertos, ni cambios sin commit, ni ramas a medias.
- Verificación sobre esa punta (en local): lint, build, tipos, Vitest 1301, Playwright 130, `cargo test` 1139,
  `cargo fmt` y `cargo clippy -D warnings`. Las pruebas SQL no se corrieron (no se tocó `supabase/`).
- `COLA.md`: 35 de 156 piezas en `[x]`. La última fila de `RELEVO.md` §11 resume esta sesión.
- Último RD en `docs/rediseno.md`: **RD-129**. El siguiente es **RD-130**.
- Último número de paso: **P59**. El siguiente PR es **P60**.

Piezas cerradas en P59 (una por commit; detalle en cada RD):

| Pieza | Qué dejó | RD |
|---|---|---|
| L4-02 | Botón: capa de puntero del Principal, deshabilitado y foco sin pisar en `marco.css` | RD-114 |
| L4-04 | Interruptor: una sola regla de 44 × 24 en `tokens.css` | RD-115 |
| CF-03 | Inicio automático: descripción, avisos en la píldora, lectura fallida (R06) | RD-116 |
| L4-03 | CampoTexto: 36, radio 9, `superficie`, `borde_campo`, error 2 `error` con ícono | RD-117 |
| L4-10 | Barra lateral de 176 (RD-118), disposición y encabezado (RD-119), indicador en una línea (RD-120) | RD-118 a RD-120 |
| L4-05 | SelectorFecha: no borra la fecha y devuelve el foco | RD-121 |
| AC-01 | Pantallas de cuenta con los tokens de «Windgets claro» u «oscuro»; `cuenta.css` sin hex | RD-123 |
| CF-04r, CF-04 | Cerrar sesión: R05 con código y aviso | RD-125 |
| L4-11 | Casilla propia y selector segmentado de 36 | RD-126 |
| L4-12 | Nombre emergente en `fondo` y estado vacío | RD-127 |
| EC-13 | Anillo del widget seleccionado en el escritorio | RD-128 |
| EC-03 | Reloj con ciudad de la zona y fecha | RD-129 |
| EC-12, L4-13, TK-04, CF-03r, AC-10r, PW-07r | `data-testid` de Windi; revisión de «No se construye» (`DECISIONES.md` FC-L413); fuentes; rutas R25, R14 y R20 | — |

**A medias (sin código a medias):**
- **AN-04:** A-08 y A-12 hechos (RD-122). A-10 y A-11 (panel de Windi) esperan la confirmación de Paula
  (`ANIMACIONES.md` §8, punto 5): **no toques `PanelDeWindi.tsx`** hasta que responda.
- **AC-02:** hecho lo que no es geometría (RD-124). La geometría pasó a la pieza nueva **AC-ESC** (al final de
  `COLA.md`).

## 2. Arranque (haz esto primero)

1. Lee completos [`docs/AGENTS.md`](../AGENTS.md), [`RELEVO.md`](RELEVO.md) (sobre todo §6, §7, §8 y la última fila
   de §11) y este archivo. `CLAUDE.md` en la raíz resume las reglas duras.
2. Hora de Colombia: `TZ=America/Bogota date` (Linux o Git Bash) o `Get-Date` (PowerShell). Úsala en las filas del
   relevo.
3. Concilia git:
   ```bash
   git fetch -q origin && git status --short --branch && git log --oneline --decorate -5 origin/main
   ```
   Si alguien trabajó después de este traspaso, su fila en `RELEVO.md` §11 y su PR mandan.
4. Si la CI de `main` está en rojo, arreglarla es la siguiente pieza.
5. Rama: `paso-NN-<tema>` desde `main` (regla 6 de `CLAUDE.md`). En una sesión de Claude Code en la nube que solo puede
   empujar a una rama asignada (`claude/...`), trabaja en esa y, si ya se fusionó, reiníciala desde `main`.

## 3. Cómo verificar

El repo pide Node 22 (`package.json`, `engines`). Hay dos caminos; usa el que tu máquina permita.

**A. Directo (como en P59, contenedor Linux con Node 22 y Rust):**
```bash
pnpm install --frozen-lockfile
pnpm lint
pnpm --filter desktop build          # tsc -b: revisa también las pruebas de src/
pnpm --filter desktop types:check
pnpm --filter desktop test           # Vitest
```
- Playwright: si el navegador de Playwright no coincide con el instalado, crea una configuración temporal (no la
  subas) que extienda `apps/desktop/playwright.config.ts` con
  `use: { ...base.use, launchOptions: { executablePath: '/opt/pw-browsers/chromium' } }` y corre
  `npx playwright test -c <esa config> --trace off --reporter=line` desde `apps/desktop`. Bórrala al terminar.
- Rust (`apps/desktop/src-tauri`): en Linux hacen falta `libwebkit2gtk-4.1-dev`, `libgtk-3-dev`, `librsvg2-dev` y
  `libayatana-appindicator3-dev` (`apt-get install -y ...`). Luego `cargo fmt --check`,
  `cargo clippy --all-targets -- -D warnings` y `cargo test`.
- `messages.es.json` lo genera `cargo test` (prueba `exportar_messages_es_json`) desde `messages.rs`, con las claves
  en orden alfabético. Si no puedes correr Rust, agrégala a mano en su orden y córrelo después: la CI comprueba que
  coincidan.

**B. Docker (Windows con Docker Desktop):** la skill `/verificar` (`.claude/skills/verificar/SKILL.md`) y el §3 del
traspaso anterior (en el historial de git: `git show bc9568a:docs/implementacion/TRASPASO.md`).

Prettier: el lint falla si un archivo no está formateado. Corre `npx prettier --write <archivos>` desde la raíz.

## 4. Flujo de cada pieza

1. Elige la primera `[ ]` de `COLA.md` con «Depende de» en `[x]` y sin bloqueo abierto (V-01 a V-07 están respondidas,
   `RELEVO.md` §12; **V-08 sigue abierta**).
2. Lee su spec (`COLA.md` da archivo y línea) y la parte 9 «Diferencia con el código». Implementa solo lo que dice un
   CA, una ET, un contrato, un modelo o un RD. Lo NO DEFINIDO va a `docs/DUDAS.md` (bloque de su área) con el valor
   neutro usado.
3. Pruebas: una por CA o por requisito de la parte 10 de la spec. Corre las del módulo, y al cerrar la pieza la
   verificación completa (§3).
4. Si el cambio se ve en pantalla, anótalo como RD-nn en `docs/rediseno.md` y, si contradice una HU, una línea en
   «Pendiente para la edición final».
5. Commit `rediseno: <verbo y objeto> (<ID>)` o `HE-nn-HUnn: … (<ID>)` o `infra: …`, sin `[IA-ASISTIDO]`, terminado en
   el trailer `Co-Authored-By` que indique tu entorno.
6. Marca `[x]` en `COLA.md`, actualiza tu fila de `RELEVO.md` §11 y empuja.
7. PR en borrador con `.github/pull_request_template.md`, título `PNN: <tema> [IA-ASISTIDO]`. Fusiona (squash) solo si
   la persona que te dirige lo pide; en P59 lo pidió.

## 5. Qué sigue

**Libres hoy** (calculado sobre `COLA.md`; vuelve a comprobarlo):

| Pieza | Talla | Nota |
|---|---|---|
| AC-ESC | L | Reescalar las pantallas de cuenta al A3Z03: nota de 377 (66-x) y 404 (84-x), controles de 36, títulos 26/23, y la fuente Nunito (C-3). Hoy siguen la escala del Figma anterior (nota de 552, títulos de 38, controles de 44-47). Cambiar solo la fuente ya mueve la composición de 3 a 5 px y rompe `rediseno-cuenta.spec.ts` RD-19 y RD-20: hazlo todo junto y ajusta esas pruebas a las medidas nuevas. Desbloquea seguir con AC-02 a AC-09 |
| PL-01 | M | Base del Planificador diario (saludo MB-08, barra de etiqueta, escala, línea de inserción) |
| WI-04 | M | Errores de Windi (G1a, G1b, G1d) y rutas R01 a R04 |
| AC-10 | M | Manejador único de `session.expired` (AC-10r ya está) |
| CF-01 | M | Pantalla Configuración; la fila Densidad depende de CF-02 y MG-00 |
| AN-05 | M | Arrastre y asentamiento; V-05 está respondida. Suma su propiedad a la `transition` de `.wg-kanban__tarjeta` (regla 9) |
| MG-00 | L | Migración 0013; **nunca** edites 0001-0012. Necesita las pruebas SQL |
| EC-02, EC-14 | S | Revisadas en P59: EC-02 no tiene nada que dibujar en la capa y los `data-testid` de EC-14 los pone L4-01. Ciérralas con una línea en `DUDAS.md` si confirmas lo mismo |
| S10-SP | L | Necesita Rust en Windows de verdad |
| EV-31, HU-01, IN-00, F8-01 | — | Ver `COLA.md` |

**No se pueden hacer todavía:**
- **C3-01** la cierra quien tiene sus cambios locales (`MensajeResultado.tsx`, su prueba y `VentanaEmergente.tsx` de
  `paso-44-componentes-base`; no están en git). Detrás esperan C3-02, C3-03, C3-04, L4-01 (área de avisos D7),
  L4-06, L4-07, L4-09, AN-02, WI-01 y EC-09. Sin L4-01 tampoco se termina **CF-05**: sus textos ya están (RD-120), pero
  faltan ocultar el indicador mientras hay aviso y el aviso de error con «Reintentar».
- **TK-02**, TK-01v, L4-08, PW-01 y lo que cuelga de PW-01: esperan **V-08** (colores de Rosa y Enfoque). No inventes
  esos colores. Las fuentes ya están (TK-04).
- **AN-04** (A-10, A-11): esperan a Paula (§1).
- **TK-06v**: espera que AN-02 quite su línea de `PENDIENTES` en `src/ui/tema/movimiento.test.ts`.

## 6. Lo que se aprendió y te ahorra tiempo

**Dónde vive cada estilo:**
- `src/ui/tema/tokens.css` tiene los componentes base (botón, campo, interruptor, casilla, segmentado, nombre
  emergente, widgets). `src/ventana_principal/marco.css` tiene el marco con sesión (barra, encabezado, tarjeta). Antes
  `marco.css` pisaba reglas de `tokens.css` con `body[data-sesion]`: en P59 se quitaron esos pisados para botón, campo
  e interruptor. Si un control no toma su estilo, busca primero un pisado con mayor especificidad.
- Los tokens del Figma que solo tienen «Windgets claro» y «oscuro» (`borde_campo`, `seleccion`, `principal_legible`,
  `fondo`, `detalle`, `perilla`, `error`…) se usan siempre con respaldo: `var(--wg-borde-campo, var(--wg-borde))`.
  Los temas de tres colores no los definen hasta TK-02.
- Las pantallas de cuenta escriben los tokens de «Windgets claro» u «oscuro» en su raíz (`RaizDeCuenta` en
  `screens/cuenta/apariencia.tsx`). `cuenta.css` no debe tener ningún hex: lo vigila `coloresDeCuenta.test.tsx`.

**Movimiento** (antes de tocar CSS de un control, lee `ANIMACIONES.md` §3, §4 y §7):
- Toda `transition` usa los tokens `--dur-*` y `--ease-*`. Un valor a mano hace fallar `movimiento.test.ts`.
- Una sola `transition` por elemento: los controles están en el bloque AN-03 de `tokens.css`. Si un control nuevo
  necesita transición, agrégalo a esa lista.
- Cada regla nueva del bloque de «reducir movimiento» lleva `:root` delante, o pierde por orden.

**Pruebas:**
- En Playwright, no leas un color en un solo instante después de hover, foco o cambio de tema: usa
  `await expect(l).toHaveCSS(...)` o la ayuda `estilo()` que espera las transiciones (está en
  `e2e/rediseno-botones.spec.ts` y sus vecinos).
- El usuario del Núcleo simulado no usa «Windgets claro»: si una prueba necesita `detalle`, `fondo` o `seleccion`,
  aplica antes el tema con `aplicarTokens(tokensDeLosColores(...))` (ejemplo en `e2e/rediseno-barra.spec.ts`).
- Las pruebas de geometría usan `compararPantalla` de `e2e/geometria/arnes.ts` contra las huellas
  `e2e/figma/<id>.json` (±2 px). La de la barra (`e2e/rediseno-barra.spec.ts`) es un buen ejemplo.
- Los Núcleos de prueba (`crearNucleo`, `e2e/pantallas/rt.tsx`) no responden todos los comandos. Si un componente
  empieza a mostrar errores por un comando que antes ignoraba, agrega la respuesta al Núcleo de prueba: el real
  siempre responde. Un componente nunca debe romper la ventana con un dato inesperado (así se encontró el fallo del
  indicador en RT-02).
- `tsc -b` (paso `build`) revisa también las pruebas y no tiene los tipos de Node en `src/`. Usa
  `import.meta.glob` en vez de `node:fs`.
- Las pruebas de `Intl` no se pueden simular con `vi.spyOn` en este entorno. Prueba las funciones puras
  (`ciudadDeLaZona`, `fechaDelReloj`).

**Errores:**
- Todo fallo previsible tiene código y texto propios, nunca `internal.unexpected` sin texto. Los textos van en el bloque
  de su área de `messages.rs` y en `TEXTOS`.
- Cuando no hay un código de cable propio, P59 usó `service.unavailable` con el texto de la clave
  (`SESION_NO_GUARDADA`, `IMAGEN_NO_GUARDADA`), como permiten las rutas R14 y R20. Así no cambian los tipos de
  `docs/tipos.ts`.

**Herramientas:**
- Escribe archivos largos con la herramienta de escritura; los heredocs con comillas o barras se rompen.
- Figma (solo lectura, archivo `A3Z03L20swFyo8qdP9jETF`): en P59 no hizo falta. Las huellas JSON y las specs traían
  las medidas.

## 7. Dudas abiertas para Paula (en `docs/DUDAS.md`)

Las de P59 están en los bloques de su área, en P47:
- **Marco:** L4-02, L4-03, L4-05, L4-10, AN-04 y TK-04.
- **Configuración:** CF-03.
- **Cuenta:** AC-01, AC-02 y AC-10r.
- **Escritorio:** EC-03 y EC-13.

Las más visibles:
- Textos nuevos PROPUESTA: «No pudimos leer el inicio automático. Intenta de nuevo.», «No pudimos guardar la
  preferencia del menú. Intenta de nuevo.» y «No pudimos leer la zona horaria de tu equipo.».
- Nota de cuenta en `superficie_alta` y globo en `superficie`: el Figma gana sobre la tabla C-2.
- El pliegue de la nota sin variable (se usa `linea`).
- El panel de Windi (A-10, A-11).
