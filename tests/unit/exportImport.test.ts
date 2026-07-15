import { describe, it, expect } from 'vitest';
import { buildExport, toJSON, validateImport, scoresToCSV, weightsToCSV } from '@/data/exportImport';
import { DEFAULT_SETTINGS, DEFAULT_WEIGHTS } from '@/domain/constants';
import type { AppData, DayRecord } from '@/types';

function sampleDay(date: string): DayRecord {
  return {
    date,
    habits: { breakfast: 'done', lunch: 'done', snacking: 'missed', dinner: 'done', alcohol: 'done' },
    weights: { ...DEFAULT_WEIGHTS },
    closed: true,
    editedAfterClose: false,
    updatedAt: 0,
  };
}

function sampleData(): AppData {
  return buildExport({
    settings: { ...DEFAULT_SETTINGS, onboarded: true },
    days: [sampleDay('2025-01-07'), sampleDay('2025-01-06')],
    weights: [
      { id: 'a', date: '2025-01-06', weightKg: 78.4, createdAt: 0 },
      { id: 'b', date: '2025-01-13', weightKg: 77.9, note: 'Tras la cena, con nota', createdAt: 0 },
    ],
    weeklyFreeMeals: [{ weekStart: '2025-01-06', date: '2025-01-11', originalDate: '2025-01-11', meal: 'dinner' }],
    monthlyFreeMeals: [{ month: '2025-01', date: null, meal: 'dinner' }],
  });
}

describe('buildExport', () => {
  it('añade versión y marca de tiempo', () => {
    const data = sampleData();
    expect(data.version).toBe(1);
    expect(typeof data.exportedAt).toBe('number');
  });
});

describe('ciclo exportar → importar', () => {
  it('conserva los datos intactos', () => {
    const original = sampleData();
    const result = validateImport(toJSON(original));
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.data.days).toHaveLength(2);
      expect(result.data.weights).toHaveLength(2);
      expect(result.data.settings.onboarded).toBe(true);
      expect(result.data.weeklyFreeMeals[0].date).toBe('2025-01-11');
    }
  });
});

describe('validateImport', () => {
  it('rechaza texto que no es JSON', () => {
    const r = validateImport('esto no es json');
    expect(r.ok).toBe(false);
  });

  it('rechaza un JSON sin ajustes', () => {
    const r = validateImport(JSON.stringify({ days: [] }));
    expect(r.ok).toBe(false);
  });

  it('rechaza días con fecha inválida', () => {
    const bad = { settings: DEFAULT_SETTINGS, days: [{ date: '7 de enero', habits: {} }] };
    const r = validateImport(JSON.stringify(bad));
    expect(r.ok).toBe(false);
  });

  it('rechaza días sin hábitos', () => {
    const bad = { settings: DEFAULT_SETTINGS, days: [{ date: '2025-01-07' }] };
    const r = validateImport(JSON.stringify(bad));
    expect(r.ok).toBe(false);
  });

  it('rechaza campos que deberían ser listas', () => {
    const bad = { settings: DEFAULT_SETTINGS, days: 'no soy una lista' };
    const r = validateImport(JSON.stringify(bad));
    expect(r.ok).toBe(false);
  });

  it('rellena las listas ausentes al normalizar', () => {
    const r = validateImport(JSON.stringify({ settings: DEFAULT_SETTINGS }));
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(r.data.days).toEqual([]);
      expect(r.data.weights).toEqual([]);
    }
  });
});

describe('exportación CSV', () => {
  it('genera las puntuaciones ordenadas por fecha con cabecera', () => {
    const csv = scoresToCSV(sampleData());
    const lines = csv.split('\n');
    expect(lines[0]).toBe('fecha,puntuacion,cerrado,breakfast,lunch,snacking,dinner,alcohol');
    expect(lines[1]).toContain('2025-01-06');
    expect(lines[2]).toContain('2025-01-07');
    // 100 - 25 (no picotear fallado) = 75
    expect(lines[1]).toContain(',75,');
  });

  it('genera el peso con la unidad configurada', () => {
    const csv = weightsToCSV(sampleData());
    expect(csv.split('\n')[0]).toBe('fecha,peso_kg,nota');
    expect(csv).toContain('2025-01-06,78.4');
  });

  it('escapa las notas con comas', () => {
    const csv = weightsToCSV(sampleData());
    expect(csv).toContain('"Tras la cena, con nota"');
  });
});
