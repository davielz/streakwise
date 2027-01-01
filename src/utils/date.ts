import { addDays, format, isValid, parse } from 'date-fns';
import { t, type Lang } from '../i18n';
import type { WeekdayNumber } from '../types/habit';

const DATE_PATTERN = 'yyyy-MM-dd';
const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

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

export function getShortDayLabel(dateStr: string, lang: Lang = 'id'): string {
  return t(lang).date.daysShort[getWeekdayNumber(dateStr) - 1];
}

export function getShortMonthLabel(monthIndex: number, lang: Lang = 'id'): string {
  return t(lang).date.monthsShort[monthIndex] ?? '';
}

export function formatReadableLocalDate(dateStr: string, lang: Lang = 'id'): string {
  const d = parseLocalDate(dateStr);
  const dict = t(lang).date;
  const weekday = dict.daysFull[getWeekdayNumber(dateStr) - 1];
  const month = dict.monthsShort[d.getMonth()];
  if (lang === 'en') {
    return `${weekday}, ${month} ${d.getDate()}, ${d.getFullYear()}`;
  }
  return `${weekday}, ${d.getDate()} ${month} ${d.getFullYear()}`;
}

export function formatDateWithoutYear(dateStr: string, lang: Lang = 'id'): string {
  const d = parseLocalDate(dateStr);
  const dict = t(lang).date;
  const weekday = dict.daysFull[getWeekdayNumber(dateStr) - 1];
  const month = dict.monthsShort[d.getMonth()];
  if (lang === 'en') {
    return `${weekday}, ${month} ${d.getDate()}`;
  }
  return `${weekday}, ${d.getDate()} ${month}`;
}

export function formatDateRange(
  startStr: string,
  endStr: string,
  lang: Lang = 'id',
): string {
  const start = parseLocalDate(startStr);
  const end = parseLocalDate(endStr);
  const months = t(lang).date.monthsShort;
  const startMonth = months[start.getMonth()];
  const endMonth = months[end.getMonth()];
  const sameYear = start.getFullYear() === end.getFullYear();

  if (lang === 'en') {
    return sameYear
      ? `${startMonth} ${start.getDate()} – ${endMonth} ${end.getDate()}, ${end.getFullYear()}`
      : `${startMonth} ${start.getDate()}, ${start.getFullYear()} – ${endMonth} ${end.getDate()}, ${end.getFullYear()}`;
  }

  return sameYear
    ? `${start.getDate()} ${startMonth} – ${end.getDate()} ${endMonth} ${end.getFullYear()}`
    : `${start.getDate()} ${startMonth} ${start.getFullYear()} – ${end.getDate()} ${endMonth} ${end.getFullYear()}`;
}

export function formatTimeDisplay(hhmm: string, lang: Lang = 'id'): string {
  const trimmed = hhmm.trim();
  return lang === 'en' ? trimmed.replace('.', ':') : trimmed.replace(':', '.');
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
export function getLast7Days(
  todayStr: string,
  lang: Lang = 'id',
): CalendarDayItem[] {
  const todayDate = parseLocalDate(todayStr);
  const items: CalendarDayItem[] = [];
  for (let offset = -6; offset <= 0; offset += 1) {
    const d = addDays(todayDate, offset);
    const date = formatLocalDate(d);
    const isToday = offset === 0;
    const readable = formatReadableLocalDate(date, lang);
    items.push({
      date,
      dayShort: getShortDayLabel(date, lang),
      dayNumber: d.getDate(),
      isToday,
      fullLabel: isToday ? t(lang).date.todayPrefix(readable) : readable,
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
