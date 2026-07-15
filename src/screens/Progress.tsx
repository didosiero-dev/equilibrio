import { useMemo, useState } from 'react';
import { Flame, Plus, Trash2, TrendingDown, TrendingUp, LineChart } from 'lucide-react';
import { useApp } from '@/store/AppStore';
import { WeightChart, type ChartView } from '@/components/WeightChart';
import { Sheet } from '@/components/Sheet';
import { Segmented, EmptyState, ConfirmDialog } from '@/components/ui';
import { useToast } from '@/components/Toast';
import { dayKey, keyToDate, weekStartKey, monthKey, formatShort } from '@/domain/dates';
import { toDisplay, toKg, unitLabel, weightStats, sortByDate } from '@/domain/weight';
import { averageScore, computeStreaks, habitCompliance } from '@/domain/stats';
import { habitShort } from '@/domain/scoring';

export function ProgressScreen() {
  const app = useApp();
  const toast = useToast();
  const [view, setView] = useState<ChartView>('week');
  const [addOpen, setAddOpen] = useState(false);
  const [weightVal, setWeightVal] = useState('');
  const [weightDate, setWeightDate] = useState(dayKey());
  const [toDelete, setToDelete] = useState<string | null>(null);

  const unit = app.settings.unit;
  const stats = useMemo(() => weightStats(app.weights), [app.weights]);
  const days = useMemo(() => Object.values(app.days), [app.days]);

  const weeklyDays = useMemo(
    () => days.filter((d) => weekStartKey(keyToDate(d.date)) === weekStartKey(new Date())),
    [days],
  );
  const monthlyDays = useMemo(
    () => days.filter((d) => monthKey(keyToDate(d.date)) === monthKey(new Date())),
    [days],
  );

  const streaks = useMemo(() => computeStreaks(days, app.settings.weeklyThreshold), [days, app.settings.weeklyThreshold]);
  const compliance = useMemo(() => habitCompliance(days), [days]);

  const saveWeight = () => {
    const num = parseFloat(weightVal);
    if (Number.isNaN(num) || num <= 0) {
      toast('Introduce un peso válido.', 'warn');
      return;
    }
    void app.addWeight({ date: weightDate, weightKg: toKg(num, unit) });
    toast('Peso registrado.', 'success');
    setAddOpen(false);
    setWeightVal('');
    setWeightDate(dayKey());
  };

  const change = stats.last && stats.first ? toDisplay(stats.changeFromStartKg, unit) : 0;
  const recent = sortByDate(app.weights).slice(-6).reverse();

  return (
    <div className="space-y-5">
      <header className="flex items-center justify-between">
        <h1 className="font-display text-2xl font-semibold text-ink">Progreso</h1>
        <button className="btn-primary h-11 px-4" onClick={() => setAddOpen(true)}>
          <Plus size={18} aria-hidden /> Peso
        </button>
      </header>

      {/* Peso */}
      <section className="card p-4">
        {app.weights.length === 0 ? (
          <EmptyState
            icon={<LineChart size={32} />}
            title="Sin registros de peso"
            description="Añade tu primer peso para ver aquí tu evolución."
            action={
              <button className="btn-primary" onClick={() => setAddOpen(true)}>
                Añadir peso
              </button>
            }
          />
        ) : (
          <>
            <div className="mb-3 flex items-end justify-between">
              <div>
                <p className="text-sm text-muted">Peso actual</p>
                <p className="font-display text-3xl font-semibold text-ink">
                  {toDisplay(stats.last!.weightKg, unit)}
                  <span className="ml-1 text-base font-medium text-muted">{unitLabel(unit)}</span>
                </p>
              </div>
              <div className={`chip ${change <= 0 ? 'bg-primary-soft text-primary' : 'bg-reward-soft text-reward'}`}>
                {change <= 0 ? <TrendingDown size={15} aria-hidden /> : <TrendingUp size={15} aria-hidden />}
                {change > 0 ? '+' : ''}
                {change} {unitLabel(unit)}
              </div>
            </div>

            <Segmented
              ariaLabel="Periodo de la gráfica"
              value={view}
              onChange={setView}
              options={[
                { value: 'day', label: 'Diario' },
                { value: 'week', label: 'Semanal' },
                { value: 'month', label: 'Mensual' },
                { value: 'all', label: 'Todo' },
              ]}
            />
            <div className="mt-3">
              <WeightChart entries={app.weights} settings={app.settings} view={view} />
            </div>

            <div className="mt-3 grid grid-cols-3 gap-2 text-center text-sm">
              <div className="rounded-xl bg-surface-2 p-2">
                <p className="text-muted">Mínimo</p>
                <p className="font-semibold text-ink">{toDisplay(stats.min!.weightKg, unit)}</p>
              </div>
              <div className="rounded-xl bg-surface-2 p-2">
                <p className="text-muted">Máximo</p>
                <p className="font-semibold text-ink">{toDisplay(stats.max!.weightKg, unit)}</p>
              </div>
              <div className="rounded-xl bg-surface-2 p-2">
                <p className="text-muted">Desde inicio</p>
                <p className="font-semibold text-ink">
                  {change > 0 ? '+' : ''}
                  {change}
                </p>
              </div>
            </div>
          </>
        )}
      </section>

      {/* Registros recientes */}
      {recent.length > 0 && (
        <section className="card p-4">
          <h2 className="mb-2 font-medium text-ink">Registros recientes</h2>
          <ul className="divide-y divide-border">
            {recent.map((w) => (
              <li key={w.id} className="flex items-center justify-between py-2.5">
                <span className="text-sm capitalize text-muted">{formatShort(w.date)}</span>
                <span className="flex items-center gap-3">
                  <span className="font-medium text-ink">
                    {toDisplay(w.weightKg, unit)} {unitLabel(unit)}
                  </span>
                  <button
                    aria-label={`Eliminar registro del ${formatShort(w.date)}`}
                    className="text-muted hover:text-danger"
                    onClick={() => setToDelete(w.id)}
                  >
                    <Trash2 size={17} aria-hidden />
                  </button>
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* Medias y rachas */}
      <section className="grid grid-cols-2 gap-3">
        <div className="card p-4">
          <p className="text-sm text-muted">Media semanal</p>
          <p className="font-display text-2xl font-semibold text-ink">{averageScore(weeklyDays)}%</p>
        </div>
        <div className="card p-4">
          <p className="text-sm text-muted">Media mensual</p>
          <p className="font-display text-2xl font-semibold text-ink">{averageScore(monthlyDays)}%</p>
        </div>
        <div className="card flex items-center gap-3 p-4">
          <Flame size={22} className="text-reward" aria-hidden />
          <div>
            <p className="text-sm text-muted">Racha actual</p>
            <p className="font-display text-xl font-semibold text-ink">{streaks.current} días</p>
          </div>
        </div>
        <div className="card flex items-center gap-3 p-4">
          <Flame size={22} className="text-primary" aria-hidden />
          <div>
            <p className="text-sm text-muted">Mejor racha</p>
            <p className="font-display text-xl font-semibold text-ink">{streaks.best} días</p>
          </div>
        </div>
      </section>

      {/* Cumplimiento por hábito */}
      <section className="card p-4">
        <h2 className="mb-3 font-medium text-ink">Cumplimiento por hábito</h2>
        <div className="space-y-3">
          {compliance.map((c) => (
            <div key={c.id}>
              <div className="mb-1 flex justify-between text-sm">
                <span className="text-ink">{habitShort(c.id)}</span>
                <span className="font-medium text-muted">{c.rate}%</span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-surface-2">
                <div className="h-full rounded-full bg-primary" style={{ width: `${c.rate}%` }} />
              </div>
            </div>
          ))}
          {compliance.every((c) => c.total === 0) && (
            <p className="text-sm text-muted">Aún no hay días evaluados. Marca tus hábitos para ver estadísticas.</p>
          )}
        </div>
      </section>

      {/* Hoja para añadir peso */}
      <Sheet open={addOpen} onClose={() => setAddOpen(false)} title="Registrar peso">
        <label className="block">
          <span className="label">Peso ({unitLabel(unit)})</span>
          <input
            type="number"
            inputMode="decimal"
            autoFocus
            className="input"
            placeholder={`Ej. 76 ${unitLabel(unit)}`}
            value={weightVal}
            onChange={(e) => setWeightVal(e.target.value)}
          />
        </label>
        <label className="mt-3 block">
          <span className="label">Fecha</span>
          <input type="date" className="input" value={weightDate} max={dayKey()} onChange={(e) => setWeightDate(e.target.value)} />
        </label>
        <button className="btn-primary mt-5 w-full" onClick={saveWeight}>
          Guardar registro
        </button>
      </Sheet>

      <ConfirmDialog
        open={toDelete !== null}
        title="Eliminar registro"
        message="¿Seguro que quieres eliminar este registro de peso? No se puede deshacer."
        confirmLabel="Eliminar"
        tone="danger"
        onConfirm={() => {
          if (toDelete) {
            void app.deleteWeight(toDelete);
            toast('Registro eliminado.', 'info');
          }
        }}
        onClose={() => setToDelete(null)}
      />
    </div>
  );
}
