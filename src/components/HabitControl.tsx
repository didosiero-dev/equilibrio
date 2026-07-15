import { Check, Minus, X } from 'lucide-react';
import type { HabitId, HabitStatus } from '@/types';
import { habitMeta } from '@/domain/constants';

interface HabitControlProps {
  habit: HabitId;
  status: HabitStatus;
  onChange: (status: HabitStatus) => void;
  freeMeal?: boolean;
}

const OPTIONS: { value: HabitStatus; label: string; icon: typeof Check }[] = [
  { value: 'missed', label: 'No', icon: X },
  { value: 'pending', label: 'Pendiente', icon: Minus },
  { value: 'done', label: 'Sí', icon: Check },
];

export function HabitControl({ habit, status, onChange, freeMeal }: HabitControlProps) {
  const meta = habitMeta(habit);

  return (
    <div className="card p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="font-medium text-ink">{meta.label}</p>
          <p className="mt-0.5 text-sm text-muted">{meta.hint}</p>
        </div>
        {freeMeal && (
          <span className="chip shrink-0 bg-reward-soft text-reward">Comida libre</span>
        )}
      </div>

      <div
        role="radiogroup"
        aria-label={meta.label}
        className="mt-3 grid grid-cols-3 gap-1.5 rounded-xl bg-surface-2 p-1"
      >
        {OPTIONS.map((opt) => {
          const active = status === opt.value;
          const Icon = opt.icon;
          const activeTone =
            opt.value === 'done'
              ? 'bg-success text-white'
              : opt.value === 'missed'
                ? 'bg-danger text-white'
                : 'bg-surface text-ink shadow-sm';
          return (
            <button
              key={opt.value}
              role="radio"
              aria-checked={active}
              disabled={freeMeal && opt.value !== 'done'}
              onClick={() => onChange(opt.value)}
              className={`flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg px-2 text-sm font-medium transition-colors ${
                active ? activeTone : 'text-muted hover:text-ink'
              } disabled:opacity-40`}
            >
              <Icon size={16} aria-hidden />
              {opt.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}
