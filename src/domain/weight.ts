import type { WeightEntry, WeightUnit } from '@/types';

const LB_PER_KG = 2.2046226218;

export function toDisplay(weightKg: number, unit: WeightUnit): number {
  const v = unit === 'lb' ? weightKg * LB_PER_KG : weightKg;
  return Math.round(v * 10) / 10;
}

export function toKg(value: number, unit: WeightUnit): number {
  const kg = unit === 'lb' ? value / LB_PER_KG : value;
  return Math.round(kg * 100) / 100;
}

export function unitLabel(unit: WeightUnit): string {
  return unit === 'lb' ? 'lb' : 'kg';
}

export interface WeightStats {
  first?: WeightEntry;
  last?: WeightEntry;
  min?: WeightEntry;
  max?: WeightEntry;
  changeFromStartKg: number;
}

/** Ordena por fecha ascendente. */
export function sortByDate(entries: WeightEntry[]): WeightEntry[] {
  return [...entries].sort((a, b) => a.date.localeCompare(b.date));
}

export function weightStats(entries: WeightEntry[]): WeightStats {
  if (entries.length === 0) return { changeFromStartKg: 0 };
  const sorted = sortByDate(entries);
  const first = sorted[0];
  const last = sorted[sorted.length - 1];
  let min = sorted[0];
  let max = sorted[0];
  for (const e of sorted) {
    if (e.weightKg < min.weightKg) min = e;
    if (e.weightKg > max.weightKg) max = e;
  }
  return { first, last, min, max, changeFromStartKg: last.weightKg - first.weightKg };
}
