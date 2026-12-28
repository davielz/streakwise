import { addDays, format, isValid, parse } from 'date-fns';
import type { WeekdayNumber } from '../types/habit';

const DATE_PATTERN = 'yyyy-MM-dd';
const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

const DAY_SHORT_ID: Record<WeekdayNumber, string> = {
  1: 'Sen',
  2: 'Sel',
  3: 'Rab',
  4: 'Kam',
  5: 'Jum',
  6: 'Sab',
  7: 'Min',
};

const DAY_FULL_ID: Record<WeekdayNumber, string> = {
  1: 'Senin',
  2: 'Selasa',
  3: 'Rabu',
  4: 'Kamis',
  5: 'Jumat',
  6: 'Sabtu',
  7: 'Minggu',
};

const MONTH_SHORT_ID = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'Mei',
  'Jun',
  'Jul',
  'Agu',
  'Sep',
  'Okt',
  'Nov',
  'Des',
] as const;

/**
 * Mengembalikan string tanggal lokal YYYY-MM-DD (tanpa konversi UTC).
 */
export function formatLocalDate(date: Date): string {
  return format(date, DATE_PATTERN);
}

/**
 * Mengurai string YYYY-MM-DD menjadi Date tengah malam waktu lokal.
 */
export function parseLocalDate(value: string): Date {
  return parse(value, DATE_PATTERN, new Date());
}

/**
 * Mengembalikan tanggal hari ini menurut waktu lokal perangkat.
 */
export function getTodayLocalDate(): string {
  return formatLocalDate(new Date());
}

/**
 * Mengembalikan timestamp ISO waktu lokal (tanpa suffix Z) untuk created_at.
 */
export function getLocalDateTimeString(date: Date = new Date()): string {
  return format(date, "yyyy-MM-dd'T'HH:mm:ss");
}

export function isValidDateString(value: string): boolean {
  if (!DATE_REGEX.test(value)) return false;
  const parsed = parseLocalDate(value);
  return isValid(parsed) && format(parsed, DATE_PATTERN) === value;
}

export function isFutureDateString(value: string, today: string): boolean {
  if (!isValidDateString(value) || !isValidDateString(today)) return false;
  return value > today;
}

/**
 * Mengembalikan nomor hari 1 = Senin ... 7 = Minggu berdasarkan tanggal lokal.
 */
export function getWeekdayNumber(dateStr: string): WeekdayNumber {
  const day = parseLocalDate(dateStr).getDay(); // 0 = Minggu, 1 = Senin ... 6 = Sabtu
  return (day === 0 ? 7 : day) as WeekdayNumber;
}

export function getShortDayLabel(dateStr: string): string {
  return DAY_SHORT_ID[getWeekdayNumber(dateStr)];
}

export function formatReadableLocalDate(dateStr: string): string {
  const d = parseLocalDate(dateStr);
  const weekday = DAY_FULL_ID[getWeekdayNumber(dateStr)];
  const month = MONTH_SHORT_ID[d.getMonth()];
  return `${weekday}, ${d.getDate()} ${month} ${d.getFullYear()}`;
}

export interface CalendarDayItem {
  date: string;
  dayShort: string;
  dayNumber: number;
  isToday: boolean;
  fullLabel: string;
}

/**
 * Menghasilkan daftar 7 hari berurutan yang berakhir pada `todayStr` (PRD 4.1).
 */
export function getLast7Days(todayStr: string): CalendarDayItem[] {
  const todayDate = parseLocalDate(todayStr);
  const items: CalendarDayItem[] = [];
  for (let offset = -6; offset <= 0; offset += 1) {
    const d = addDays(todayDate, offset);
    const date = formatLocalDate(d);
    const isToday = offset === 0;
    items.push({
      date,
      dayShort: getShortDayLabel(date),
      dayNumber: d.getDate(),
      isToday,
      fullLabel: isToday
        ? `Hari ini, ${formatReadableLocalDate(date)}`
        : formatReadableLocalDate(date),
    });
  }
  return items;
}

/**
 * Menghitung milidetik menuju pergantian hari (00:00:00) waktu lokal berikutnya.
 */
export function msUntilNextLocalMidnight(now: Date = new Date()): number {
  const nextMidnight = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate() + 1,
    0,
    0,
    0,
    0,
  );
  return Math.max(1000, nextMidnight.getTime() - now.getTime());
}
