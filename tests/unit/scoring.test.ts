import { describe, it, expect } from 'vitest';
import { scoreDay, scoreMessage, dayMessage, effectiveStatus, weightsSum, isValidWeights } from '@/domain/scoring';
import { DEFAULT_WEIGHTS } from '@/domain/constants';
import type { DayRecord } from '@/types';

function makeDay(partial: Partial<DayRecord> = {}): DayRecord {
  return {
    date: '2025-01-06',
    habits: { breakfast: 'done', lunch: 'done', snacking: 'done', dinner: 'done', alcohol: 'done' },
    weights: { ...DEFAULT_WEIGHTS },
    closed: false,
    editedAfterClose: false,
    updatedAt: 0,
    ...partial,
  };
}

describe('scoreDay', () => {
  it('da 100 cuando todos los hábitos se consiguen', () => {
    expect(scoreDay(makeDay()).value).toBe(100);
  });

  it('resta la ponderación de un hábito no conseguido', () => {
    const day = makeDay({ habits: { breakfast: 'done', lunch: 'done', snacking: 'done', dinner: 'missed', alcohol: 'done' } });
    expect(scoreDay(day).value).toBe(70); // 100 - 30 (cena)
  });

  it('no penaliza los pendientes si el día no está cerrado', () => {
    const day = makeDay({ habits: { breakfast: 'pending', lunch: 'done', snacking: 'done', dinner: 'done', alcohol: 'done' } });
    // breakfast pendiente no suma pero tampoco se considera perdido: 100 - 12
    expect(scoreDay(day).value).toBe(88);
    expect(scoreDay(day).complete).toBe(false);
  });

  it('cuenta pendientes como no conseguidos cuando el día está cerrado', () => {
    const day = makeDay({
      closed: true,
      habits: { breakfast: 'pending', lunch: 'done', snacking: 'done', dinner: 'done', alcohol: 'done' },
    });
    expect(effectiveStatus(day, 'breakfast')).toBe('missed');
    expect(scoreDay(day).complete).toBe(true);
  });

  it('la comida libre no penaliza el hábito cubierto', () => {
    const day = makeDay({
      habits: { breakfast: 'done', lunch: 'done', snacking: 'done', dinner: 'missed', alcohol: 'done' },
      freeMeal: { source: 'weekly', meal: 'dinner' },
    });
    // La cena estaba "missed" pero la comida libre la cubre → 100
    expect(scoreDay(day).value).toBe(100);
    expect(scoreDay(day).freeMealHabit).toBe('dinner');
  });

  it('usa el snapshot de pesos del día, no los actuales', () => {
    const day = makeDay({
      weights: { breakfast: 50, lunch: 20, snacking: 10, dinner: 10, alcohol: 10 },
      habits: { breakfast: 'done', lunch: 'missed', snacking: 'missed', dinner: 'missed', alcohol: 'missed' },
    });
    expect(scoreDay(day).value).toBe(50);
  });
});

describe('scoreMessage', () => {
  it('devuelve mensajes motivadores por tramo', () => {
    expect(scoreMessage(95)).toBe('Excelente día');
    expect(scoreMessage(85)).toBe('Objetivo conseguido');
    expect(scoreMessage(70)).toBe('Buen progreso');
    expect(scoreMessage(40)).toBe('Mañana tienes una nueva oportunidad');
  });
});

describe('dayMessage', () => {
  it('invita a empezar cuando el día está intacto', () => {
    const day = makeDay({
      habits: { breakfast: 'pending', lunch: 'pending', snacking: 'pending', dinner: 'pending', alcohol: 'pending' },
    });
    expect(dayMessage(day)).toBe('Tu día empieza aquí');
  });

  it('da veredicto en cuanto se marca algo', () => {
    const day = makeDay({
      habits: { breakfast: 'done', lunch: 'pending', snacking: 'pending', dinner: 'pending', alcohol: 'pending' },
    });
    expect(dayMessage(day)).toBe('Mañana tienes una nueva oportunidad');
  });

  it('un día intacto pero cerrado sí recibe veredicto', () => {
    const day = makeDay({
      closed: true,
      habits: { breakfast: 'pending', lunch: 'pending', snacking: 'pending', dinner: 'pending', alcohol: 'pending' },
    });
    expect(dayMessage(day)).toBe('Mañana tienes una nueva oportunidad');
  });

  it('felicita un día completo', () => {
    expect(dayMessage(makeDay())).toBe('Excelente día');
  });
});

describe('validación de ponderaciones', () => {
  it('la distribución por defecto suma 100', () => {
    expect(weightsSum(DEFAULT_WEIGHTS)).toBe(100);
    expect(isValidWeights(DEFAULT_WEIGHTS)).toBe(true);
  });
  it('detecta sumas inválidas', () => {
    expect(isValidWeights({ breakfast: 10, lunch: 10, snacking: 10, dinner: 10, alcohol: 10 })).toBe(false);
  });
});
