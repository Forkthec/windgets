// Teclado de la rejilla mensual del Calendario (docs/implementacion/SPEC_Planificador.md PL-03, parte 6, S7, RNF-30;
// pieza PL-03): a qué día lleva cada tecla.

const masDias = (f: Date, n: number) => new Date(f.getFullYear(), f.getMonth(), f.getDate() + n);

/** El mismo día `n` meses después o, si ese mes no lo tiene, su último día. */
function masMeses(f: Date, n: number): Date {
  const ultimo = new Date(f.getFullYear(), f.getMonth() + n + 1, 0).getDate();
  return new Date(f.getFullYear(), f.getMonth() + n, Math.min(f.getDate(), ultimo));
}

/**
 * El día al que lleva `tecla` desde `fecha`: ← y → un día, ↑ y ↓ una semana, Inicio y Fin el lunes y el domingo de
 * la semana, Re Pág y Av Pág el mes anterior y el siguiente. Otra tecla no mueve (`null`).
 */
export function diaDeLaTecla(fecha: Date, tecla: string): Date | null {
  const desdeElLunes = (fecha.getDay() + 6) % 7;
  switch (tecla) {
    case 'ArrowLeft':
      return masDias(fecha, -1);
    case 'ArrowRight':
      return masDias(fecha, 1);
    case 'ArrowUp':
      return masDias(fecha, -7);
    case 'ArrowDown':
      return masDias(fecha, 7);
    case 'Home':
      return masDias(fecha, -desdeElLunes);
    case 'End':
      return masDias(fecha, 6 - desdeElLunes);
    case 'PageUp':
      return masMeses(fecha, -1);
    case 'PageDown':
      return masMeses(fecha, 1);
    default:
      return null;
  }
}
