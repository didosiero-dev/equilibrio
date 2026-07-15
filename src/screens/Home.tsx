import { useMemo } from 'react';
import { CalendarClock, Gift, Scale, ChevronRight } from 'lucide-react';
import type { Screen } from '@/App';
import { useApp } from '@/store/AppStore';
import { HabitControl } from '@/components/HabitControl';
import { ProgressRing } from '@/components/ProgressRing';
import { useToast } from '@/components/Toast';
import { HABITS } from '@/domain/constants';
import { dayKey, formatLong, keyToDate } from '@/domain/dates';
import { scoreDay, dayMessage, freeMealHabit } from '@/domain/scoring';
import { weeklyProgress } from '@/domain/freeMeals';
import { WEIGHT_REMINDER_DAYS } from '@/domain/constants';
import { sortByDate } from '@/domain/weight';
import { differenceInCalendarDays } from 'date-fns';
import type { HabitId, HabitStatus } from '@/types';

interface HomeProps {
  onOpenDate: (date: string) => void;
  onNavigate: (screen: Screen) => void;
}

export function HomeScreen({ onNavigate }: HomeProps) {
  const app = useApp();
  const toast = useToast();
  const today = dayKey();
  const day = app.getDay(today) ?? app.ensureDay(today);
  const score = scoreDay(day);
  const fmHabit = freeMealHabit(day);

  const weekly = useMemo(
    () => weeklyProgress(keyToDate(today), app.getDay, app.settings),
  // `getDay` lee de una ref interna del store, así que no cambia de identidad
  // cuando se actualizan los días. Dependemos de `app.days` a propósito para
  // recalcular al marcar un hábito; sin ella el progreso se quedaría obsoleto.
  // eslint-disable-next-line react-hooks/exhaustive-deps
    [today, app.days, app.settings, app.getDay],
  );

  const fm = app.ensureWeeklyFreeMeal(today);

  const daysSinceWeight = useMemo(() => {
    if (app.weights.length === 0) return Infinity;
    const last = sortByDate(app.weights).at(-1)!;
    return differenceInCalendarDays(new Date(), keyToDate(last.date));
  }, [app.weights]);
  const needsWeight = daysSinceWeight >= WEIGHT_REMINDER_DAYS;

  const onHabit = (habit: HabitId, status: HabitStatus) => {
    void app.setHabit(today, habit, status);
  };

  return (
    <div className="space-y-5">
      <header>
        <p className="text-sm font-medium capitalize text-muted">{formatLong(today)}</p>
        <h1 className="mt-0.5 font-display text-2xl font-semibold text-ink">Hoy</h1>
      </header>

      {/* Puntuación del día */}
      <section className="card flex flex-col items-center p-6">
        <ProgressRing value={score.value} label="del día" sublabel={dayMessage(day)} />
        <p className="mt-4 text-center text-sm text-muted">
          {score.complete
            ? 'Día completo. Puedes editarlo si algo cambió.'
            : 'Marca tus hábitos según avance el día.'}
        </p>
      </section>

      {/* Aviso de peso */}
      {needsWeight && (
        <button
          onClick={() => onNavigate('progress')}
          className="card flex w-full items-center gap-3 border-reward/40 bg-reward-soft p-4 text-left"
        >
          <Scale className="shrink-0 text-reward" size={22} aria-hidden />
          <span className="flex-1 text-sm font-medium text-ink">
            {app.weights.length === 0
              ? 'Añade tu primer registro de peso.'
              : 'Han pasado 7 días. ¿Registramos tu peso?'}
          </span>
          <ChevronRight size={18} className="text-muted" aria-hidden />
        </button>
      )}

      {/* Progreso semanal / comida libre */}
      <section className="card p-4">
        <div className="flex items-center justify-between">
          <h2 className="flex items-center gap-2 font-medium text-ink">
            <Gift size={18} className="text-reward" aria-hidden /> Comida libre
          </h2>
          <button className="text-sm font-medium text-primary" onClick={() => onNavigate('free')}>
            Ver
          </button>
        </div>

        {weekly.unlocked ? (
          <p className="mt-2 text-sm font-medium text-success">
            ¡Desbloqueada! Disfrútala el {fm.meal === 'lunch' ? 'a la comida' : 'en la cena'}.
          </p>
        ) : (
          <>
            <div className="mt-3 h-2.5 w-full overflow-hidden rounded-full bg-surface-2">
              <div
                className="h-full rounded-full bg-primary transition-all"
                style={{ width: `${Math.min(100, (weekly.average / weekly.threshold) * 100)}%` }}
              />
            </div>
            <p className="mt-2 text-sm text-muted">
              Media de la semana: <span className="font-medium text-ink">{weekly.average}%</span>.{' '}
              {weekly.allComplete
                ? weekly.meetsThreshold
                  ? 'Objetivo alcanzado.'
                  : `Te faltan ${weekly.remaining} puntos de media.`
                : `Necesitas ${weekly.threshold}% de media y completar de lunes a viernes.`}
            </p>
          </>
        )}
      </section>

      {/* Hábitos de hoy */}
      <section className="space-y-2.5">
        <h2 className="px-1 text-sm font-semibold uppercase tracking-wide text-muted">Hábitos de hoy</h2>
        {HABITS.map((h) => (
          <HabitControl
            key={h.id}
            habit={h.id}
            status={day.habits[h.id]}
            freeMeal={fmHabit === h.id}
            onChange={(s) => onHabit(h.id, s)}
          />
        ))}
      </section>

      {!day.closed && (
        <button
          className="btn-ghost w-full"
          onClick={() => {
            void app.closeDay(today);
            toast('Día cerrado. Los pendientes cuentan como no conseguidos.', 'info');
          }}
        >
          <CalendarClock size={18} aria-hidden /> Cerrar el día
        </button>
      )}
    </div>
  );
}
