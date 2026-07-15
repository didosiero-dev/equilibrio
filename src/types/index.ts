// ---------- Hábitos ----------
export const HABIT_IDS = ['breakfast', 'lunch', 'snacking', 'dinner', 'alcohol'] as const;
export type HabitId = (typeof HABIT_IDS)[number];

export type HabitStatus = 'pending' | 'done' | 'missed';

export type HabitWeights = Record<HabitId, number>;

/** El hábito de comida ('lunch') o cena ('dinner') que cubre una comida libre. */
export type MealSlot = 'lunch' | 'dinner';

// ---------- Registro diario ----------
export interface FreeMealUse {
  /** Origen de la comida libre aplicada ese día. */
  source: 'weekly' | 'monthly';
  /** Comida (comida/cena) sobre la que se aplica. */
  meal: MealSlot;
}

export interface DayRecord {
  /** Fecha local en formato YYYY-MM-DD. */
  date: string;
  habits: Record<HabitId, HabitStatus>;
  /** Snapshot de ponderaciones vigentes cuando se registró el día (histórico inmutable). */
  weights: HabitWeights;
  /** Comida libre utilizada ese día, si la hay. */
  freeMeal?: FreeMealUse;
  /** El día se ha cerrado (los pendientes cuentan como no conseguidos). */
  closed: boolean;
  /** Se modificó después de cerrarse. */
  editedAfterClose: boolean;
  updatedAt: number;
}

// ---------- Peso ----------
export type WeightUnit = 'kg' | 'lb';

export interface WeightEntry {
  id: string;
  /** Fecha local YYYY-MM-DD. */
  date: string;
  /** Siempre almacenado en kilogramos (canónico). La conversión es solo para mostrar. */
  weightKg: number;
  note?: string;
  createdAt: number;
}

// ---------- Comidas libres ----------
/** Comida libre semanal, indexada por el lunes de su semana (YYYY-MM-DD). */
export interface WeeklyFreeMeal {
  /** Lunes de la semana a la que pertenece. */
  weekStart: string;
  /** Fecha asignada (por defecto el día configurado, normalmente sábado). */
  date: string;
  /** Fecha original para poder recuperarla. */
  originalDate: string;
  meal: MealSlot;
}

/** Comida libre mensual, indexada por 'YYYY-MM'. */
export interface MonthlyFreeMeal {
  /** Mes al que pertenece, 'YYYY-MM'. */
  month: string;
  /** Fecha asignada dentro del mes, o null si aún no se ha colocado. */
  date: string | null;
  meal: MealSlot;
}

// ---------- Ajustes ----------
export interface Settings {
  weights: HabitWeights;
  /** Umbral de media (0-100) de lunes a viernes para desbloquear la comida libre. */
  weeklyThreshold: number;
  unit: WeightUnit;
  /** Peso objetivo en kg (opcional). */
  targetWeightKg?: number;
  /** Día por defecto de la comida libre semanal (0=domingo … 6=sábado). */
  defaultFreeMealWeekday: number;
  /** Permitir mover la comida libre semanal a cualquier día del mes (por defecto solo su semana). */
  allowMoveWithinMonth: boolean;
  notificationsEnabled: boolean;
  /** Tema de la interfaz. */
  theme: 'system' | 'light' | 'dark';
  /** Onboarding completado. */
  onboarded: boolean;
}

// ---------- Contenedor de exportación ----------
export interface AppData {
  version: number;
  exportedAt: number;
  settings: Settings;
  days: DayRecord[];
  weights: WeightEntry[];
  weeklyFreeMeals: WeeklyFreeMeal[];
  monthlyFreeMeals: MonthlyFreeMeal[];
}
