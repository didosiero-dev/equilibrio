import { addDays as addD, subDays } from 'date-fns';
import { DEFAULT_SETTINGS, DEFAULT_WEIGHTS } from '@/domain/constants';
import { dayKey, weekStartKey, monthKey } from '@/domain/dates';
import { HABIT_IDS, type AppData, type DayRecord, type HabitStatus, type WeightEntry } from '@/types';

/** Semilla determinista para que la demo sea reproducible. */
function seeded(seed: number) {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
}

export function buildDemoData(days = 42): AppData {
  const rnd = seeded(42);
  const today = new Date();
  const dayRecords: DayRecord[] = [];

  for (let i = days; i >= 1; i--) {
    const date = subDays(today, i);
    const key = dayKey(date);
    const habits = {} as Record<(typeof HABIT_IDS)[number], HabitStatus>;
    // Perfil "buen cumplidor" con algún tropiezo.
    for (const id of HABIT_IDS) {
      const roll = rnd();
      const proneToMiss = id === 'snacking' || id === 'alcohol';
      const missChance = proneToMiss ? 0.28 : 0.14;
      habits[id] = roll < missChance ? 'missed' : 'done';
    }
    dayRecords.push({
      date: key,
      habits,
      weights: { ...DEFAULT_WEIGHTS },
      closed: true,
      editedAfterClose: false,
      updatedAt: date.getTime(),
    });
  }

  // Pesos semanales con tendencia ligeramente descendente y algo de ruido.
  const weights: WeightEntry[] = [];
  let kg = 78.4;
  for (let i = Math.floor(days / 7); i >= 0; i--) {
    const date = subDays(today, i * 7);
    kg -= 0.3 + rnd() * 0.4;
    weights.push({
      id: `demo-${i}`,
      date: dayKey(date),
      weightKg: Math.round((kg + (rnd() - 0.5)) * 10) / 10,
      createdAt: date.getTime(),
    });
  }

  // Comida libre semanal en el sábado de cada semana pasada.
  const weeklyFreeMeals = [];
  for (let i = 0; i <= Math.floor(days / 7); i++) {
    const ref = subDays(today, i * 7);
    const ws = weekStartKey(ref);
    const saturday = dayKey(addD(new Date(ws + 'T12:00:00'), 5));
    weeklyFreeMeals.push({
      weekStart: ws,
      date: saturday,
      originalDate: saturday,
      meal: 'dinner' as const,
    });
  }

  // Comida libre mensual del mes actual, sin colocar.
  const monthlyFreeMeals = [{ month: monthKey(today), date: null, meal: 'dinner' as const }];

  return {
    version: 1,
    exportedAt: Date.now(),
    settings: { ...DEFAULT_SETTINGS, onboarded: true, targetWeightKg: 74 },
    days: dayRecords,
    weights,
    weeklyFreeMeals,
    monthlyFreeMeals,
  };
}
