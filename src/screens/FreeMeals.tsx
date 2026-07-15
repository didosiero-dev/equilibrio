import { useMemo, useState } from 'react';
import { Gift, Lock, RotateCcw, Star, CheckCircle2 } from 'lucide-react';
import { useApp } from '@/store/AppStore';
import { Sheet } from '@/components/Sheet';
import { Segmented } from '@/components/ui';
import { useToast } from '@/components/Toast';
import { dayKey, keyToDate, monthKey, formatLong, fullWeek } from '@/domain/dates';
import { weeklyProgress, validateWeeklyMove, validateMonthlyPlacement } from '@/domain/freeMeals';
import type { MealSlot } from '@/types';

export function FreeMealsScreen() {
  const app = useApp();
  const toast = useToast();
  const today = dayKey();

  const weekly = useMemo(
    () => weeklyProgress(new Date(), app.getDay, app.settings),
  // `getDay` lee de una ref interna del store, así que no cambia de identidad
  // cuando se actualizan los días. Dependemos de `app.days` a propósito para
  // recalcular al marcar un hábito; sin ella el progreso se quedaría obsoleto.
  // eslint-disable-next-line react-hooks/exhaustive-deps
    [app.days, app.settings, app.getDay],
  );
  const weeklyFm = app.ensureWeeklyFreeMeal(today);
  const month = monthKey(new Date());
  const monthlyFm = app.ensureMonthlyFreeMeal(month);

  const [moveWeekly, setMoveWeekly] = useState(false);
  const [placeMonthly, setPlaceMonthly] = useState(false);

  // ---- Reubicar semanal ----
  const weekOptions = fullWeek(new Date());

  const doMoveWeekly = (date: string, meal: MealSlot) => {
    const v = validateWeeklyMove(weeklyFm.date, date, app.settings);
    if (!v.ok) {
      toast(v.reason, 'warn');
      return;
    }
    void app.moveWeeklyFreeMeal(weeklyFm.weekStart, date, meal);
    toast('Comida libre reubicada.', 'success');
    setMoveWeekly(false);
  };

  const recoverWeekly = () => {
    void app.moveWeeklyFreeMeal(weeklyFm.weekStart, weeklyFm.originalDate, weeklyFm.meal);
    toast('Fecha original recuperada.', 'info');
  };

  // ---- Colocar mensual ----
  const [monthlyDate, setMonthlyDate] = useState(monthlyFm.date ?? today);
  const [monthlyMeal, setMonthlyMeal] = useState<MealSlot>(monthlyFm.meal);

  const doPlaceMonthly = () => {
    const weeklySameDay = Object.values(app.weeklyFreeMeals).some((f) => f.date === monthlyDate);
    const v = validateMonthlyPlacement(month, monthlyDate, weeklySameDay);
    if (!v.ok) {
      toast(v.reason, 'warn');
      return;
    }
    if (v.warning) {
      // Pedimos confirmación explícita ante fecha pasada o solapamiento.
      const ok = window.confirm(`${v.warning} ¿Colocarla de todos modos?`);
      if (!ok) return;
    }
    void app.setMonthlyFreeMeal(month, monthlyDate, monthlyMeal);
    toast('Comida libre mensual colocada.', 'success');
    setPlaceMonthly(false);
  };

  return (
    <div className="space-y-5">
      <header>
        <h1 className="font-display text-2xl font-semibold text-ink">Comidas libres</h1>
        <p className="mt-1 text-sm text-muted">Tu recompensa por una buena semana, más una extra al mes.</p>
      </header>

      {/* Semanal */}
      <section className={`card p-5 ${weekly.unlocked ? 'border-reward/40' : ''}`}>
        <div className="flex items-center justify-between">
          <h2 className="flex items-center gap-2 font-medium text-ink">
            <Gift size={20} className="text-reward" aria-hidden /> Esta semana
          </h2>
          {weekly.unlocked ? (
            <span className="chip bg-reward-soft text-reward">
              <CheckCircle2 size={14} aria-hidden /> Desbloqueada
            </span>
          ) : (
            <span className="chip bg-surface-2 text-muted">
              <Lock size={14} aria-hidden /> Por desbloquear
            </span>
          )}
        </div>

        {weekly.unlocked ? (
          <p className="mt-3 text-sm text-ink">
            Disfrútala el <span className="font-medium capitalize">{formatLong(weeklyFm.date)}</span> en{' '}
            {weeklyFm.meal === 'lunch' ? 'la comida' : 'la cena'}.
          </p>
        ) : (
          <div className="mt-3">
            <div className="h-2.5 w-full overflow-hidden rounded-full bg-surface-2">
              <div
                className="h-full rounded-full bg-primary transition-all"
                style={{ width: `${Math.min(100, (weekly.average / weekly.threshold) * 100)}%` }}
              />
            </div>
            <p className="mt-2 text-sm text-muted">
              Llevas una media de <span className="font-medium text-ink">{weekly.average}%</span> (objetivo {weekly.threshold}%).{' '}
              {weekly.allComplete
                ? `Te faltan ${weekly.remaining} puntos.`
                : 'Completa de lunes a viernes para optar a ella.'}
            </p>
          </div>
        )}

        <div className="mt-4 flex gap-2">
          <button className="btn-ghost flex-1" onClick={() => setMoveWeekly(true)}>
            Reubicar
          </button>
          {weeklyFm.date !== weeklyFm.originalDate && (
            <button className="btn-ghost" onClick={recoverWeekly} aria-label="Recuperar fecha original">
              <RotateCcw size={18} aria-hidden />
            </button>
          )}
        </div>
      </section>

      {/* Mensual */}
      <section className="card p-5">
        <div className="flex items-center justify-between">
          <h2 className="flex items-center gap-2 font-medium text-ink">
            <Star size={20} className="text-reward" aria-hidden /> Extra del mes
          </h2>
          <span className="chip bg-reward-soft text-reward">Sin condiciones</span>
        </div>
        <p className="mt-3 text-sm text-muted">
          {monthlyFm.date
            ? `Colocada el ${formatLong(monthlyFm.date)} en ${monthlyFm.meal === 'lunch' ? 'la comida' : 'la cena'}.`
            : 'Aún no la has colocado. Ponla en cualquier día de este mes.'}
        </p>
        <button className="btn-reward mt-4 w-full" onClick={() => setPlaceMonthly(true)}>
          {monthlyFm.date ? 'Cambiar fecha' : 'Colocar comida libre'}
        </button>
      </section>

      <p className="px-1 text-xs text-muted">
        Una comida libre afecta solo a una comida (comida o cena); el resto de hábitos del día se
        evalúa con normalidad y esa comida no penaliza tu puntuación.
      </p>

      {/* Reubicar semanal */}
      <Sheet open={moveWeekly} onClose={() => setMoveWeekly(false)} title="Reubicar comida libre">
        <p className="mb-3 text-sm text-muted">
          {app.settings.allowMoveWithinMonth
            ? 'Puedes moverla a cualquier día de este mes.'
            : 'Puedes moverla dentro de esta semana.'}
        </p>
        <MoveForm
          initialDate={weeklyFm.date}
          initialMeal={weeklyFm.meal}
          quickDates={app.settings.allowMoveWithinMonth ? undefined : weekOptions}
          onSubmit={doMoveWeekly}
        />
      </Sheet>

      {/* Colocar mensual */}
      <Sheet open={placeMonthly} onClose={() => setPlaceMonthly(false)} title="Comida libre del mes">
        <label className="block">
          <span className="label">Fecha</span>
          <input
            type="date"
            className="input"
            value={monthlyDate}
            min={`${month}-01`}
            onChange={(e) => setMonthlyDate(e.target.value)}
          />
        </label>
        <div className="mt-3">
          <span className="label">¿Comida o cena?</span>
          <Segmented
            ariaLabel="Comida o cena"
            value={monthlyMeal}
            onChange={setMonthlyMeal}
            options={[
              { value: 'lunch', label: 'Comida' },
              { value: 'dinner', label: 'Cena' },
            ]}
          />
        </div>
        <button className="btn-primary mt-5 w-full" onClick={doPlaceMonthly}>
          Confirmar
        </button>
      </Sheet>
    </div>
  );
}

function MoveForm({
  initialDate,
  initialMeal,
  quickDates,
  onSubmit,
}: {
  initialDate: string;
  initialMeal: MealSlot;
  quickDates?: string[];
  onSubmit: (date: string, meal: MealSlot) => void;
}) {
  const [date, setDate] = useState(initialDate);
  const [meal, setMeal] = useState<MealSlot>(initialMeal);

  return (
    <div>
      {quickDates ? (
        <div className="grid grid-cols-7 gap-1.5">
          {quickDates.map((d) => {
            const active = d === date;
            return (
              <button
                key={d}
                onClick={() => setDate(d)}
                className={`flex flex-col items-center rounded-lg py-2 text-xs font-medium ${
                  active ? 'bg-primary text-primary-ink' : 'bg-surface-2 text-ink'
                }`}
              >
                <span className="capitalize">{['L', 'M', 'X', 'J', 'V', 'S', 'D'][(keyToDate(d).getDay() + 6) % 7]}</span>
                <span>{keyToDate(d).getDate()}</span>
              </button>
            );
          })}
        </div>
      ) : (
        <input type="date" className="input" value={date} onChange={(e) => setDate(e.target.value)} />
      )}

      <div className="mt-4">
        <span className="label">¿Comida o cena?</span>
        <Segmented
          ariaLabel="Comida o cena"
          value={meal}
          onChange={setMeal}
          options={[
            { value: 'lunch', label: 'Comida' },
            { value: 'dinner', label: 'Cena' },
          ]}
        />
      </div>

      <button className="btn-primary mt-5 w-full" onClick={() => onSubmit(date, meal)}>
        Guardar cambios
      </button>
    </div>
  );
}
