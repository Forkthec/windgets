import type {
  Card,
  ComplianceReport,
  CompletedReport,
  RangeInput,
  ReportFilter,
  MoreReport,
  Column,
  ReportMeta,
  ResolvedRange,
  StatusBreakdown,
} from '@/types';
import { fechaIso } from '@/screens/tarjeta/fechas';

// Los reportes del Núcleo simulado (HE-13), solo para ver la pantalla en el navegador: cuentan las tarjetas creadas
// mientras la página está abierta, por su fecha límite. Las reglas reales son del Núcleo
// (servicio_del_planificador/reportes.rs).

const DIA = 86_400_000;

/** «AAAA-MM-DD» como fecha local. */
function leerIso(iso: string): Date {
  const [anio = 0, mes = 1, dia = 1] = iso.split('-').map(Number);
  return new Date(anio, mes - 1, dia);
}

export function metaDeReportes(tarjetas: Card[]): ReportMeta {
  const fechas = tarjetas.map((t) => t.due_date).sort();
  return {
    has_cards: tarjetas.length > 0,
    first_card_date: fechas[0] ?? null,
    has_labels: false,
  };
}

export function rangoResuelto(rango: RangeInput, hoy: Date): ResolvedRange {
  const hace = (dias: number) => fechaIso(new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate() - dias));
  const [start, end] =
    rango.kind === 'custom'
      ? [rango.start, rango.end]
      : [hace(rango.kind === 'last_7' ? 6 : rango.kind === 'last_30' ? 29 : 364), hace(0)];
  const days = Math.round((leerIso(end).getTime() - leerIso(start).getTime()) / DIA) + 1;
  return { start, end, days, grouping: 'day', clipped_start: null };
}

function delRango(tarjetas: Card[], filter: ReportFilter): Card[] {
  const { start, end } = rangoResuelto(filter.range, new Date());
  return tarjetas.filter((t) => t.due_date >= start && t.due_date <= end);
}

export function completadasSimuladas(tarjetas: Card[], filter: ReportFilter): CompletedReport {
  const { start, days } = rangoResuelto(filter.range, new Date());
  const primero = leerIso(start);
  const delPeriodo = delRango(tarjetas, filter);
  const points = Array.from({ length: Math.min(days, 31) }, (_, i) => {
    const fecha = fechaIso(new Date(primero.getFullYear(), primero.getMonth(), primero.getDate() + i));
    return {
      period_start: fecha,
      period_end: fecha,
      count: delPeriodo.filter((t) => t.is_completed && t.due_date === fecha).length,
    };
  });
  return { grouping: 'day', points, is_empty: delPeriodo.length === 0 };
}

export function cumplimientoSimulado(tarjetas: Card[], filter: ReportFilter): ComplianceReport {
  const delPeriodo = delRango(tarjetas, filter);
  const aTiempo = delPeriodo.filter((t) => t.is_completed).length;
  return {
    on_time: aTiempo,
    total: delPeriodo.length,
    percent: delPeriodo.length ? (aTiempo * 100) / delPeriodo.length : null,
    is_empty: delPeriodo.length === 0,
  };
}

export function estadosSimulados(tarjetas: Card[], filter: ReportFilter): StatusBreakdown {
  const delPeriodo = delRango(tarjetas, filter);
  const completed = delPeriodo.filter((t) => t.is_completed).length;
  const overdue = delPeriodo.filter((t) => !t.is_completed && t.is_overdue).length;
  const pending = delPeriodo.length - completed - overdue;
  const parte = (n: number) => (delPeriodo.length ? (n * 100) / delPeriodo.length : 0);
  return {
    overdue,
    pending,
    completed,
    total: delPeriodo.length,
    percent_overdue: parte(overdue),
    percent_pending: parte(pending),
    percent_completed: parte(completed),
    is_empty: delPeriodo.length === 0,
  };
}

export function masSimulado(tarjetas: Card[], columnas: Column[], filter: ReportFilter): MoreReport {
  const delPeriodo = delRango(tarjetas, filter);
  const completadas = delPeriodo.filter((t) => t.is_completed);
  const vencidas = delPeriodo.filter((t) => !t.is_completed && t.is_overdue);
  const deTipo = (tipo: Card['type']) => completadas.filter((t) => t.type === tipo).length;
  const dePrioridad = (p: Card['priority']) => vencidas.filter((t) => (t.priority ?? null) === p).length;
  const hoy = new Date();
  return {
    completed: completadas.length,
    completed_by_label: [],
    completed_by_type: { task: deTipo('task'), reminder: deTipo('reminder'), event: deTipo('event') },
    overdue_by_priority: {
      high: dePrioridad('high'),
      medium: dePrioridad('medium'),
      low: dePrioridad('low'),
      none: dePrioridad(null),
    },
    cards_by_column: columnas.map((c) => ({
      id: c.id,
      name: c.name,
      color_hex: c.color_hex,
      count: delPeriodo.filter((t) => t.column_id === c.id).length,
    })),
    next_days: Array.from({ length: 7 }, (_, i) => {
      const date = fechaIso(new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate() + i));
      return { date, count: tarjetas.filter((t) => !t.is_completed && t.due_date === date).length };
    }),
    average_days: completadas.length ? 0 : null,
  };
}
