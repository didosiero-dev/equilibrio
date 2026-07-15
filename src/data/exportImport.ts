import { DATA_VERSION } from '@/domain/constants';
import { HABIT_IDS } from '@/types';
import type { AppData } from '@/types';
import { scoreDay } from '@/domain/scoring';
import { toDisplay, unitLabel } from '@/domain/weight';

export function buildExport(data: Omit<AppData, 'version' | 'exportedAt'>): AppData {
  return { version: DATA_VERSION, exportedAt: Date.now(), ...data };
}

export function toJSON(data: AppData): string {
  return JSON.stringify(data, null, 2);
}

export type ValidationResult = { ok: true; data: AppData } | { ok: false; error: string };

/** Valida de forma estricta un JSON importado antes de sobrescribir nada. */
export function validateImport(raw: string): ValidationResult {
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return { ok: false, error: 'El archivo no es un JSON válido.' };
  }
  if (!parsed || typeof parsed !== 'object') {
    return { ok: false, error: 'El archivo no tiene el formato esperado.' };
  }
  const d = parsed as Record<string, unknown>;
  const arrays = ['days', 'weights', 'weeklyFreeMeals', 'monthlyFreeMeals'];
  for (const key of arrays) {
    if (d[key] !== undefined && !Array.isArray(d[key])) {
      return { ok: false, error: `El campo "${key}" está dañado.` };
    }
  }
  if (!d.settings || typeof d.settings !== 'object') {
    return { ok: false, error: 'Faltan los ajustes en el archivo.' };
  }
  // Comprobaciones mínimas de forma sobre los días.
  const days = (d.days as unknown[]) ?? [];
  for (const day of days) {
    const dr = day as Record<string, unknown>;
    if (typeof dr.date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(dr.date)) {
      return { ok: false, error: 'Hay días con fechas no válidas.' };
    }
    if (!dr.habits || typeof dr.habits !== 'object') {
      return { ok: false, error: 'Hay días sin hábitos válidos.' };
    }
  }
  return { ok: true, data: normalize(d) };
}

function normalize(d: Record<string, unknown>): AppData {
  return {
    version: typeof d.version === 'number' ? d.version : DATA_VERSION,
    exportedAt: typeof d.exportedAt === 'number' ? d.exportedAt : Date.now(),
    settings: d.settings as AppData['settings'],
    days: (d.days as AppData['days']) ?? [],
    weights: (d.weights as AppData['weights']) ?? [],
    weeklyFreeMeals: (d.weeklyFreeMeals as AppData['weeklyFreeMeals']) ?? [],
    monthlyFreeMeals: (d.monthlyFreeMeals as AppData['monthlyFreeMeals']) ?? [],
  };
}

export function scoresToCSV(data: AppData): string {
  const header = ['fecha', 'puntuacion', 'cerrado', ...HABIT_IDS].join(',');
  const rows = [...data.days]
    .sort((a, b) => a.date.localeCompare(b.date))
    .map((day) => {
      const score = scoreDay(day).value;
      const statuses = HABIT_IDS.map((id) => day.habits[id]);
      return [day.date, score, day.closed ? 'si' : 'no', ...statuses].join(',');
    });
  return [header, ...rows].join('\n');
}

export function weightsToCSV(data: AppData): string {
  const unit = data.settings.unit;
  const header = ['fecha', `peso_${unitLabel(unit)}`, 'nota'].join(',');
  const rows = [...data.weights]
    .sort((a, b) => a.date.localeCompare(b.date))
    .map((w) => [w.date, toDisplay(w.weightKg, unit), csvEscape(w.note ?? '')].join(','));
  return [header, ...rows].join('\n');
}

function csvEscape(s: string): string {
  if (/[",\n]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
  return s;
}

export function downloadText(filename: string, text: string, mime = 'application/json'): void {
  const blob = new Blob([text], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
