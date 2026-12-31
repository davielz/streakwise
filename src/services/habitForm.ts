import {
  CUSTOM_UNIT_OPTION,
  DEFAULT_HABIT_COLOR,
  DEFAULT_HABIT_ICON,
  DEFAULT_HABIT_TIME,
  HABIT_COLOR_MAP,
  MAX_HABIT_TIMES,
  PRESET_UNITS,
  WEEKDAYS,
} from '../constants/habitOptions';
import type {
  FrequencyConfig,
  FrequencyHistoryEntry,
  GoalConfig,
  HabitFormInput,
  HabitWithMeta,
  WeekdayNumber,
} from '../types/habit';
import { isFutureDateString, isValidDateString } from '../utils/date';
import { formatGoalValue, normalizeUnit, roundToTwoDecimals } from './goals';

const TARGET_DECIMAL_REGEX = /^\d+([.,]\d{1,2})?$/;

export function parseTargetInput(raw: string): number | null {
  const trimmed = raw.trim();
  if (!trimmed || !TARGET_DECIMAL_REGEX.test(trimmed)) return null;
  const num = Number(trimmed.replace(',', '.'));
  if (!Number.isFinite(num) || num <= 0) return null;
  return roundToTwoDecimals(num);
}

export function getAvailableUnitOptions(
  habits: readonly Pick<HabitWithMeta, 'currentGoal' | 'goalHistory'>[],
): string[] {
  const presets = new Set<string>(PRESET_UNITS);
  const extras: string[] = [];
  const seen = new Set<string>();

  for (const habit of habits) {
    const candidates = [
      habit.currentGoal.unit,
      ...habit.goalHistory.map((g) => g.unit),
    ];
    for (const raw of candidates) {
      const unit = normalizeUnit(raw);
      if (!unit || presets.has(unit) || seen.has(unit)) continue;
      seen.add(unit);
      extras.push(unit);
    }
  }

  extras.sort((a, b) => a.localeCompare(b, 'id'));
  return [...PRESET_UNITS, ...extras];
}

export function resolveFormUnit(input: HabitFormInput): string | null {
  if (input.habitType === 'yes_no') return null;
  if (input.unitOption === CUSTOM_UNIT_OPTION) {
    return normalizeUnit(input.customUnit);
  }
  return normalizeUnit(input.unitOption);
}

export interface CustomUnitResolution {
  ok: true;
  unitOption: string;
  customUnit: string;
  resolvedUnit: string;
  isPreset: boolean;
}

/**
 * Validasi dan normalisasi input satuan custom dari sheet "Pilih satuan" (PRD v1.3.0 bagian 3.6).
 * - Spasi awal/akhir dibuang; kosong ditolak; maksimal 12 karakter.
 * - Sama dengan satuan bawaan (tanpa membedakan huruf besar/kecil) dianggap satuan bawaan.
 */
export function resolveCustomUnitInput(
  raw: string,
  availableUnits: readonly string[] = PRESET_UNITS,
): CustomUnitResolution | { ok: false; error: string } {
  const trimmed = raw.trim();
  if (!trimmed) {
    return { ok: false, error: 'Isi nama satuan (1–12 karakter).' };
  }
  if (trimmed.length > 12) {
    return { ok: false, error: 'Nama satuan maksimal 12 karakter.' };
  }
  const lower = trimmed.toLowerCase();
  const matchedPreset = PRESET_UNITS.find((u) => u.toLowerCase() === lower);
  if (matchedPreset) {
    return {
      ok: true,
      unitOption: matchedPreset,
      customUnit: '',
      resolvedUnit: matchedPreset,
      isPreset: true,
    };
  }
  if (availableUnits.includes(trimmed)) {
    return {
      ok: true,
      unitOption: trimmed,
      customUnit: '',
      resolvedUnit: trimmed,
      isPreset: false,
    };
  }
  return {
    ok: true,
    unitOption: CUSTOM_UNIT_OPTION,
    customUnit: trimmed,
    resolvedUnit: trimmed,
    isPreset: false,
  };
}

export function toGoalConfig(input: HabitFormInput): GoalConfig {
  if (input.habitType === 'yes_no') {
    return { habitType: 'yes_no', target: 1, unit: null };
  }
  const target = parseTargetInput(input.targetInput) ?? 0;
  return {
    habitType: 'count',
    target,
    unit: resolveFormUnit(input),
  };
}

const HHMM_REGEX = /^([01]\d|2[0-3]):[0-5]\d$/;

export function normalizeHabitTimes(times: readonly string[]): string[] {
  const unique = new Set<string>();
  for (const raw of times) {
    const t = raw.trim();
    if (HHMM_REGEX.test(t)) {
      unique.add(t);
    }
  }
  return Array.from(unique).sort();
}

export function createEmptyHabitForm(today: string): HabitFormInput {
  return {
    name: '',
    icon: DEFAULT_HABIT_ICON,
    color: DEFAULT_HABIT_COLOR,
    habitType: 'yes_no',
    targetInput: '1',
    unitOption: 'kali',
    customUnit: '',
    checkMode: 'add_one',
    frequencyType: 'daily',
    daysOfWeek: [1, 2, 3, 4, 5],
    timesPerWeek: 3,
    startDate: today,
    habitTimes: [DEFAULT_HABIT_TIME],
    reminderEnabled: false,
    reminderOffsetMin: 0,
    reminderTime: '',
    description: '',
  };
}

export function habitToFormInput(
  habit: HabitWithMeta,
  availableUnits: readonly string[] = PRESET_UNITS,
): HabitFormInput {
  const goal = habit.currentGoal;
  const normalizedUnit = normalizeUnit(goal.unit);
  const isKnownUnit =
    normalizedUnit !== null && availableUnits.includes(normalizedUnit);
  const sortedTimes = normalizeHabitTimes(habit.habitTimes.map((t) => t.time));

  return {
    name: habit.name,
    icon: habit.icon,
    color: habit.color,
    habitType: goal.habitType,
    targetInput: goal.habitType === 'count' ? formatGoalValue(goal.target) : '1',
    unitOption:
      goal.habitType === 'count'
        ? normalizedUnit
          ? isKnownUnit
            ? normalizedUnit
            : CUSTOM_UNIT_OPTION
          : 'kali'
        : 'kali',
    customUnit:
      goal.habitType === 'count' && normalizedUnit && !isKnownUnit
        ? normalizedUnit
        : '',
    checkMode: habit.checkMode,
    frequencyType: habit.currentFrequency.frequencyType,
    daysOfWeek: [...habit.currentFrequency.daysOfWeek].sort((a, b) => a - b),
    timesPerWeek:
      habit.currentFrequency.frequencyType === 'times_per_week'
        ? habit.currentFrequency.timesPerWeek
        : 3,
    startDate: habit.startDate,
    habitTimes: sortedTimes.length > 0 ? sortedTimes : [DEFAULT_HABIT_TIME],
    reminderEnabled: habit.reminderEnabled,
    reminderOffsetMin: habit.reminderOffsetMin,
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
  target?: string;
  unit?: string;
  frequency?: string;
  startDate?: string;
  habitTimes?: string;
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

  if (input.habitType === 'count') {
    const parsedTarget = parseTargetInput(input.targetInput);
    if (parsedTarget === null) {
      errors.target = 'Masukkan angka lebih dari 0 (maksimal 2 desimal).';
    }
    const resolvedUnit = resolveFormUnit(input);
    if (!resolvedUnit) {
      errors.unit =
        input.unitOption === CUSTOM_UNIT_OPTION
          ? 'Isi satuan custom (1–12 karakter).'
          : 'Pilih satuan habit.';
    } else if (
      input.unitOption === CUSTOM_UNIT_OPTION &&
      resolvedUnit.length > 12
    ) {
      errors.unit = 'Satuan custom maksimal 12 karakter.';
    }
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

  if (input.habitTimes.length === 0) {
    errors.habitTimes = 'Minimal satu waktu kebiasaan wajib diisi.';
  } else if (input.habitTimes.length > MAX_HABIT_TIMES) {
    errors.habitTimes = `Maksimal ${MAX_HABIT_TIMES} waktu kebiasaan.`;
  } else {
    const trimmed = input.habitTimes.map((t) => t.trim());
    if (trimmed.some((t) => !HHMM_REGEX.test(t))) {
      errors.habitTimes = 'Format jam harus JJ:MM (24 jam).';
    } else if (new Set(trimmed).size !== trimmed.length) {
      errors.habitTimes = 'Tidak boleh ada waktu kebiasaan yang kembar.';
    }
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
  if (initial.habitType !== current.habitType) return true;
  if (initial.checkMode !== current.checkMode) return true;
  if (initial.frequencyType !== current.frequencyType) return true;
  if (initial.startDate !== current.startDate) return true;
  if (initial.reminderEnabled !== current.reminderEnabled) return true;
  if (
    current.reminderEnabled &&
    initial.reminderOffsetMin !== current.reminderOffsetMin
  ) {
    return true;
  }
  const initTimes = [...initial.habitTimes].map((t) => t.trim()).sort();
  const currTimes = [...current.habitTimes].map((t) => t.trim()).sort();
  if (
    initTimes.length !== currTimes.length ||
    initTimes.some((t, i) => t !== currTimes[i])
  ) {
    return true;
  }
  if (initial.description !== current.description) return true;

  if (current.habitType === 'count') {
    if (initial.targetInput.trim() !== current.targetInput.trim()) return true;
    if (initial.unitOption !== current.unitOption) return true;
    if (
      current.unitOption === CUSTOM_UNIT_OPTION &&
      initial.customUnit.trim() !== current.customUnit.trim()
    ) {
      return true;
    }
  }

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
