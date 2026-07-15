import { describe, it, expect } from 'vitest';
import {
  dayKey,
  keyToDate,
  monthKey,
  weekStartKey,
  weekdaysMonToFri,
  fullWeek,
  monthGrid,
  daysBetween,
  isToday,
  sameMonthKey,
  sameWeek,
} from '@/domain/dates';

describe('dayKey y keyToDate', () => {
  it('formatea una fecha local como YYYY-MM-DD', () => {
    expect(dayKey(new Date(2025, 0, 6))).toBe('2025-01-06');
  });

  it('es reversible sin desplazar el día', () => {
    const key = '2025-07-15';
    expect(dayKey(keyToDate(key))).toBe(key);
  });

  it('usa mediodía para no saltar de día por husos horarios', () => {
    expect(keyToDate('2025-07-15').getHours()).toBe(12);
  });

  it('no desplaza el día en un cambio de horario de verano', () => {
    // En España el cambio a horario de verano de 2025 fue el 30 de marzo.
    expect(dayKey(keyToDate('2025-03-30'))).toBe('2025-03-30');
  });
});

describe('semanas', () => {
  it('el lunes es el inicio de semana', () => {
    // 8 enero 2025 es miércoles; su lunes es el 6.
    expect(weekStartKey(new Date(2025, 0, 8))).toBe('2025-01-06');
  });

  it('un domingo pertenece a la semana que empezó el lunes anterior', () => {
    // 12 enero 2025 es domingo.
    expect(weekStartKey(new Date(2025, 0, 12))).toBe('2025-01-06');
  });

  it('weekdaysMonToFri devuelve exactamente cinco días laborables', () => {
    const w = weekdaysMonToFri(new Date(2025, 0, 8));
    expect(w).toEqual(['2025-01-06', '2025-01-07', '2025-01-08', '2025-01-09', '2025-01-10']);
  });

  it('fullWeek devuelve siete días de lunes a domingo', () => {
    const w = fullWeek(new Date(2025, 0, 8));
    expect(w).toHaveLength(7);
    expect(w[0]).toBe('2025-01-06');
    expect(w[6]).toBe('2025-01-12');
  });

  it('detecta días de la misma semana aunque cambie el mes', () => {
    // 31 de marzo de 2025 (lunes) y 2 de abril (miércoles) son la misma semana.
    expect(sameWeek('2025-03-31', '2025-04-02')).toBe(true);
  });
});

describe('monthGrid', () => {
  it('siempre devuelve semanas completas de siete días', () => {
    const grid = monthGrid(new Date(2025, 1, 1));
    expect(grid.length % 7).toBe(0);
  });

  it('marca correctamente los días de meses adyacentes', () => {
    // Febrero 2025 empieza en sábado, así que la cuadrícula arranca en enero.
    const grid = monthGrid(new Date(2025, 1, 1));
    expect(grid[0].inMonth).toBe(false);
    expect(grid.filter((d) => d.inMonth)).toHaveLength(28);
  });

  it('cubre un febrero bisiesto completo', () => {
    const grid = monthGrid(new Date(2024, 1, 1));
    expect(grid.filter((d) => d.inMonth)).toHaveLength(29);
    expect(grid.some((d) => d.key === '2024-02-29')).toBe(true);
  });

  it('cruza correctamente el cambio de año', () => {
    const grid = monthGrid(new Date(2024, 11, 1));
    expect(grid.filter((d) => d.inMonth)).toHaveLength(31);
    expect(grid.some((d) => d.key.startsWith('2025-01'))).toBe(true);
  });
});

describe('comparaciones', () => {
  it('daysBetween cuenta días naturales y es simétrico', () => {
    expect(daysBetween('2025-01-01', '2025-01-08')).toBe(7);
    expect(daysBetween('2025-01-08', '2025-01-01')).toBe(7);
  });

  it('daysBetween cruza el cambio de año', () => {
    expect(daysBetween('2024-12-31', '2025-01-01')).toBe(1);
  });

  it('isToday reconoce la fecha actual', () => {
    expect(isToday(dayKey())).toBe(true);
    expect(isToday('1999-01-01')).toBe(false);
  });

  it('sameMonthKey distingue meses', () => {
    expect(sameMonthKey('2025-01-05', '2025-01-28')).toBe(true);
    expect(sameMonthKey('2025-01-31', '2025-02-01')).toBe(false);
  });

  it('monthKey formatea el mes', () => {
    expect(monthKey(new Date(2025, 0, 6))).toBe('2025-01');
  });
});
