import type { DayRecord, Settings } from '@/types';
import { scoreDay } from './scoring';
import { weekdaysMonToFri, sameWeek, sameMonthKey, isFuture } from './dates';

export interface WeeklyProgress {
  /** Puntuaciones de lunes a viernes (null si el día no existe todavía). */
  scores: (number | null)[];
  /** Media actual de los días ya completados. */
  average: number;
  /** Los 5 días laborables están completados. */
  allComplete: boolean;
  /** Cumple el umbral de media. */
  meetsThreshold: boolean;
  /** La comida libre semanal está desbloqueada. */
  unlocked: boolean;
  /** Puntos de media que faltan para el umbral (0 si ya se cumple). */
  remaining: number;
  threshold: number;
}

/**
 * Calcula el progreso semanal (lun-vie) para desbloquear la comida libre.
 * Un día "completado" tiene todos sus hábitos resueltos o está cerrado.
 */
export function weeklyProgress(
  refDate: Date,
  getDay: (key: string) => DayRecord | undefined,
  settings: Settings,
): WeeklyProgress {
  const keys = weekdaysMonToFri(refDate);
  const scores = keys.map((k) => {
    const day = getDay(k);
    if (!day) return null;
    const s = scoreDay(day);
    return day.closed || s.complete ? s.value : null;
  });

  const done = scores.filter((s): s is number => s !== null);
  const allComplete = scores.every((s) => s !== null);
  const average = done.length ? Math.round(done.reduce((a, b) => a + b, 0) / done.length) : 0;
  const threshold = settings.weeklyThreshold;
  const meetsThreshold = average >= threshold;
  const unlocked = allComplete && meetsThreshold;
  const remaining = Math.max(0, threshold - average);

  return { scores, average, allComplete, meetsThreshold, unlocked, remaining, threshold };
}

export type MoveValidation = { ok: true } | { ok: false; reason: string };

/** Valida el traslado de una comida libre semanal según los ajustes. */
export function validateWeeklyMove(
  fromDate: string,
  toDate: string,
  settings: Settings,
): MoveValidation {
  if (isFuture(toDate) === false && toDate < todayKeyGuard()) {
    // Permitimos fechas pasadas de la misma semana, pero avisamos aparte en la UI.
  }
  if (settings.allowMoveWithinMonth) {
    if (!sameMonthKey(fromDate, toDate)) {
      return { ok: false, reason: 'Solo puedes moverla dentro del mismo mes.' };
    }
  } else if (!sameWeek(fromDate, toDate)) {
    return { ok: false, reason: 'Solo puedes moverla dentro de la misma semana.' };
  }
  return { ok: true };
}

/** Valida la colocación de la comida libre mensual. */
export function validateMonthlyPlacement(
  month: string,
  toDate: string,
  hasWeeklyOnSameDay: boolean,
): { ok: true; warning?: string } | { ok: false; reason: string } {
  if (!toDate.startsWith(month)) {
    return { ok: false, reason: 'La comida libre mensual debe quedar dentro de su mes.' };
  }
  const warnings: string[] = [];
  if (isFuture(toDate) === false && toDate < todayKeyGuard()) {
    warnings.push('Estás colocándola en una fecha pasada.');
  }
  if (hasWeeklyOnSameDay) {
    warnings.push('Ese día ya tiene otra comida libre.');
  }
  return { ok: true, warning: warnings.length ? warnings.join(' ') : undefined };
}

// Pequeño guard para no importar dates.dayKey aquí y evitar ciclos innecesarios.
function todayKeyGuard(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}
