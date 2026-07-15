import { Minus, Plus } from 'lucide-react';
import { HABIT_IDS, type HabitId, type HabitWeights } from '@/types';
import { habitMeta } from '@/domain/constants';
import { weightsSum } from '@/domain/scoring';

interface WeightsEditorProps {
  value: HabitWeights;
  onChange: (weights: HabitWeights) => void;
  step?: number;
}

/**
 * Ajusta un hábito y compensa la diferencia en otro para mantener la suma en 100.
 * Así nunca queda un total inválido.
 */
export function WeightsEditor({ value, onChange, step = 1 }: WeightsEditorProps) {
  const sum = weightsSum(value);

  const adjust = (id: HabitId, delta: number) => {
    const next = { ...value };
    const target = Math.max(0, Math.min(100, next[id] + delta));
    const applied = target - next[id];
    if (applied === 0) return;
    // Compensa en el siguiente hábito con margen suficiente.
    const others = HABIT_IDS.filter((h) => h !== id);
    const compensator = others.find((h) => next[h] - applied >= 0);
    if (!compensator) return;
    next[id] = target;
    next[compensator] = next[compensator] - applied;
    onChange(next);
  };

  return (
    <div className="space-y-2">
      {HABIT_IDS.map((id) => (
        <div key={id} className="flex items-center gap-3 rounded-xl bg-surface-2 p-2.5">
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium text-ink">{habitMeta(id).short}</p>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => adjust(id, -step)}
              aria-label={`Bajar ${habitMeta(id).short}`}
              className="btn-ghost h-9 w-9 rounded-full p-0"
            >
              <Minus size={16} aria-hidden />
            </button>
            <span className="w-12 text-center font-semibold tabular-nums text-ink">{value[id]}%</span>
            <button
              onClick={() => adjust(id, step)}
              aria-label={`Subir ${habitMeta(id).short}`}
              className="btn-ghost h-9 w-9 rounded-full p-0"
            >
              <Plus size={16} aria-hidden />
            </button>
          </div>
        </div>
      ))}
      <div
        className={`flex items-center justify-between rounded-xl px-3 py-2 text-sm font-medium ${
          sum === 100 ? 'bg-primary-soft text-primary' : 'bg-reward-soft text-reward'
        }`}
      >
        <span>Total</span>
        <span className="tabular-nums">{sum}%{sum !== 100 && ' — debe sumar 100'}</span>
      </div>
    </div>
  );
}
