import { useRef, useState } from 'react';
import {
  Bell,
  Database,
  Download,
  FlaskConical,
  Palette,
  RotateCcw,
  Scale,
  SlidersHorizontal,
  Target,
  Upload,
} from 'lucide-react';
import { useApp } from '@/store/AppStore';
import { WeightsEditor } from '@/components/WeightsEditor';
import { Segmented, ConfirmDialog } from '@/components/ui';
import { Sheet } from '@/components/Sheet';
import { useToast } from '@/components/Toast';
import { isValidWeights } from '@/domain/scoring';
import { toDisplay, toKg, unitLabel } from '@/domain/weight';
import {
  scoresToCSV,
  weightsToCSV,
  toJSON,
  downloadText,
  validateImport,
} from '@/data/exportImport';
import { buildDemoData } from '@/data/demo';
import {
  notificationPermission,
  requestNotificationPermission,
} from '@/pwa/notifications';
import { dayKey } from '@/domain/dates';
import type { HabitWeights, WeightUnit } from '@/types';

const WEEKDAYS = [
  { value: 1, label: 'Lun' },
  { value: 2, label: 'Mar' },
  { value: 3, label: 'Mié' },
  { value: 4, label: 'Jue' },
  { value: 5, label: 'Vie' },
  { value: 6, label: 'Sáb' },
  { value: 0, label: 'Dom' },
];

export function SettingsScreen() {
  const app = useApp();
  const toast = useToast();
  const fileRef = useRef<HTMLInputElement>(null);

  const [weights, setWeights] = useState<HabitWeights>({ ...app.settings.weights });
  const [threshold, setThreshold] = useState(app.settings.weeklyThreshold);
  const [target, setTarget] = useState(
    app.settings.targetWeightKg ? String(toDisplay(app.settings.targetWeightKg, app.settings.unit)) : '',
  );
  const [confirmReset, setConfirmReset] = useState(false);
  const [confirmDemo, setConfirmDemo] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const [importError, setImportError] = useState<string | null>(null);

  const unit = app.settings.unit;

  const saveWeights = () => {
    if (!isValidWeights(weights)) {
      toast('Los porcentajes deben sumar 100.', 'warn');
      return;
    }
    void app.updateSettings({ weights });
    toast('Porcentajes guardados.', 'success');
  };

  const changeUnit = (u: WeightUnit) => {
    void app.updateSettings({ unit: u });
    if (app.settings.targetWeightKg) setTarget(String(toDisplay(app.settings.targetWeightKg, u)));
  };

  const saveTarget = () => {
    const num = parseFloat(target);
    void app.updateSettings({
      targetWeightKg: target === '' || Number.isNaN(num) ? undefined : toKg(num, unit),
    });
    toast('Objetivo actualizado.', 'success');
  };

  const toggleNotifications = async () => {
    if (!app.settings.notificationsEnabled) {
      const perm = await requestNotificationPermission();
      if (perm !== 'granted') {
        toast('El navegador no concedió permiso para notificaciones.', 'warn');
        return;
      }
      void app.updateSettings({ notificationsEnabled: true });
      toast('Notificaciones activadas.', 'success');
    } else {
      void app.updateSettings({ notificationsEnabled: false });
      toast('Notificaciones desactivadas.', 'info');
    }
  };

  const exportJSON = () => {
    downloadText(`equilibrio-${dayKey()}.json`, toJSON(app.exportSnapshot()), 'application/json');
    toast('Copia exportada en JSON.', 'success');
  };
  const exportScoresCSV = () => {
    downloadText(`equilibrio-puntuaciones-${dayKey()}.csv`, scoresToCSV(app.exportSnapshot()), 'text/csv');
    toast('Puntuaciones exportadas en CSV.', 'success');
  };
  const exportWeightsCSV = () => {
    downloadText(`equilibrio-peso-${dayKey()}.csv`, weightsToCSV(app.exportSnapshot()), 'text/csv');
    toast('Peso exportado en CSV.', 'success');
  };

  const onPickFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const result = validateImport(String(reader.result));
      if (!result.ok) {
        setImportError(result.error);
        return;
      }
      void app.importData(result.data).then(() => {
        toast('Datos importados correctamente.', 'success');
        setImportOpen(false);
        setImportError(null);
        setWeights({ ...result.data.settings.weights });
        setThreshold(result.data.settings.weeklyThreshold);
      });
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const loadDemo = () => {
    void app.importData(buildDemoData()).then(() => {
      toast('Datos de ejemplo cargados.', 'success');
      const s = buildDemoData().settings;
      setWeights({ ...s.weights });
      setThreshold(s.weeklyThreshold);
    });
  };

  return (
    <div className="space-y-5">
      <header>
        <h1 className="font-display text-2xl font-semibold text-ink">Ajustes</h1>
      </header>

      {/* Ponderaciones */}
      <section className="card p-4">
        <h2 className="mb-3 flex items-center gap-2 font-medium text-ink">
          <SlidersHorizontal size={18} className="text-primary" aria-hidden /> Peso de cada hábito
        </h2>
        <WeightsEditor value={weights} onChange={setWeights} />
        <button className="btn-primary mt-3 w-full" onClick={saveWeights}>
          Guardar porcentajes
        </button>
        <p className="mt-2 text-xs text-muted">
          Los cambios se aplican a los días futuros. El histórico conserva los porcentajes con los que se registró.
        </p>
      </section>

      {/* Umbral semanal */}
      <section className="card p-4">
        <h2 className="mb-2 flex items-center gap-2 font-medium text-ink">
          <Target size={18} className="text-primary" aria-hidden /> Objetivo semanal
        </h2>
        <div className="flex items-center gap-3">
          <input
            type="range"
            min={50}
            max={100}
            step={5}
            value={threshold}
            onChange={(e) => setThreshold(Number(e.target.value))}
            onMouseUp={() => void app.updateSettings({ weeklyThreshold: threshold })}
            onTouchEnd={() => void app.updateSettings({ weeklyThreshold: threshold })}
            aria-label="Umbral semanal"
            className="w-full accent-[rgb(var(--primary))]"
          />
          <span className="w-12 text-right font-semibold tabular-nums text-ink">{threshold}%</span>
        </div>
      </section>

      {/* Peso */}
      <section className="card p-4">
        <h2 className="mb-3 flex items-center gap-2 font-medium text-ink">
          <Scale size={18} className="text-primary" aria-hidden /> Peso
        </h2>
        <span className="label">Unidad</span>
        <Segmented
          ariaLabel="Unidad de peso"
          value={unit}
          onChange={changeUnit}
          options={[
            { value: 'kg', label: 'Kilogramos' },
            { value: 'lb', label: 'Libras' },
          ]}
        />
        <label className="mt-3 block">
          <span className="label">Peso objetivo ({unitLabel(unit)})</span>
          <div className="flex gap-2">
            <input
              type="number"
              inputMode="decimal"
              className="input"
              placeholder="Sin objetivo"
              value={target}
              onChange={(e) => setTarget(e.target.value)}
            />
            <button className="btn-ghost px-4" onClick={saveTarget}>
              Guardar
            </button>
          </div>
        </label>
      </section>

      {/* Comidas libres */}
      <section className="card p-4">
        <h2 className="mb-3 flex items-center gap-2 font-medium text-ink">
          <Palette size={18} className="text-primary" aria-hidden /> Comida libre
        </h2>
        <span className="label">Día por defecto de la semanal</span>
        <div className="grid grid-cols-7 gap-1">
          {WEEKDAYS.map((d) => {
            const active = app.settings.defaultFreeMealWeekday === d.value;
            return (
              <button
                key={d.value}
                onClick={() => void app.updateSettings({ defaultFreeMealWeekday: d.value })}
                className={`rounded-lg py-2 text-xs font-medium ${
                  active ? 'bg-primary text-primary-ink' : 'bg-surface-2 text-ink'
                }`}
              >
                {d.label}
              </button>
            );
          })}
        </div>
        <label className="mt-4 flex items-center justify-between gap-3">
          <span className="text-sm text-ink">Permitir moverla en todo el mes</span>
          <Toggle
            checked={app.settings.allowMoveWithinMonth}
            onChange={(v) => void app.updateSettings({ allowMoveWithinMonth: v })}
            label="Mover en todo el mes"
          />
        </label>
      </section>

      {/* Notificaciones */}
      <section className="card p-4">
        <div className="flex items-center justify-between">
          <h2 className="flex items-center gap-2 font-medium text-ink">
            <Bell size={18} className="text-primary" aria-hidden /> Recordatorios
          </h2>
          <Toggle
            checked={app.settings.notificationsEnabled}
            onChange={() => void toggleNotifications()}
            label="Notificaciones"
          />
        </div>
        <p className="mt-2 text-xs text-muted">
          Aviso local para registrar el peso. Solo funciona con la app abierta; en iOS requiere
          instalarla en la pantalla de inicio. Permiso actual: {labelPermission(notificationPermission())}.
        </p>
      </section>

      {/* Tema */}
      <section className="card p-4">
        <h2 className="mb-3 flex items-center gap-2 font-medium text-ink">
          <Palette size={18} className="text-primary" aria-hidden /> Apariencia
        </h2>
        <Segmented
          ariaLabel="Tema"
          value={app.settings.theme}
          onChange={(v) => void app.updateSettings({ theme: v })}
          options={[
            { value: 'system', label: 'Sistema' },
            { value: 'light', label: 'Claro' },
            { value: 'dark', label: 'Oscuro' },
          ]}
        />
      </section>

      {/* Datos */}
      <section className="card p-4">
        <h2 className="mb-3 flex items-center gap-2 font-medium text-ink">
          <Database size={18} className="text-primary" aria-hidden /> Tus datos
        </h2>
        <div className="grid grid-cols-2 gap-2">
          <button className="btn-ghost" onClick={exportJSON}>
            <Download size={16} aria-hidden /> JSON
          </button>
          <button className="btn-ghost" onClick={() => setImportOpen(true)}>
            <Upload size={16} aria-hidden /> Importar
          </button>
          <button className="btn-ghost" onClick={exportScoresCSV}>
            <Download size={16} aria-hidden /> CSV días
          </button>
          <button className="btn-ghost" onClick={exportWeightsCSV}>
            <Download size={16} aria-hidden /> CSV peso
          </button>
        </div>
        <button className="btn-ghost mt-2 w-full" onClick={() => setConfirmDemo(true)}>
          <FlaskConical size={16} aria-hidden /> Cargar datos de ejemplo
        </button>
        <button
          className="btn mt-2 w-full bg-danger/10 text-danger hover:bg-danger/20"
          onClick={() => setConfirmReset(true)}
        >
          <RotateCcw size={16} aria-hidden /> Borrar todos los datos
        </button>
      </section>

      <p className="pb-2 text-center text-xs text-muted">
        Equilibrio · tus datos se guardan solo en este dispositivo.
      </p>

      <input ref={fileRef} type="file" accept="application/json" className="hidden" onChange={onPickFile} />

      {/* Importar */}
      <Sheet open={importOpen} onClose={() => { setImportOpen(false); setImportError(null); }} title="Importar datos">
        <p className="text-sm text-muted">
          Selecciona un archivo JSON exportado desde Equilibrio. Reemplazará todos los datos actuales.
        </p>
        {importError && (
          <p className="mt-3 rounded-xl bg-danger/10 p-3 text-sm text-danger">{importError}</p>
        )}
        <button className="btn-primary mt-4 w-full" onClick={() => fileRef.current?.click()}>
          Elegir archivo
        </button>
      </Sheet>

      <ConfirmDialog
        open={confirmDemo}
        title="Cargar datos de ejemplo"
        message="Se reemplazarán tus datos actuales por un conjunto de ejemplo de las últimas seis semanas. ¿Continuar?"
        confirmLabel="Cargar ejemplo"
        onConfirm={loadDemo}
        onClose={() => setConfirmDemo(false)}
      />

      <ConfirmDialog
        open={confirmReset}
        title="Borrar todos los datos"
        message="Se eliminarán tus hábitos, pesos y ajustes de este dispositivo. Esta acción no se puede deshacer."
        confirmLabel="Borrar todo"
        tone="danger"
        onConfirm={() => {
          void app.resetAll();
          toast('Todos los datos se han borrado.', 'info');
        }}
        onClose={() => setConfirmReset(false)}
      />
    </div>
  );
}

function labelPermission(p: NotificationPermission | 'unsupported'): string {
  if (p === 'granted') return 'concedido';
  if (p === 'denied') return 'denegado';
  if (p === 'unsupported') return 'no disponible';
  return 'sin decidir';
}

function Toggle({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  label: string;
}) {
  return (
    <button
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={`relative h-7 w-12 shrink-0 rounded-full transition-colors ${checked ? 'bg-primary' : 'bg-surface-2'}`}
    >
      <span
        className={`absolute top-1 h-5 w-5 rounded-full bg-white shadow transition-transform ${
          checked ? 'translate-x-6' : 'translate-x-1'
        }`}
      />
    </button>
  );
}
