import { HABIT_IDS, type DayRecord, type HabitId, type HabitStatus, type HabitWeights } from '@/types';
import { HABITS } from './constants';

export interface DayScore {
  /** Puntuación 0-100. */
  value: number;
  /** El día tiene todos los hábitos resueltos (ninguno pendiente). */
  complete: boolean;
  /** Hábito cubierto por una comida libre (no penaliza), si lo hay. */
  freeMealHabit?: HabitId;
}

/**
 * Estado efectivo de un hábito para el cálculo:
 * - si el día está cerrado, los pendientes cuentan como no conseguidos.
 * - un hábito cubierto por comida libre se trata como conseguido (no penaliza).
 */
export function effectiveStatus(day: DayRecord, habit: HabitId): HabitStatus {
  if (freeMealHabit(day) === habit) return 'done';
  const status = day.habits[habit];
  if (status === 'pending' && day.closed) return 'missed';
  return status;
}

/** Devuelve el hábito (comida/cena) cubierto por la comida libre del día, si existe. */
export function freeMealHabit(day: DayRecord): HabitId | undefined {
  if (!day.freeMeal) return undefined;
  return day.freeMeal.meal === 'lunch' ? 'lunch' : 'dinner';
}

/**
 * Calcula la puntuación del día usando SIEMPRE las ponderaciones guardadas en el
 * propio día (snapshot). Cambiar los porcentajes en ajustes no altera el histórico.
 */
export function scoreDay(day: DayRecord): DayScore {
  const weights = day.weights;
  let earned = 0;
  const fmHabit = freeMealHabit(day);

  for (const id of HABIT_IDS) {
    const status = effectiveStatus(day, id);
    if (status === 'done') earned += weights[id];
  }

  // Un día está completo si ningún hábito queda pendiente. Al cerrarlo, los
  // pendientes pasan a contar como no conseguidos, así que queda completo.
  const complete = HABIT_IDS.every((id) => effectiveStatus(day, id) !== 'pending');

  return { value: Math.round(clamp(earned)), complete, freeMealHabit: fmHabit };
}

function clamp(n: number): number {
  return Math.max(0, Math.min(100, n));
}

/** Mensaje motivador (nunca culpabilizador) según la puntuación. */
export function scoreMessage(value: number): string {
  if (value >= 90) return 'Excelente día';
  if (value >= 80) return 'Objetivo conseguido';
  if (value >= 60) return 'Buen progreso';
  return 'Mañana tienes una nueva oportunidad';
}

/**
 * Mensaje para un día concreto. Un día recién empezado todavía no merece
 * un veredicto: mientras no haya nada marcado, invitamos a empezar en vez
 * de mostrar un 0 con un mensaje de cierre.
 */
export function dayMessage(day: DayRecord): string {
  const untouched = HABIT_IDS.every((id) => effectiveStatus(day, id) === 'pending');
  if (untouched && !day.closed) return 'Tu día empieza aquí';
  return scoreMessage(scoreDay(day).value);
}

/** Comprueba que las ponderaciones suman 100. */
export function weightsSum(weights: HabitWeights): number {
  return HABIT_IDS.reduce((acc, id) => acc + (weights[id] || 0), 0);
}

export function isValidWeights(weights: HabitWeights): boolean {
  return weightsSum(weights) === 100;
}

/** Nombre corto del hábito, útil para mensajes. */
export function habitShort(id: HabitId): string {
  return HABITS.find((h) => h.id === id)!.short;
}
