import { HABIT_IDS, type DayRecord, type HabitId } from '@/types';
import { scoreDay, effectiveStatus } from './scoring';
import { keyToDate } from './dates';
import { differenceInCalendarDays } from 'date-fns';

export interface Streaks {
  current: number;
  best: number;
}

/**
 * Racha de días "buenos" consecutivos hasta hoy. Un día cuenta si su puntuación
 * alcanza el umbral dado. Solo se consideran días cerrados o completos.
 */
export function computeStreaks(days: DayRecord[], goodThreshold = 80): Streaks {
  const closed = days
    .filter((d) => d.closed || scoreDay(d).complete)
    .sort((a, b) => a.date.localeCompare(b.date));

  let best = 0;
  let run = 0;
  let prevKey: string | null = null;

  for (const d of closed) {
    const good = scoreDay(d).value >= goodThreshold;
    const consecutive = prevKey ? differenceInCalendarDays(keyToDate(d.date), keyToDate(prevKey)) === 1 : true;
    if (good && consecutive) run += 1;
    else if (good) run = 1;
    else run = 0;
    best = Math.max(best, run);
    prevKey = d.date;
  }

  // La racha actual solo es válida si el último día bueno es reciente (ayer u hoy).
  const last = closed[closed.length - 1];
  let current = run;
  if (last) {
    const gap = differenceInCalendarDays(new Date(), keyToDate(last.date));
    if (gap > 1) current = 0;
  } else {
    current = 0;
  }

  return { current, best };
}

export interface HabitCompliance {
  id: HabitId;
  /** Porcentaje de días evaluados en los que se consiguió (0-100). */
  rate: number;
  done: number;
  total: number;
}

export function habitCompliance(days: DayRecord[]): HabitCompliance[] {
  const evaluated = days.filter((d) => d.closed || scoreDay(d).complete);
  return HABIT_IDS.map((id) => {
    let done = 0;
    let total = 0;
    for (const d of evaluated) {
      const status = effectiveStatus(d, id);
      if (status === 'done' || status === 'missed') {
        total += 1;
        if (status === 'done') done += 1;
      }
    }
    return { id, done, total, rate: total ? Math.round((done / total) * 100) : 0 };
  });
}

export function averageScore(days: DayRecord[]): number {
  const evaluated = days.filter((d) => d.closed || scoreDay(d).complete);
  if (!evaluated.length) return 0;
  const sum = evaluated.reduce((a, d) => a + scoreDay(d).value, 0);
  return Math.round(sum / evaluated.length);
}
