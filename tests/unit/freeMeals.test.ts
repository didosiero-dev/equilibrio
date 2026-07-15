import { describe, it, expect } from 'vitest';
import { weeklyProgress, validateWeeklyMove, validateMonthlyPlacement } from '@/domain/freeMeals';
import { DEFAULT_SETTINGS, DEFAULT_WEIGHTS } from '@/domain/constants';
import { weekdaysMonToFri } from '@/domain/dates';
import type { DayRecord, HabitId, HabitStatus, Settings } from '@/types';

const SETTINGS: Settings = { ...DEFAULT_SETTINGS, weeklyThreshold: 80 };

function dayWith(date: string, statuses: Partial<Record<HabitId, HabitStatus>>, closed = true): DayRecord {
  return {
    date,
    habits: {
      breakfast: 'done',
      lunch: 'done',
      snacking: 'done',
      dinner: 'done',
      alcohol: 'done',
      ...statuses,
    },
    weights: { ...DEFAULT_WEIGHTS },
    closed,
    editedAfterClose: false,
    updatedAt: 0,
  };
}

/** Miércoles 8 de enero de 2025, para tener una semana estable de referencia. */
const REF = new Date(2025, 0, 8);
const WEEK = weekdaysMonToFri(REF); // lun 6 … vie 10

describe('weeklyProgress', () => {
  it('no desbloquea si faltan días por completar', () => {
    const days = new Map([[WEEK[0], dayWith(WEEK[0], {})]]);
    const p = weeklyProgress(REF, (k) => days.get(k), SETTINGS);
    expect(p.allComplete).toBe(false);
    expect(p.unlocked).toBe(false);
    expect(p.average).toBe(100);
  });

  it('desbloquea con los 5 días completos y media por encima del umbral', () => {
    const days = new Map(WEEK.map((k) => [k, dayWith(k, {})]));
    const p = weeklyProgress(REF, (k) => days.get(k), SETTINGS);
    expect(p.allComplete).toBe(true);
    expect(p.average).toBe(100);
    expect(p.meetsThreshold).toBe(true);
    expect(p.unlocked).toBe(true);
    expect(p.remaining).toBe(0);
  });

  it('no desbloquea si la media queda por debajo del umbral', () => {
    // Cada día pierde la cena (30) → 70 de media, por debajo de 80.
    const days = new Map(WEEK.map((k) => [k, dayWith(k, { dinner: 'missed' })]));
    const p = weeklyProgress(REF, (k) => days.get(k), SETTINGS);
    expect(p.allComplete).toBe(true);
    expect(p.average).toBe(70);
    expect(p.meetsThreshold).toBe(false);
    expect(p.unlocked).toBe(false);
    expect(p.remaining).toBe(10);
  });

  it('solo promedia los días ya resueltos', () => {
    const days = new Map([
      [WEEK[0], dayWith(WEEK[0], {})],
      [WEEK[1], dayWith(WEEK[1], { dinner: 'missed' })],
    ]);
    const p = weeklyProgress(REF, (k) => days.get(k), SETTINGS);
    expect(p.average).toBe(85); // (100 + 70) / 2
    expect(p.scores.filter((s) => s === null)).toHaveLength(3);
  });
});

describe('validateWeeklyMove', () => {
  it('permite mover dentro de la misma semana', () => {
    expect(validateWeeklyMove('2025-01-11', '2025-01-09', SETTINGS).ok).toBe(true);
  });

  it('rechaza mover fuera de la semana con los ajustes por defecto', () => {
    expect(validateWeeklyMove('2025-01-11', '2025-01-18', SETTINGS).ok).toBe(false);
  });

  it('permite mover dentro del mes si está activada la opción', () => {
    const s = { ...SETTINGS, allowMoveWithinMonth: true };
    expect(validateWeeklyMove('2025-01-11', '2025-01-25', s).ok).toBe(true);
  });

  it('rechaza mover a otro mes aunque se permita todo el mes', () => {
    const s = { ...SETTINGS, allowMoveWithinMonth: true };
    expect(validateWeeklyMove('2025-01-25', '2025-02-01', s).ok).toBe(false);
  });
});

describe('validateMonthlyPlacement', () => {
  it('rechaza fechas fuera del mes indicado', () => {
    expect(validateMonthlyPlacement('2025-01', '2025-02-03', false).ok).toBe(false);
  });

  it('acepta una fecha dentro del mes', () => {
    expect(validateMonthlyPlacement('2025-01', '2025-01-20', false).ok).toBe(true);
  });

  it('avisa si ya hay otra comida libre ese día', () => {
    const r = validateMonthlyPlacement('2025-01', '2025-01-20', true);
    expect(r.ok).toBe(true);
    if (r.ok) expect(r.warning).toBeTruthy();
  });
});
