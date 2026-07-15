import { useMemo } from 'react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { Settings, WeightEntry } from '@/types';
import { sortByDate, toDisplay, unitLabel } from '@/domain/weight';
import { formatShort, keyToDate } from '@/domain/dates';
import { startOfWeek, startOfMonth } from 'date-fns';

export type ChartView = 'day' | 'week' | 'month' | 'all';

interface WeightChartProps {
  entries: WeightEntry[];
  settings: Settings;
  view: ChartView;
}

/** Agrupa registros por periodo y usa el promedio del grupo. */
function aggregate(entries: WeightEntry[], view: ChartView): { date: string; kg: number }[] {
  const sorted = sortByDate(entries);
  if (view === 'day' || view === 'all') {
    return sorted.map((e) => ({ date: e.date, kg: e.weightKg }));
  }
  const buckets = new Map<string, { sum: number; n: number; date: string }>();
  for (const e of sorted) {
    const d = keyToDate(e.date);
    const key =
      view === 'week'
        ? startOfWeek(d, { weekStartsOn: 1 }).toISOString().slice(0, 10)
        : startOfMonth(d).toISOString().slice(0, 10);
    const b = buckets.get(key) ?? { sum: 0, n: 0, date: key };
    b.sum += e.weightKg;
    b.n += 1;
    buckets.set(key, b);
  }
  return [...buckets.values()]
    .sort((a, b) => a.date.localeCompare(b.date))
    .map((b) => ({ date: b.date, kg: Math.round((b.sum / b.n) * 10) / 10 }));
}

export function WeightChart({ entries, settings, view }: WeightChartProps) {
  const unit = settings.unit;
  const data = useMemo(
    () =>
      aggregate(entries, view).map((d) => ({
        label: formatShort(d.date),
        value: toDisplay(d.kg, unit),
      })),
    [entries, view, unit],
  );

  if (data.length === 0) return null;

  const values = data.map((d) => d.value);
  const min = Math.min(...values);
  const max = Math.max(...values);
  const pad = Math.max(1, (max - min) * 0.2);
  const target = settings.targetWeightKg ? toDisplay(settings.targetWeightKg, unit) : undefined;

  return (
    <div className="h-56 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: -18 }}>
          <defs>
            <linearGradient id="wfill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="rgb(var(--primary))" stopOpacity={0.28} />
              <stop offset="100%" stopColor="rgb(var(--primary))" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="rgb(var(--border))" vertical={false} />
          <XAxis
            dataKey="label"
            tick={{ fontSize: 11, fill: 'rgb(var(--muted))' }}
            tickLine={false}
            axisLine={false}
            minTickGap={20}
          />
          <YAxis
            domain={[Math.floor(min - pad), Math.ceil(max + pad)]}
            tick={{ fontSize: 11, fill: 'rgb(var(--muted))' }}
            tickLine={false}
            axisLine={false}
            width={38}
          />
          <Tooltip
            contentStyle={{
              background: 'rgb(var(--surface))',
              border: '1px solid rgb(var(--border))',
              borderRadius: 12,
              fontSize: 13,
              color: 'rgb(var(--ink))',
            }}
            labelStyle={{ color: 'rgb(var(--muted))' }}
            formatter={(v: number) => [`${v} ${unitLabel(unit)}`, 'Peso']}
          />
          {target !== undefined && (
            <ReferenceLine
              y={target}
              stroke="rgb(var(--reward))"
              strokeDasharray="5 4"
              label={{ value: 'Objetivo', fill: 'rgb(var(--reward))', fontSize: 11, position: 'insideTopRight' }}
            />
          )}
          <Area
            type="monotone"
            dataKey="value"
            stroke="rgb(var(--primary))"
            strokeWidth={2.5}
            fill="url(#wfill)"
            dot={{ r: 3, fill: 'rgb(var(--primary))' }}
            activeDot={{ r: 5 }}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
