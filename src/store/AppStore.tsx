import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { dbApi } from '@/data/db';
import { DEFAULT_SETTINGS } from '@/domain/constants';
import { dayKey, monthKey, weekStartKey, keyToDate } from '@/domain/dates';
import { addDays } from 'date-fns';
import type {
  AppData,
  DayRecord,
  HabitId,
  HabitStatus,
  MealSlot,
  MonthlyFreeMeal,
  Settings,
  WeeklyFreeMeal,
  WeightEntry,
} from '@/types';

interface AppState {
  ready: boolean;
  settings: Settings;
  days: Record<string, DayRecord>;
  weights: WeightEntry[];
  weeklyFreeMeals: Record<string, WeeklyFreeMeal>;
  monthlyFreeMeals: Record<string, MonthlyFreeMeal>;
}

interface AppContextValue extends AppState {
  getDay: (key: string) => DayRecord | undefined;
  ensureDay: (key: string) => DayRecord;
  setHabit: (key: string, habit: HabitId, status: HabitStatus) => Promise<void>;
  closeDay: (key: string) => Promise<void>;
  setFreeMealUse: (key: string, use: DayRecord['freeMeal']) => Promise<void>;
  updateSettings: (patch: Partial<Settings>) => Promise<void>;
  addWeight: (entry: Omit<WeightEntry, 'id' | 'createdAt'>) => Promise<void>;
  deleteWeight: (id: string) => Promise<void>;
  ensureWeeklyFreeMeal: (refDateKey: string) => WeeklyFreeMeal;
  moveWeeklyFreeMeal: (weekStart: string, date: string, meal: MealSlot) => Promise<void>;
  ensureMonthlyFreeMeal: (month: string) => MonthlyFreeMeal;
  setMonthlyFreeMeal: (month: string, date: string | null, meal: MealSlot) => Promise<void>;
  importData: (data: AppData) => Promise<void>;
  resetAll: () => Promise<void>;
  exportSnapshot: () => AppData;
}

const AppContext = createContext<AppContextValue | null>(null);

function newDay(key: string, settings: Settings): DayRecord {
  return {
    date: key,
    habits: { breakfast: 'pending', lunch: 'pending', snacking: 'pending', dinner: 'pending', alcohol: 'pending' },
    weights: { ...settings.weights },
    closed: false,
    editedAfterClose: false,
    updatedAt: Date.now(),
  };
}

export function AppProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AppState>({
    ready: false,
    settings: { ...DEFAULT_SETTINGS },
    days: {},
    weights: [],
    weeklyFreeMeals: {},
    monthlyFreeMeals: {},
  });
  const stateRef = useRef(state);
  stateRef.current = state;

  useEffect(() => {
    void (async () => {
      const [settings, days, weights, weekly, monthly] = await Promise.all([
        dbApi.getSettings(),
        dbApi.getAllDays(),
        dbApi.getAllWeights(),
        dbApi.getAllWeeklyFreeMeals(),
        dbApi.getAllMonthlyFreeMeals(),
      ]);
      setState({
        ready: true,
        settings,
        days: Object.fromEntries(days.map((d) => [d.date, d])),
        weights,
        weeklyFreeMeals: Object.fromEntries(weekly.map((w) => [w.weekStart, w])),
        monthlyFreeMeals: Object.fromEntries(monthly.map((m) => [m.month, m])),
      });
    })();
  }, []);

  const getDay = useCallback((key: string) => stateRef.current.days[key], []);

  const ensureDay = useCallback((key: string): DayRecord => {
    const existing = stateRef.current.days[key];
    if (existing) return existing;
    return newDay(key, stateRef.current.settings);
  }, []);

  const persistDay = useCallback(async (day: DayRecord) => {
    await dbApi.saveDay(day);
    setState((s) => ({ ...s, days: { ...s.days, [day.date]: day } }));
  }, []);

  const setHabit = useCallback(
    async (key: string, habit: HabitId, status: HabitStatus) => {
      const current = stateRef.current.days[key] ?? newDay(key, stateRef.current.settings);
      const updated: DayRecord = {
        ...current,
        habits: { ...current.habits, [habit]: status },
        editedAfterClose: current.closed ? true : current.editedAfterClose,
        updatedAt: Date.now(),
      };
      await persistDay(updated);
    },
    [persistDay],
  );

  const closeDay = useCallback(
    async (key: string) => {
      const current = stateRef.current.days[key] ?? newDay(key, stateRef.current.settings);
      await persistDay({ ...current, closed: true, updatedAt: Date.now() });
    },
    [persistDay],
  );

  const setFreeMealUse = useCallback(
    async (key: string, use: DayRecord['freeMeal']) => {
      const current = stateRef.current.days[key] ?? newDay(key, stateRef.current.settings);
      await persistDay({
        ...current,
        freeMeal: use,
        editedAfterClose: current.closed ? true : current.editedAfterClose,
        updatedAt: Date.now(),
      });
    },
    [persistDay],
  );

  const updateSettings = useCallback(async (patch: Partial<Settings>) => {
    const next = { ...stateRef.current.settings, ...patch };
    await dbApi.saveSettings(next);
    setState((s) => ({ ...s, settings: next }));
  }, []);

  const addWeight = useCallback(async (entry: Omit<WeightEntry, 'id' | 'createdAt'>) => {
    const full: WeightEntry = { ...entry, id: crypto.randomUUID(), createdAt: Date.now() };
    await dbApi.saveWeight(full);
    setState((s) => ({ ...s, weights: [...s.weights, full] }));
  }, []);

  const deleteWeight = useCallback(async (id: string) => {
    await dbApi.deleteWeight(id);
    setState((s) => ({ ...s, weights: s.weights.filter((w) => w.id !== id) }));
  }, []);

  const ensureWeeklyFreeMeal = useCallback((refDateKey: string): WeeklyFreeMeal => {
    const ws = weekStartKey(keyToDate(refDateKey));
    const existing = stateRef.current.weeklyFreeMeals[ws];
    if (existing) return existing;
    const weekday = stateRef.current.settings.defaultFreeMealWeekday;
    // offset desde el lunes (weekStartsOn=1): sábado(6)->5, domingo(0)->6
    const offset = weekday === 0 ? 6 : weekday - 1;
    const date = dayKey(addDays(keyToDate(ws), offset));
    return { weekStart: ws, date, originalDate: date, meal: 'dinner' };
  }, []);

  const moveWeeklyFreeMeal = useCallback(
    async (weekStart: string, date: string, meal: MealSlot) => {
      const existing = stateRef.current.weeklyFreeMeals[weekStart];
      const fm: WeeklyFreeMeal = existing
        ? { ...existing, date, meal }
        : { weekStart, date, originalDate: date, meal };
      await dbApi.saveWeeklyFreeMeal(fm);
      setState((s) => ({ ...s, weeklyFreeMeals: { ...s.weeklyFreeMeals, [weekStart]: fm } }));
    },
    [],
  );

  const ensureMonthlyFreeMeal = useCallback((month: string): MonthlyFreeMeal => {
    return stateRef.current.monthlyFreeMeals[month] ?? { month, date: null, meal: 'dinner' };
  }, []);

  const setMonthlyFreeMeal = useCallback(async (month: string, date: string | null, meal: MealSlot) => {
    const fm: MonthlyFreeMeal = { month, date, meal };
    await dbApi.saveMonthlyFreeMeal(fm);
    setState((s) => ({ ...s, monthlyFreeMeals: { ...s.monthlyFreeMeals, [month]: fm } }));
  }, []);

  const exportSnapshot = useCallback((): AppData => {
    const s = stateRef.current;
    return {
      version: 1,
      exportedAt: Date.now(),
      settings: s.settings,
      days: Object.values(s.days),
      weights: s.weights,
      weeklyFreeMeals: Object.values(s.weeklyFreeMeals),
      monthlyFreeMeals: Object.values(s.monthlyFreeMeals),
    };
  }, []);

  const importData = useCallback(async (data: AppData) => {
    await dbApi.clearAll();
    await dbApi.saveSettings(data.settings);
    await Promise.all([
      ...data.days.map((d) => dbApi.saveDay(d)),
      ...data.weights.map((w) => dbApi.saveWeight(w)),
      ...data.weeklyFreeMeals.map((w) => dbApi.saveWeeklyFreeMeal(w)),
      ...data.monthlyFreeMeals.map((m) => dbApi.saveMonthlyFreeMeal(m)),
    ]);
    setState({
      ready: true,
      settings: data.settings,
      days: Object.fromEntries(data.days.map((d) => [d.date, d])),
      weights: data.weights,
      weeklyFreeMeals: Object.fromEntries(data.weeklyFreeMeals.map((w) => [w.weekStart, w])),
      monthlyFreeMeals: Object.fromEntries(data.monthlyFreeMeals.map((m) => [m.month, m])),
    });
  }, []);

  const resetAll = useCallback(async () => {
    await dbApi.clearAll();
    setState({
      ready: true,
      settings: { ...DEFAULT_SETTINGS },
      days: {},
      weights: [],
      weeklyFreeMeals: {},
      monthlyFreeMeals: {},
    });
  }, []);

  const value = useMemo<AppContextValue>(
    () => ({
      ...state,
      getDay,
      ensureDay,
      setHabit,
      closeDay,
      setFreeMealUse,
      updateSettings,
      addWeight,
      deleteWeight,
      ensureWeeklyFreeMeal,
      moveWeeklyFreeMeal,
      ensureMonthlyFreeMeal,
      setMonthlyFreeMeal,
      importData,
      resetAll,
      exportSnapshot,
    }),
    [
      state,
      getDay,
      ensureDay,
      setHabit,
      closeDay,
      setFreeMealUse,
      updateSettings,
      addWeight,
      deleteWeight,
      ensureWeeklyFreeMeal,
      moveWeeklyFreeMeal,
      ensureMonthlyFreeMeal,
      setMonthlyFreeMeal,
      importData,
      resetAll,
      exportSnapshot,
    ],
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp debe usarse dentro de AppProvider');
  return ctx;
}

export { monthKey };
