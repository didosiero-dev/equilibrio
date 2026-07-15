import { openDB, type DBSchema, type IDBPDatabase } from 'idb';
import { DB_NAME, DB_VERSION, DEFAULT_SETTINGS } from '@/domain/constants';
import type {
  DayRecord,
  MonthlyFreeMeal,
  Settings,
  WeeklyFreeMeal,
  WeightEntry,
} from '@/types';

interface EquilibrioDB extends DBSchema {
  days: { key: string; value: DayRecord };
  weights: { key: string; value: WeightEntry; indexes: { byDate: string } };
  weeklyFreeMeals: { key: string; value: WeeklyFreeMeal };
  monthlyFreeMeals: { key: string; value: MonthlyFreeMeal };
  settings: { key: string; value: Settings };
}

let dbPromise: Promise<IDBPDatabase<EquilibrioDB>> | null = null;

function getDB() {
  if (!dbPromise) {
    dbPromise = openDB<EquilibrioDB>(DB_NAME, DB_VERSION, {
      upgrade(db) {
        if (!db.objectStoreNames.contains('days')) {
          db.createObjectStore('days', { keyPath: 'date' });
        }
        if (!db.objectStoreNames.contains('weights')) {
          const store = db.createObjectStore('weights', { keyPath: 'id' });
          store.createIndex('byDate', 'date');
        }
        if (!db.objectStoreNames.contains('weeklyFreeMeals')) {
          db.createObjectStore('weeklyFreeMeals', { keyPath: 'weekStart' });
        }
        if (!db.objectStoreNames.contains('monthlyFreeMeals')) {
          db.createObjectStore('monthlyFreeMeals', { keyPath: 'month' });
        }
        if (!db.objectStoreNames.contains('settings')) {
          db.createObjectStore('settings');
        }
      },
    });
  }
  return dbPromise;
}

const SETTINGS_KEY = 'app';

export const dbApi = {
  async getSettings(): Promise<Settings> {
    const db = await getDB();
    const s = await db.get('settings', SETTINGS_KEY);
    return s ?? { ...DEFAULT_SETTINGS };
  },
  async saveSettings(s: Settings): Promise<void> {
    const db = await getDB();
    await db.put('settings', s, SETTINGS_KEY);
  },
  async getDay(date: string): Promise<DayRecord | undefined> {
    const db = await getDB();
    return db.get('days', date);
  },
  async getAllDays(): Promise<DayRecord[]> {
    const db = await getDB();
    return db.getAll('days');
  },
  async saveDay(day: DayRecord): Promise<void> {
    const db = await getDB();
    await db.put('days', day);
  },
  async getAllWeights(): Promise<WeightEntry[]> {
    const db = await getDB();
    return db.getAll('weights');
  },
  async saveWeight(entry: WeightEntry): Promise<void> {
    const db = await getDB();
    await db.put('weights', entry);
  },
  async deleteWeight(id: string): Promise<void> {
    const db = await getDB();
    await db.delete('weights', id);
  },
  async getAllWeeklyFreeMeals(): Promise<WeeklyFreeMeal[]> {
    const db = await getDB();
    return db.getAll('weeklyFreeMeals');
  },
  async saveWeeklyFreeMeal(fm: WeeklyFreeMeal): Promise<void> {
    const db = await getDB();
    await db.put('weeklyFreeMeals', fm);
  },
  async getAllMonthlyFreeMeals(): Promise<MonthlyFreeMeal[]> {
    const db = await getDB();
    return db.getAll('monthlyFreeMeals');
  },
  async saveMonthlyFreeMeal(fm: MonthlyFreeMeal): Promise<void> {
    const db = await getDB();
    await db.put('monthlyFreeMeals', fm);
  },
  async clearAll(): Promise<void> {
    const db = await getDB();
    await Promise.all([
      db.clear('days'),
      db.clear('weights'),
      db.clear('weeklyFreeMeals'),
      db.clear('monthlyFreeMeals'),
      db.clear('settings'),
    ]);
  },
};
