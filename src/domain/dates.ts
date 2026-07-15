import {
  format,
  parseISO,
  startOfWeek,
  endOfWeek,
  startOfMonth,
  endOfMonth,
  eachDayOfInterval,
  addDays,
  differenceInCalendarDays,
  isSameMonth,
  isSameDay,
} from 'date-fns';
import { es } from 'date-fns/locale';

/**
 * Clave de día local (YYYY-MM-DD). Usamos la fecha local del dispositivo, no UTC,
 * para que un registro hecho por la noche no salte al día siguiente en otra zona.
 */
export function dayKey(d: Date = new Date()): string {
  return format(d, 'yyyy-MM-dd');
}

/** Convierte una clave de día a Date local (mediodía, para evitar saltos por DST). */
export function keyToDate(key: string): Date {
  const d = parseISO(key);
  d.setHours(12, 0, 0, 0);
  return d;
}

export function monthKey(d: Date): string {
  return format(d, 'yyyy-MM');
}

/** Lunes de la semana de la fecha dada (semana de lunes a domingo). */
export function weekStartKey(d: Date): string {
  return dayKey(startOfWeek(d, { weekStartsOn: 1 }));
}

/** Fechas de lunes a viernes de la semana que contiene `d`. */
export function weekdaysMonToFri(d: Date): string[] {
  const monday = startOfWeek(d, { weekStartsOn: 1 });
  return Array.from({ length: 5 }, (_, i) => dayKey(addDays(monday, i)));
}

/** Todas las fechas (lun-dom) de la semana de `d`. */
export function fullWeek(d: Date): string[] {
  const monday = startOfWeek(d, { weekStartsOn: 1 });
  return Array.from({ length: 7 }, (_, i) => dayKey(addDays(monday, i)));
}

/**
 * Matriz del mes para el calendario: 6 semanas × 7 días (lun-dom),
 * incluyendo días de meses adyacentes para rellenar la cuadrícula.
 */
export function monthGrid(monthDate: Date): { key: string; inMonth: boolean }[] {
  const start = startOfWeek(startOfMonth(monthDate), { weekStartsOn: 1 });
  const end = endOfWeek(endOfMonth(monthDate), { weekStartsOn: 1 });
  return eachDayOfInterval({ start, end }).map((d) => ({
    key: dayKey(d),
    inMonth: isSameMonth(d, monthDate),
  }));
}

export function daysBetween(a: string, b: string): number {
  return Math.abs(differenceInCalendarDays(keyToDate(a), keyToDate(b)));
}

export function isToday(key: string): boolean {
  return key === dayKey();
}

export function isFuture(key: string): boolean {
  return differenceInCalendarDays(keyToDate(key), new Date()) > 0;
}

export function sameMonthKey(a: string, b: string): boolean {
  return monthKey(keyToDate(a)) === monthKey(keyToDate(b));
}

export function sameWeek(a: string, b: string): boolean {
  return weekStartKey(keyToDate(a)) === weekStartKey(keyToDate(b));
}

// Formateo para mostrar
export function formatLong(key: string): string {
  return format(keyToDate(key), "EEEE, d 'de' MMMM", { locale: es });
}
export function formatShort(key: string): string {
  return format(keyToDate(key), 'd MMM', { locale: es });
}
export function formatMonthTitle(d: Date): string {
  return format(d, 'MMMM yyyy', { locale: es });
}
export function formatWeekday(key: string): string {
  return format(keyToDate(key), 'EEE', { locale: es });
}
export function dayOfMonth(key: string): number {
  return keyToDate(key).getDate();
}

export { isSameDay, addDays };
