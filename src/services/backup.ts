import { Capacitor } from '@capacitor/core';
import { Directory, Encoding, Filesystem } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';
import { CURRENT_SCHEMA_VERSION } from '../db/schema';
import type {
  CheckMode,
  FrequencyType,
  HabitColorKey,
  HabitType,
  PauseType,
} from '../types/habit';
import {
  getLocalDateTimeString,
  getTodayLocalDate,
  isValidDateString,
} from '../utils/date';
import { roundToTwoDecimals } from './goals';

const VALID_COLORS = new Set<HabitColorKey>([
  'red',
  'orange',
  'yellow',
  'green',
  'teal',
  'blue',
  'purple',
  'pink',
]);

const VALID_FREQ_TYPES = new Set<FrequencyType>([
  'daily',
  'specific_days',
  'times_per_week',
]);

const VALID_PAUSE_TYPES = new Set<PauseType>(['snooze', 'archive']);

export interface HabitBackupRow {
  id: string;
  name: string;
  icon: string;
  color: HabitColorKey;
  description: string | null;
  start_date: string;
  reminder_time: string | null;
  check_mode?: CheckMode;
  reminder_enabled?: number;
  reminder_offset_min?: number;
  created_at: string;
  archived_at: string | null;
}

export interface CheckInBackupRow {
  id: string;
  habit_id: string;
  date: string;
  value?: number;
}

export interface HabitTimeBackupRow {
  id: string;
  habit_id: string;
  time: string;
}

export interface GoalHistoryBackupRow {
  id: string;
  habit_id: string;
  effective_from: string;
  habit_type: HabitType;
  target: number;
  unit: string | null;
}

export interface PauseBackupRow {
  id: string;
  habit_id: string;
  type: PauseType;
  start_date: string;
  end_date: string | null;
}

export interface FrequencyHistoryBackupRow {
  id: string;
  habit_id: string;
  effective_from: string;
  frequency_type: FrequencyType;
  days_of_week: string | null;
  times_per_week: number | null;
}

export interface SettingBackupRow {
  key: string;
  value: string;
}

export interface BadgeCelebrationBackupRow {
  habit_id: string;
  badge_key: string;
  celebrated_at: string;
}

export interface BackupDatabaseTables {
  habits: HabitBackupRow[];
  check_ins: CheckInBackupRow[];
  pauses: PauseBackupRow[];
  frequency_history: FrequencyHistoryBackupRow[];
  settings: SettingBackupRow[];
  badge_celebrations?: BadgeCelebrationBackupRow[];
  habit_times?: HabitTimeBackupRow[];
  goal_history?: GoalHistoryBackupRow[];
}

export interface StreakwiseBackupPayload {
  app: 'streakwise';
  schemaVersion: number;
  appVersion: string;
  exportedAt: string;
  data: BackupDatabaseTables;
}

export interface BackupValidationSummary {
  habitsCount: number;
  checkInsCount: number;
  pausesCount: number;
  frequencyHistoryCount: number;
  settingsCount: number;
  badgeCelebrationsCount: number;
}

export type BackupValidationResult =
  | {
      ok: true;
      payload: StreakwiseBackupPayload;
      summary: BackupValidationSummary;
    }
  | {
      ok: false;
      error: string;
    };

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isString(value: unknown): value is string {
  return typeof value === 'string';
}

function isNullableString(value: unknown): value is string | null {
  return value === null || value === undefined || typeof value === 'string';
}

export function buildBackupJson(
  data: BackupDatabaseTables,
  appVersion: string,
  now: Date = new Date(),
): string {
  const payload: StreakwiseBackupPayload = {
    app: 'streakwise',
    schemaVersion: CURRENT_SCHEMA_VERSION,
    appVersion,
    exportedAt: getLocalDateTimeString(now),
    data,
  };
  return JSON.stringify(payload, null, 2);
}

export function validateBackupPayload(rawJson: string): BackupValidationResult {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawJson);
  } catch {
    return { ok: false, error: 'File bukan JSON yang valid.' };
  }

  if (!isObject(parsed)) {
    return { ok: false, error: 'Struktur file cadangan tidak valid.' };
  }

  if (parsed.app !== 'streakwise') {
    return { ok: false, error: 'File ini bukan cadangan resmi Streakwise.' };
  }

  if (
    typeof parsed.schemaVersion !== 'number' ||
    !Number.isInteger(parsed.schemaVersion) ||
    parsed.schemaVersion < 1 ||
    parsed.schemaVersion > CURRENT_SCHEMA_VERSION
  ) {
    return {
      ok: false,
      error: 'Versi skema file cadangan tidak didukung oleh versi aplikasi ini.',
    };
  }

  if (!isObject(parsed.data)) {
    return { ok: false, error: 'Bagian data di file cadangan tidak ditemukan.' };
  }

  const {
    habits,
    check_ins,
    pauses,
    frequency_history,
    settings,
    badge_celebrations,
  } = parsed.data;
  if (
    !Array.isArray(habits) ||
    !Array.isArray(check_ins) ||
    !Array.isArray(pauses) ||
    !Array.isArray(frequency_history) ||
    !Array.isArray(settings) ||
    (badge_celebrations !== undefined && !Array.isArray(badge_celebrations))
  ) {
    return { ok: false, error: 'Tabel data pada file cadangan tidak lengkap.' };
  }

  const habitIds = new Set<string>();
  const validHabits: HabitBackupRow[] = [];
  for (const row of habits) {
    if (
      !isObject(row) ||
      !isString(row.id) ||
      !row.id ||
      !isString(row.name) ||
      !row.name.trim() ||
      !isString(row.icon) ||
      !isString(row.color) ||
      !VALID_COLORS.has(row.color as HabitColorKey) ||
      !isNullableString(row.description) ||
      !isString(row.start_date) ||
      !isValidDateString(row.start_date) ||
      !isNullableString(row.reminder_time) ||
      !isString(row.created_at) ||
      !isNullableString(row.archived_at)
    ) {
      return { ok: false, error: 'Ada data habit yang tidak valid di dalam file.' };
    }
    if (habitIds.has(row.id)) {
      return { ok: false, error: 'Ditemukan ID habit duplikat di file cadangan.' };
    }
    habitIds.add(row.id);
    validHabits.push({
      id: row.id,
      name: row.name,
      icon: row.icon,
      color: row.color as HabitColorKey,
      description: row.description ?? null,
      start_date: row.start_date,
      reminder_time: row.reminder_time ?? null,
      created_at: row.created_at,
      archived_at: row.archived_at ?? null,
    });
  }

  const validCheckIns: CheckInBackupRow[] = [];
  const checkInKeys = new Set<string>();
  for (const row of check_ins) {
    if (
      !isObject(row) ||
      !isString(row.id) ||
      !isString(row.habit_id) ||
      !habitIds.has(row.habit_id) ||
      !isString(row.date) ||
      !isValidDateString(row.date)
    ) {
      return {
        ok: false,
        error: 'Ada data check-in yang tidak valid di dalam file.',
      };
    }
    const pairKey = `${row.habit_id}:${row.date}`;
    if (checkInKeys.has(pairKey)) continue;
    checkInKeys.add(pairKey);
    const val =
      typeof row.value === 'number' && Number.isFinite(row.value) && row.value > 0
        ? roundToTwoDecimals(row.value)
        : 1;
    validCheckIns.push({
      id: row.id,
      habit_id: row.habit_id,
      date: row.date,
      value: val,
    });
  }

  const validPauses: PauseBackupRow[] = [];
  for (const row of pauses) {
    if (
      !isObject(row) ||
      !isString(row.id) ||
      !isString(row.habit_id) ||
      !habitIds.has(row.habit_id) ||
      !isString(row.type) ||
      !VALID_PAUSE_TYPES.has(row.type as PauseType) ||
      !isString(row.start_date) ||
      !isValidDateString(row.start_date) ||
      !(
        row.end_date === null ||
        row.end_date === undefined ||
        (isString(row.end_date) && isValidDateString(row.end_date))
      )
    ) {
      return {
        ok: false,
        error: 'Ada data penundaan/arsip yang tidak valid di dalam file.',
      };
    }
    validPauses.push({
      id: row.id,
      habit_id: row.habit_id,
      type: row.type as PauseType,
      start_date: row.start_date,
      end_date: row.end_date ?? null,
    });
  }

  const validFreqs: FrequencyHistoryBackupRow[] = [];
  for (const row of frequency_history) {
    if (
      !isObject(row) ||
      !isString(row.id) ||
      !isString(row.habit_id) ||
      !habitIds.has(row.habit_id) ||
      !isString(row.effective_from) ||
      !isValidDateString(row.effective_from) ||
      !isString(row.frequency_type) ||
      !VALID_FREQ_TYPES.has(row.frequency_type as FrequencyType) ||
      !isNullableString(row.days_of_week) ||
      !(
        row.times_per_week === null ||
        row.times_per_week === undefined ||
        typeof row.times_per_week === 'number'
      )
    ) {
      return {
        ok: false,
        error: 'Ada data riwayat frekuensi yang tidak valid di dalam file.',
      };
    }
    validFreqs.push({
      id: row.id,
      habit_id: row.habit_id,
      effective_from: row.effective_from,
      frequency_type: row.frequency_type as FrequencyType,
      days_of_week: row.days_of_week ?? null,
      times_per_week: row.times_per_week ?? null,
    });
  }

  const validSettings: SettingBackupRow[] = [];
  for (const row of settings) {
    if (!isObject(row) || !isString(row.key) || !isString(row.value)) {
      return {
        ok: false,
        error: 'Ada data pengaturan yang tidak valid di dalam file.',
      };
    }
    validSettings.push({ key: row.key, value: row.value });
  }

  const validBadgeCelebrations: BadgeCelebrationBackupRow[] = [];
  const celebrationKeys = new Set<string>();
  if (Array.isArray(badge_celebrations)) {
    for (const row of badge_celebrations) {
      if (
        !isObject(row) ||
        !isString(row.habit_id) ||
        !habitIds.has(row.habit_id) ||
        !isString(row.badge_key) ||
        !row.badge_key ||
        !isString(row.celebrated_at)
      ) {
        return {
          ok: false,
          error: 'Ada data catatan perayaan badge yang tidak valid di dalam file.',
        };
      }
      const pairKey = `${row.habit_id}:${row.badge_key}`;
      if (celebrationKeys.has(pairKey)) continue;
      celebrationKeys.add(pairKey);
      validBadgeCelebrations.push({
        habit_id: row.habit_id,
        badge_key: row.badge_key,
        celebrated_at: row.celebrated_at,
      });
    }
  }

  return {
    ok: true,
    payload: {
      app: 'streakwise',
      schemaVersion: parsed.schemaVersion,
      appVersion: isString(parsed.appVersion) ? parsed.appVersion : '1.0.0',
      exportedAt: isString(parsed.exportedAt)
        ? parsed.exportedAt
        : getLocalDateTimeString(),
      data: {
        habits: validHabits,
        check_ins: validCheckIns,
        pauses: validPauses,
        frequency_history: validFreqs,
        settings: validSettings,
        badge_celebrations: validBadgeCelebrations,
      },
    },
    summary: {
      habitsCount: validHabits.length,
      checkInsCount: validCheckIns.length,
      pausesCount: validPauses.length,
      frequencyHistoryCount: validFreqs.length,
      settingsCount: validSettings.length,
      badgeCelebrationsCount: validBadgeCelebrations.length,
    },
  };
}

export function getBackupFileName(dateStr: string = getTodayLocalDate()): string {
  return `streakwise-backup-${dateStr}.json`;
}

/**
 * Mengekspor JSON:
 * - Di Android/native: tulis ke Directory.Cache via Filesystem lalu bagikan via Share.
 * - Di browser: unduh langsung sebagai file JSON.
 */
export async function exportBackupFile(jsonString: string): Promise<string> {
  const fileName = getBackupFileName();

  if (Capacitor.isNativePlatform()) {
    await Filesystem.writeFile({
      path: fileName,
      data: jsonString,
      directory: Directory.Cache,
      encoding: Encoding.UTF8,
    });
    const { uri } = await Filesystem.getUri({
      directory: Directory.Cache,
      path: fileName,
    });
    await Share.share({
      title: 'Cadangan Streakwise',
      text: `File cadangan Streakwise (${fileName})`,
      url: uri,
      dialogTitle: 'Ekspor data Streakwise',
    });
    return fileName;
  }

  const blob = new Blob([jsonString], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
  return fileName;
}
