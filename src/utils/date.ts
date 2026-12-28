import { format, isValid, parse } from 'date-fns';

const DATE_PATTERN = 'yyyy-MM-dd';
const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

/**
 * Mengembalikan string tanggal lokal YYYY-MM-DD (tanpa konversi UTC).
 */
export function formatLocalDate(date: Date): string {
  return format(date, DATE_PATTERN);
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
  const parsed = parse(value, DATE_PATTERN, new Date());
  return isValid(parsed) && format(parsed, DATE_PATTERN) === value;
}

export function isFutureDateString(value: string, today: string): boolean {
  if (!isValidDateString(value) || !isValidDateString(today)) return false;
  return value > today;
}
