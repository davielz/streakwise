import type {
  FrequencyConfig,
  FrequencyHistoryEntry,
  Habit,
  Pause,
} from '../types/habit';
import { getWeekdayNumber } from '../utils/date';

const DEFAULT_DAILY: FrequencyConfig = {
  frequencyType: 'daily',
  daysOfWeek: [],
  timesPerWeek: 0,
};

/**
 * Mengambil konfigurasi frekuensi yang berlaku pada tanggal lokal `dateStr`.
 */
export function getEffectiveFrequencyOnDate(
  history: readonly FrequencyHistoryEntry[],
  dateStr: string,
): FrequencyConfig {
  if (history.length === 0) {
    return DEFAULT_DAILY;
  }

  const sorted = [...history].sort((a, b) =>
    a.effectiveFrom.localeCompare(b.effectiveFrom),
  );

  let effective: FrequencyHistoryEntry | null = null;
  for (const entry of sorted) {
    if (entry.effectiveFrom <= dateStr) {
      effective = entry;
    } else {
      break;
    }
  }

  const chosen = effective ?? sorted[0];
  return {
    frequencyType: chosen.frequencyType,
    daysOfWeek: chosen.daysOfWeek,
    timesPerWeek: chosen.timesPerWeek,
  };
}

/**
 * Habit disembunyikan pada tanggal sebelum tanggal mulainya (PRD 4.3).
 */
export function isHabitVisibleOnDate(
  habit: Pick<Habit, 'startDate'>,
  dateStr: string,
): boolean {
  return dateStr >= habit.startDate;
}

/**
 * Mengecek apakah habit dijadwalkan pada tanggal lokal `dateStr`.
 * Untuk "X kali seminggu", dianggap aktif sepanjang minggu.
 */
export function isHabitScheduledOnDate(
  history: readonly FrequencyHistoryEntry[],
  dateStr: string,
): boolean {
  const freq = getEffectiveFrequencyOnDate(history, dateStr);
  if (freq.frequencyType === 'daily' || freq.frequencyType === 'times_per_week') {
    return true;
  }
  const weekday = getWeekdayNumber(dateStr);
  return freq.daysOfWeek.includes(weekday);
}

/**
 * Mengecek apakah habit sedang ditunda (snooze) pada tanggal lokal `dateStr`.
 */
export function isHabitSnoozedOnDate(
  pauses: readonly Pause[],
  dateStr: string,
): boolean {
  return pauses.some(
    (p) =>
      p.type === 'snooze' &&
      p.startDate <= dateStr &&
      (p.endDate === null || dateStr <= p.endDate),
  );
}

/**
 * Menghitung tanggal terpilih setelah pergantian hari (today berubah).
 * - Jika sebelumnya user berada di hari sebelumnya (prevToday), pindah otomatis ke newToday.
 * - Jika tanggal terpilih masih dalam 7 hari terakhir (dan bukan masa depan), pertahankan.
 */
export function resolveSelectedDateAfterRollover(
  prevToday: string,
  newToday: string,
  currentSelected: string,
  validWindowDates: readonly string[],
): string {
  if (prevToday === newToday) {
    return currentSelected;
  }
  if (currentSelected === prevToday) {
    return newToday;
  }
  if (validWindowDates.includes(currentSelected)) {
    return currentSelected;
  }
  return newToday;
}
