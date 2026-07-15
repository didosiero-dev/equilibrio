import { describe, it, expect } from 'vitest';
import { toDisplay, toKg, unitLabel, weightStats, sortByDate } from '@/domain/weight';
import type { WeightEntry } from '@/types';

function entry(date: string, weightKg: number): WeightEntry {
  return { id: date, date, weightKg, createdAt: 0 };
}

describe('conversión de unidades', () => {
  it('muestra kilogramos sin transformar', () => {
    expect(toDisplay(78.4, 'kg')).toBe(78.4);
  });

  it('convierte kilogramos a libras', () => {
    expect(toDisplay(80, 'lb')).toBeCloseTo(176.4, 1);
  });

  it('convierte libras de vuelta a kilogramos', () => {
    expect(toKg(176.4, 'lb')).toBeCloseTo(80, 1);
  });

  it('es reversible dentro del redondeo', () => {
    const original = 72.5;
    expect(toKg(toDisplay(original, 'lb'), 'lb')).toBeCloseTo(original, 1);
  });

  it('deja los kilogramos intactos al convertir', () => {
    expect(toKg(72.5, 'kg')).toBe(72.5);
  });

  it('devuelve la etiqueta de la unidad', () => {
    expect(unitLabel('kg')).toBe('kg');
    expect(unitLabel('lb')).toBe('lb');
  });
});

describe('sortByDate', () => {
  it('ordena de más antiguo a más reciente sin mutar el original', () => {
    const input = [entry('2025-03-01', 76), entry('2025-01-01', 78)];
    const sorted = sortByDate(input);
    expect(sorted.map((e) => e.date)).toEqual(['2025-01-01', '2025-03-01']);
    expect(input[0].date).toBe('2025-03-01');
  });
});

describe('weightStats', () => {
  it('devuelve valores neutros sin registros', () => {
    const s = weightStats([]);
    expect(s.first).toBeUndefined();
    expect(s.last).toBeUndefined();
    expect(s.changeFromStartKg).toBe(0);
  });

  it('calcula primero, último, mínimo y máximo', () => {
    const s = weightStats([
      entry('2025-01-01', 80),
      entry('2025-02-01', 77.2),
      entry('2025-03-01', 78.5),
    ]);
    expect(s.first?.weightKg).toBe(80);
    expect(s.last?.weightKg).toBe(78.5);
    expect(s.min?.weightKg).toBe(77.2);
    expect(s.max?.weightKg).toBe(80);
  });

  it('calcula el cambio desde el inicio (negativo al bajar)', () => {
    const s = weightStats([entry('2025-01-01', 80), entry('2025-03-01', 76)]);
    expect(s.changeFromStartKg).toBeCloseTo(-4, 5);
  });

  it('no depende del orden de entrada', () => {
    const s = weightStats([entry('2025-03-01', 76), entry('2025-01-01', 80)]);
    expect(s.first?.weightKg).toBe(80);
    expect(s.last?.weightKg).toBe(76);
  });
});
