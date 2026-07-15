import { Pencil } from 'lucide-react';
import { Sheet } from './Sheet';
import { HabitControl } from './HabitControl';
import { ProgressRing } from './ProgressRing';
import { Segmented } from './ui';
import { useApp } from '@/store/AppStore';
import { HABITS } from '@/domain/constants';
import { formatLong, isFuture } from '@/domain/dates';
import { scoreDay, dayMessage, freeMealHabit } from '@/domain/scoring';
import type { HabitId, HabitStatus, MealSlot } from '@/types';

interface DayDetailProps {
  date: string | null;
  onClose: () => void;
}

export function DayDetail({ date, onClose }: DayDetailProps) {
  const app = useApp();
  if (!date) return null;

  const future = isFuture(date);
  const day = app.getDay(date) ?? app.ensureDay(date);
  const score = scoreDay(day);
  const fmHabit = freeMealHabit(date ? day : day);

  const setHabit = (habit: HabitId, status: HabitStatus) => {
    if (future) return;
    void app.setHabit(date, habit, status);
  };

  const toggleFreeMeal = (meal: MealSlot | 'none') => {
    if (meal === 'none') void app.setFreeMealUse(date, undefined);
    else void app.setFreeMealUse(date, { source: 'weekly', meal });
  };

  return (
    <Sheet open={date !== null} onClose={onClose} title={formatLong(date)}>
      {future ? (
        <p className="rounded-xl bg-surface-2 p-4 text-sm text-muted">
          Es un día futuro. Podrás registrar sus hábitos cuando llegue.
        </p>
      ) : (
        <div className="space-y-4">
          <div className="flex items-center gap-4">
            <ProgressRing value={score.value} size={104} stroke={10} label="día" />
            <div>
              <p className="font-display text-lg font-semibold text-ink">{dayMessage(day)}</p>
              {day.editedAfterClose && (
                <span className="chip mt-1 bg-surface-2 text-muted">
                  <Pencil size={13} aria-hidden /> Modificado
                </span>
              )}
            </div>
          </div>

          <div>
            <span className="label">Comida libre en este día</span>
            <Segmented
              ariaLabel="Comida libre"
              value={day.freeMeal?.meal ?? 'none'}
              onChange={(v) => toggleFreeMeal(v as MealSlot | 'none')}
              options={[
                { value: 'none', label: 'Ninguna' },
                { value: 'lunch', label: 'Comida' },
                { value: 'dinner', label: 'Cena' },
              ]}
            />
          </div>

          <div className="space-y-2.5">
            {HABITS.map((h) => (
              <HabitControl
                key={h.id}
                habit={h.id}
                status={day.habits[h.id]}
                freeMeal={fmHabit === h.id}
                onChange={(s) => setHabit(h.id, s)}
              />
            ))}
          </div>

          {!day.closed && (
            <button className="btn-ghost w-full" onClick={() => void app.closeDay(date)}>
              Cerrar el día
            </button>
          )}
        </div>
      )}
    </Sheet>
  );
}
