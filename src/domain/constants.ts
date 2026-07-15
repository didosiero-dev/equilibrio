import type { HabitId, HabitWeights, Settings } from '@/types';

export interface HabitMeta {
  id: HabitId;
  label: string;
  short: string;
  hint: string;
  /** Comida asociada, para vincular con las comidas libres. */
  meal?: 'lunch' | 'dinner';
}

export const HABITS: HabitMeta[] = [
  { id: 'breakfast', label: 'Desayuno correcto', short: 'Desayuno', hint: 'Un desayuno equilibrado para empezar bien.' },
  { id: 'lunch', label: 'Comida en cantidad moderada', short: 'Comida', hint: 'Raciones moderadas al mediodía.', meal: 'lunch' },
  { id: 'snacking', label: 'No picotear durante el día', short: 'No picar', hint: 'Evitar picoteos entre horas.' },
  { id: 'dinner', label: 'Cena ligera', short: 'Cena', hint: 'Una cena ligera antes de descansar.', meal: 'dinner' },
  { id: 'alcohol', label: 'No consumir alcohol', short: 'Sin alcohol', hint: 'Un día sin alcohol.' },
];

export function habitMeta(id: HabitId): HabitMeta {
  return HABITS.find((h) => h.id === id)!;
}

/** Distribución inicial. Cena y "no picotear" son los más importantes. Suma 100. */
export const DEFAULT_WEIGHTS: HabitWeights = {
  dinner: 30,
  snacking: 25,
  lunch: 18,
  alcohol: 15,
  breakfast: 12,
};

export const DEFAULT_SETTINGS: Settings = {
  weights: { ...DEFAULT_WEIGHTS },
  weeklyThreshold: 80,
  unit: 'kg',
  targetWeightKg: undefined,
  defaultFreeMealWeekday: 6, // sábado
  allowMoveWithinMonth: false,
  notificationsEnabled: false,
  theme: 'system',
  onboarded: false,
};

export const DB_NAME = 'equilibrio';
export const DB_VERSION = 1;
export const DATA_VERSION = 1;
export const WEIGHT_REMINDER_DAYS = 7;
