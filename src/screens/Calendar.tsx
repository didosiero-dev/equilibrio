import { useEffect, useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Gift, Scale, Star } from 'lucide-react';
import { useApp } from '@/store/AppStore';
import { DayDetail } from '@/components/DayDetail';
import { monthGrid, formatMonthTitle, dayOfMonth, isToday } from '@/domain/dates';
import { addMonths, subMonths } from 'date-fns';
import { scoreDay } from '@/domain/scoring';

interface CalendarProps {
  focusDate?: string;
  onClearFocus: () => void;
}

const WEEKDAY_LABELS = ['L', 'M', 'X', 'J', 'V', 'S', 'D'];

export function CalendarScreen({ focusDate, onClearFocus }: CalendarProps) {
  const app = useApp();
  const [cursor, setCursor] = useState(new Date());
  const [selected, setSelected] = useState<string | null>(null);

  useEffect(() => {
    if (focusDate) {
      setSelected(focusDate);
      onClearFocus();
    }
  }, [focusDate, onClearFocus]);

  const grid = useMemo(() => monthGrid(cursor), [cursor]);
  const weightDates = useMemo(() => new Set(app.weights.map((w) => w.date)), [app.weights]);

  const freeMealByDate = useMemo(() => {
    const map = new Map<string, 'weekly' | 'monthly'>();
    Object.values(app.weeklyFreeMeals).forEach((fm) => map.set(fm.date, 'weekly'));
    Object.values(app.monthlyFreeMeals).forEach((fm) => {
      if (fm.date) map.set(fm.date, 'monthly');
    });
    return map;
  }, [app.weeklyFreeMeals, app.monthlyFreeMeals]);

  return (
    <div className="space-y-5">
      <header className="flex items-center justify-between">
        <button aria-label="Mes anterior" className="btn-ghost h-10 w-10 rounded-full p-0" onClick={() => setCursor((c) => subMonths(c, 1))}>
          <ChevronLeft size={20} aria-hidden />
        </button>
        <h1 className="font-display text-xl font-semibold capitalize text-ink">{formatMonthTitle(cursor)}</h1>
        <button aria-label="Mes siguiente" className="btn-ghost h-10 w-10 rounded-full p-0" onClick={() => setCursor((c) => addMonths(c, 1))}>
          <ChevronRight size={20} aria-hidden />
        </button>
      </header>

      <div className="card p-3">
        <div className="mb-1 grid grid-cols-7 text-center text-xs font-medium text-muted">
          {WEEKDAY_LABELS.map((d) => (
            <span key={d} className="py-1">{d}</span>
          ))}
        </div>
        <div className="grid grid-cols-7 gap-1">
          {grid.map(({ key, inMonth }) => {
            const day = app.getDay(key);
            const score = day ? scoreDay(day) : null;
            const complete = day && (day.closed || score?.complete);
            const today = isToday(key);
            const freeMeal = freeMealByDate.get(key);
            const hasWeight = weightDates.has(key);

            const bg = complete
              ? score!.value >= 80
                ? 'bg-primary text-primary-ink'
                : score!.value >= 60
                  ? 'bg-primary-soft text-primary'
                  : 'bg-surface-2 text-ink'
              : 'bg-transparent text-ink';

            return (
              <button
                key={key}
                onClick={() => setSelected(key)}
                aria-label={`${dayOfMonth(key)}${score ? `, ${score.value} por ciento` : ''}`}
                className={`relative flex aspect-square flex-col items-center justify-center rounded-lg text-sm font-medium transition-colors ${bg} ${
                  inMonth ? '' : 'opacity-35'
                } ${today ? 'ring-2 ring-primary ring-offset-1 ring-offset-[rgb(var(--surface))]' : ''}`}
              >
                <span>{dayOfMonth(key)}</span>
                {complete && <span className="text-[9px] leading-none opacity-80">{score!.value}</span>}
                <span className="absolute bottom-1 flex gap-0.5">
                  {freeMeal === 'weekly' && <Gift size={9} className="text-reward" aria-hidden />}
                  {freeMeal === 'monthly' && <Star size={9} className="text-reward" aria-hidden />}
                  {hasWeight && <Scale size={9} className="text-muted" aria-hidden />}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="card space-y-2 p-4 text-sm text-muted">
        <p className="font-medium text-ink">Leyenda</p>
        <div className="grid grid-cols-2 gap-2">
          <span className="flex items-center gap-2"><span className="h-3.5 w-3.5 rounded bg-primary" aria-hidden /> Día ≥ 80%</span>
          <span className="flex items-center gap-2"><span className="h-3.5 w-3.5 rounded bg-primary-soft" aria-hidden /> Día 60–79%</span>
          <span className="flex items-center gap-2"><Gift size={14} className="text-reward" aria-hidden /> Comida libre semanal</span>
          <span className="flex items-center gap-2"><Star size={14} className="text-reward" aria-hidden /> Comida libre mensual</span>
          <span className="flex items-center gap-2"><Scale size={14} aria-hidden /> Registro de peso</span>
          <span className="flex items-center gap-2"><span className="h-3.5 w-3.5 rounded ring-2 ring-primary" aria-hidden /> Hoy</span>
        </div>
      </div>

      <DayDetail date={selected} onClose={() => setSelected(null)} />
    </div>
  );
}
