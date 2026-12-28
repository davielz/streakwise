import {
  DEFAULT_HABIT_COLOR,
  DEFAULT_HABIT_ICON,
  HABIT_COLOR_MAP,
  WEEKDAYS,
} from '../constants/habitOptions';
import type {
  FrequencyConfig,
  FrequencyHistoryEntry,
  HabitFormInput,
  HabitWithMeta,
  WeekdayNumber,
} from '../types/habit';
import { isFutureDateString, isValidDateString } from '../utils/date';

export function createEmptyHabitForm(today: string): HabitFormInput {
  return {
    name: '',
    icon: DEFAULT_HABIT_ICON,
    color: DEFAULT_HABIT_COLOR,
    frequencyType: 'daily',
    daysOfWeek: [1, 2, 3, 4, 5],
    timesPerWeek: 3,
    startDate: today,
    reminderTime: '',
    description: '',
  };
}

export function habitToFormInput(habit: HabitWithMeta): HabitFormInput {
  return {
    name: habit.name,
    icon: habit.icon,
    color: habit.color,
    frequencyType: habit.currentFrequency.frequencyType,
    daysOfWeek: [...habit.currentFrequency.daysOfWeek].sort((a, b) => a - b),
    timesPerWeek:
      habit.currentFrequency.frequencyType === 'times_per_week'
        ? habit.currentFrequency.timesPerWeek
        : 3,
    startDate: habit.startDate,
    reminderTime: habit.reminderTime ?? '',
    description: habit.description ?? '',
  };
}

export function normalizeDaysOfWeek(
  days: readonly number[],
): WeekdayNumber[] {
  const unique = new Set<WeekdayNumber>();
  for (const d of days) {
    if (Number.isInteger(d) && d >= 1 && d <= 7) {
      unique.add(d as WeekdayNumber);
    }
  }
  return Array.from(unique).sort((a, b) => a - b);
}

export function parseDaysOfWeek(raw: string | null | undefined): WeekdayNumber[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return normalizeDaysOfWeek(parsed.map(Number));
    }
  } catch {
    return normalizeDaysOfWeek(raw.split(',').map(Number));
  }
  return [];
}

export function serializeDaysOfWeek(days: readonly WeekdayNumber[]): string | null {
  const normalized = normalizeDaysOfWeek(days);
  return normalized.length > 0 ? JSON.stringify(normalized) : null;
}

export interface HabitFormErrors {
  name?: string;
  icon?: string;
  color?: string;
  frequency?: string;
  startDate?: string;
  reminderTime?: string;
}

export function validateHabitForm(
  input: HabitFormInput,
  today: string,
): HabitFormErrors {
  const errors: HabitFormErrors = {};

  if (!input.name.trim()) {
    errors.name = 'Nama habit wajib diisi.';
  }

  if (!input.icon.trim()) {
    errors.icon = 'Pilih ikon habit.';
  }

  if (!(input.color in HABIT_COLOR_MAP)) {
    errors.color = 'Pilih warna habit.';
  }

  if (input.frequencyType === 'specific_days') {
    const validDays = normalizeDaysOfWeek(input.daysOfWeek);
    if (validDays.length === 0) {
      errors.frequency = 'Pilih minimal satu hari.';
    }
  } else if (input.frequencyType === 'times_per_week') {
    if (
      !Number.isInteger(input.timesPerWeek) ||
      input.timesPerWeek < 1 ||
      input.timesPerWeek > 6
    ) {
      errors.frequency = 'Pilih target antara 1 sampai 6 kali seminggu.';
    }
  }

  if (!isValidDateString(input.startDate)) {
    errors.startDate = 'Masukkan tanggal mulai yang valid.';
  } else if (isFutureDateString(input.startDate, today)) {
    errors.startDate = 'Tanggal mulai tidak boleh di masa depan.';
  }

  if (input.reminderTime && !/^([01]\d|2[0-3]):[0-5]\d$/.test(input.reminderTime)) {
    errors.reminderTime = 'Format jam pengingat tidak valid (JJ:MM).';
  }

  return errors;
}

export function isHabitFormValid(input: HabitFormInput, today: string): boolean {
  return Object.keys(validateHabitForm(input, today)).length === 0;
}

export function isHabitFormDirty(
  initial: HabitFormInput,
  current: HabitFormInput,
): boolean {
  if (initial.name !== current.name) return true;
  if (initial.icon !== current.icon) return true;
  if (initial.color !== current.color) return true;
  if (initial.frequencyType !== current.frequencyType) return true;
  if (initial.startDate !== current.startDate) return true;
  if (initial.reminderTime !== current.reminderTime) return true;
  if (initial.description !== current.description) return true;

  if (current.frequencyType === 'specific_days') {
    const a = normalizeDaysOfWeek(initial.daysOfWeek);
    const b = normalizeDaysOfWeek(current.daysOfWeek);
    if (a.length !== b.length || a.some((val, idx) => val !== b[idx])) {
      return true;
    }
  }

  if (
    current.frequencyType === 'times_per_week' &&
    initial.timesPerWeek !== current.timesPerWeek
  ) {
    return true;
  }

  return false;
}

export function areFrequenciesEqual(
  a: FrequencyConfig,
  b: FrequencyConfig,
): boolean {
  if (a.frequencyType !== b.frequencyType) return false;
  if (a.frequencyType === 'daily') return true;
  if (a.frequencyType === 'times_per_week') {
    return a.timesPerWeek === b.timesPerWeek;
  }
  const daysA = normalizeDaysOfWeek(a.daysOfWeek);
  const daysB = normalizeDaysOfWeek(b.daysOfWeek);
  return daysA.length === daysB.length && daysA.every((d, i) => d === daysB[i]);
}

export function formatFrequencySummary(freq: FrequencyConfig): string {
  if (freq.frequencyType === 'daily') {
    return 'Setiap hari';
  }
  if (freq.frequencyType === 'times_per_week') {
    return `${freq.timesPerWeek} kali seminggu`;
  }
  const days = normalizeDaysOfWeek(freq.daysOfWeek);
  if (days.length === 7) return 'Setiap hari';
  const map = new Map(WEEKDAYS.map((w) => [w.value, w.shortLabel]));
  return days.map((d) => map.get(d) ?? '').filter(Boolean).join(', ');
}

export type FrequencyUpdateAction =
  | { type: 'none' }
  | { type: 'update'; entryId: string; effectiveFrom: string }
  | { type: 'insert'; effectiveFrom: string };

/**
 * Menentukan perubahan pada tabel frequency_history saat habit diedit.
 * - Perubahan frekuensi berlaku mulai hari perubahan (today); riwayat lama tetap.
 * - Jika sudah ada entri dengan effectiveFrom === today, perbarui entri tersebut.
 */
export function resolveFrequencyUpdateAction(
  history: readonly FrequencyHistoryEntry[],
  nextFrequency: FrequencyConfig,
  today: string,
): FrequencyUpdateAction {
  if (history.length === 0) {
    return { type: 'insert', effectiveFrom: today };
  }

  const sorted = [...history].sort((a, b) =>
    a.effectiveFrom.localeCompare(b.effectiveFrom),
  );
  const latest = sorted[sorted.length - 1];

  if (areFrequenciesEqual(latest, nextFrequency)) {
    return { type: 'none' };
  }

  if (latest.effectiveFrom === today) {
    return { type: 'update', entryId: latest.id, effectiveFrom: today };
  }

  return { type: 'insert', effectiveFrom: today };
}
