import { useState } from 'react';
import { ArrowRight, Sparkles } from 'lucide-react';
import { useApp } from '@/store/AppStore';
import { WeightsEditor } from '@/components/WeightsEditor';
import { Segmented } from '@/components/ui';
import { DEFAULT_WEIGHTS } from '@/domain/constants';
import { dayKey } from '@/domain/dates';
import { toKg, unitLabel } from '@/domain/weight';
import { isValidWeights } from '@/domain/scoring';
import type { HabitWeights, WeightUnit } from '@/types';

export function Onboarding() {
  const { updateSettings, addWeight } = useApp();
  const [step, setStep] = useState(0);
  const [unit, setUnit] = useState<WeightUnit>('kg');
  const [weight, setWeight] = useState('');
  const [target, setTarget] = useState('');
  const [threshold, setThreshold] = useState(80);
  const [weights, setWeights] = useState<HabitWeights>({ ...DEFAULT_WEIGHTS });

  const steps = ['Bienvenida', 'Tu peso', 'Objetivo semanal', 'Tus hábitos'];

  const finish = async () => {
    const kg = weight ? toKg(parseFloat(weight), unit) : undefined;
    if (kg && !Number.isNaN(kg)) {
      await addWeight({ date: dayKey(), weightKg: kg });
    }
    const targetKg = target ? toKg(parseFloat(target), unit) : undefined;
    await updateSettings({
      unit,
      weights,
      weeklyThreshold: threshold,
      targetWeightKg: targetKg && !Number.isNaN(targetKg) ? targetKg : undefined,
      onboarded: true,
    });
  };

  const canContinue = step === 1 ? weight !== '' && !Number.isNaN(parseFloat(weight)) : true;

  return (
    <div className="mx-auto flex min-h-dvh max-w-md flex-col bg-bg px-5 pb-8 pt-10 safe-top">
      <div className="mb-6 flex items-center gap-1.5">
        {steps.map((_, i) => (
          <div
            key={i}
            className={`h-1.5 flex-1 rounded-full transition-colors ${i <= step ? 'bg-primary' : 'bg-surface-2'}`}
          />
        ))}
      </div>

      <div className="flex-1">
        {step === 0 && (
          <div className="animate-slide-up">
            <span className="chip bg-reward-soft text-reward">
              <Sparkles size={15} aria-hidden /> Empecemos
            </span>
            <h1 className="mt-4 font-display text-3xl font-semibold text-ink">Equilibrio</h1>
            <p className="mt-3 text-muted">
              Cada día registras cinco hábitos sencillos y ves tu puntuación. Si la semana va bien,
              desbloqueas tu comida libre. Sin culpas: si un día no sale, mañana hay otra oportunidad.
            </p>
            <ul className="mt-5 space-y-2 text-sm text-ink">
              <li className="card p-3">🥣 Cinco hábitos al día, muy fáciles de marcar.</li>
              <li className="card p-3">🎯 Objetivo semanal para tu comida libre.</li>
              <li className="card p-3">⚖️ Seguimiento amable de tu peso.</li>
            </ul>
          </div>
        )}

        {step === 1 && (
          <div className="animate-slide-up">
            <h2 className="font-display text-2xl font-semibold text-ink">Tu peso</h2>
            <p className="mt-1 text-muted">Guardamos el primer registro con la fecha de hoy.</p>

            <div className="mt-5">
              <span className="label">Unidad</span>
              <Segmented
                ariaLabel="Unidad de peso"
                value={unit}
                onChange={setUnit}
                options={[
                  { value: 'kg', label: 'Kilogramos' },
                  { value: 'lb', label: 'Libras' },
                ]}
              />
            </div>

            <label className="mt-4 block">
              <span className="label">Peso actual ({unitLabel(unit)})</span>
              <input
                type="number"
                inputMode="decimal"
                className="input"
                placeholder="Ej. 78"
                value={weight}
                onChange={(e) => setWeight(e.target.value)}
              />
            </label>

            <label className="mt-4 block">
              <span className="label">Peso objetivo (opcional, {unitLabel(unit)})</span>
              <input
                type="number"
                inputMode="decimal"
                className="input"
                placeholder="Ej. 74"
                value={target}
                onChange={(e) => setTarget(e.target.value)}
              />
            </label>
          </div>
        )}

        {step === 2 && (
          <div className="animate-slide-up">
            <h2 className="font-display text-2xl font-semibold text-ink">Objetivo semanal</h2>
            <p className="mt-1 text-muted">
              Media mínima de lunes a viernes para desbloquear la comida libre del sábado.
            </p>
            <div className="mt-8 text-center">
              <span className="font-display text-5xl font-semibold text-primary tabular-nums">{threshold}%</span>
            </div>
            <input
              type="range"
              min={50}
              max={100}
              step={5}
              value={threshold}
              onChange={(e) => setThreshold(Number(e.target.value))}
              aria-label="Umbral semanal"
              className="mt-6 w-full accent-[rgb(var(--primary))]"
            />
            <p className="mt-3 text-center text-sm text-muted">Puedes cambiarlo cuando quieras en Ajustes.</p>
          </div>
        )}

        {step === 3 && (
          <div className="animate-slide-up">
            <h2 className="font-display text-2xl font-semibold text-ink">Tus hábitos</h2>
            <p className="mt-1 text-muted">
              La cena ligera y no picotear son los que más pesan. Ajústalo a tu gusto: siempre suma 100.
            </p>
            <div className="mt-5">
              <WeightsEditor value={weights} onChange={setWeights} />
            </div>
          </div>
        )}
      </div>

      <div className="mt-6">
        {step < steps.length - 1 ? (
          <button className="btn-primary w-full" disabled={!canContinue} onClick={() => setStep((s) => s + 1)}>
            Continuar <ArrowRight size={18} aria-hidden />
          </button>
        ) : (
          <button className="btn-primary w-full" disabled={!isValidWeights(weights)} onClick={finish}>
            Empezar
          </button>
        )}
        {step > 0 && (
          <button className="btn-ghost mt-2 w-full" onClick={() => setStep((s) => s - 1)}>
            Atrás
          </button>
        )}
      </div>
    </div>
  );
}
