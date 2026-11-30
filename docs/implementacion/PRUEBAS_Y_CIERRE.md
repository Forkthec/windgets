# Pruebas y cierre

## 1. Qué se comprueba solo

| Comprobación | Dónde |
|---|---|
| Rust: formato, clippy y pruebas del Núcleo | CI (`ci.yml`) |
| TypeScript: lint, formato, Vitest y Playwright (app y landing) | CI |
| Tipos generados iguales a `docs/tipos.ts`; pruebas SQL | CI |
| Compilación en Windows, instalación silenciosa y pruebas de interfaz del instalador | flujo `instalador` |

Pendiente de correr por quien tenga los secretos: Newman contra Supabase (`docs/pruebas`).

## 2. Antes de publicar

1. Aplicar en Supabase las migraciones `0011`, `0012` y `0013` (`supabase db push`).
2. Correr el flujo `instalador` sobre `main` y comprobar que queda en verde.
3. Hacer la lista manual (§3) con ese instalador.
4. Publicar con el flujo `release` sobre `main`.

## 3. Lista manual en Windows 11

| # | Qué hacer | Qué debe pasar | OK |
|---|---|---|---|
| 1 | Instalar y abrir | Se instala sin errores y abre «Inicio de sesión» | |
| 2 | Iniciar sesión con correo y con Google | Abre el Planificador diario | |
| 3 | Crear, programar, mover y completar una tarjeta | Se ve igual en Kanban, Calendario y Agenda | |
| 4 | Programar una tarjeta para la próxima hora, cerrar la ventana y esperar | Notificación de Windows; «Abrir» muestra la tarjeta y «Marcar como completada» la completa | |
| 5 | Mirar el escritorio | Reloj, Calendario, Tareas y Kanban sobre el fondo | |
| 6 | Marcar una casilla y arrastrar una tarjeta en el escritorio | Cambia en la aplicación | |
| 7 | Pasar el puntero por un día del Calendario y un titular de Noticias | Se marca el elemento y se desmarca al salir | |
| 8 | Personalización: cuatro pasos, «Oscurecer», «Desenfocar», forma y sombra; «Aplicar» | El escritorio real cambia | |
| 9 | «Apariencia» de un widget: transparencia, colores, tamaño y formato | El escritorio lo refleja | |
| 10 | «Distribución predefinida»: las tres | Los widgets se reubican sin encimarse | |
| 11 | «Organizar widgets»: mover, «Listo» y «Cancelar» | Guarda o descarta | |
| 12 | Abrir Windi, pedir una tarjeta y confirmar | Se crea; el fondo no responde mientras el panel está abierto | |
| 13 | Desconectar internet, hacer cambios y reconectar | Aviso sin conexión y luego sincroniza | |
| 14 | Cerrar la ventana y «Salir» desde el área de notificación | El escritorio sigue al cerrar y vuelve a Windows al salir | |
| 15 | Desinstalar | Se quita sin errores | |
| 16 | Instalador: carpeta y espacio en «Opciones de instalación», avance y «Abrir Windgets» | Los textos se ven completos y la aplicación abre | |

### Hecho el 30-nov en el equipo de desarrollo (Windows 11)

| Comprobado | Resultado |
|---|---|
| Instalación silenciosa (`/S /SINARRANQUE`) y acceso directo del menú Inicio | Bien |
| Abrir: «Inicio de sesión», campos obligatorios, «Crea tu cuenta», «Recupera tu contraseña» y Claro/Oscuro | Bien |
| Cerrar la ventana deja Windgets en segundo plano y vuelve al abrirlo (parte de la fila 14) | Bien |
| Notificación de Windows con la identidad instalada | Bien, tras la corrección de P125 |
| Filas 2 a 13 (necesitan una sesión iniciada) | **Sin probar** |

Si hay otro programa de fondo animado (por ejemplo Lively Wallpaper), ciérralo antes de las filas 5 a 11.

### Núcleo contra un Supabase local (30-nov)

Una prueba temporal (no versionada) usó el Núcleo real contra `supabase start`: registro, catálogo, primera descarga,
ajustes de un widget, distribución, «Guardar como tema», envío y segunda descarga.

| Esquema | Resultado |
|---|---|
| Hasta `0010` (sin las nuevas) | Los 9 cambios llegan en dos envíos; el tema y sus 4 widgets quedan en la nube; oscurecer y transparencia se conservan en el computador |
| `0011` a `0013` aplicadas sobre esos datos | Aplican sin errores; los 9 cambios llegan en un envío, con sus campos nuevos |

La prueba halló que el ajuste del reloj fallaba siempre contra un servidor real (P129, corregido).

## 4. Comparación con el Figma

Las huellas de `apps/desktop/e2e/figma/` se comprueban en la CI. Las filas «Pendiente» de
[`TRAZABILIDAD.md`](TRAZABILIDAD.md) quedan en la revisión visual de Paula.
