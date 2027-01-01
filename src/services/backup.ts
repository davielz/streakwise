import { Capacitor } from '@capacitor/core';
import { Directory, Filesystem } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';
import { format } from 'date-fns';
import { strFromU8, strToU8, unzipSync, zipSync } from 'fflate';
import { HABIT_COLORS } from '../constants/habitOptions';
import { CURRENT_SCHEMA_VERSION } from '../db/schema';
import { LANGUAGE_STORAGE_KEY, parseLang, t, type Lang } from '../i18n';
import type {
  CheckMode,
  FrequencyType,
  HabitColorKey,
  HabitType,
  PauseType,
} from '../types/habit';
import {
  getLocalDateTimeString,
  isValidDateString,
} from '../utils/date';
import { roundToTwoDecimals } from './goals';

export const CURRENT_BACKUP_FORMAT_VERSION = 1;
export const MAX_BACKUP_UNCOMPRESSED_BYTES = 20 * 1024 * 1024; // 20 MB (PRD 11.3)

export const BACKUP_ERROR_NOT_STREAKWISE = 'File ini bukan cadangan Streakwise.';
export const BACKUP_ERROR_CORRUPTED = 'File cadangan rusak.';
export const BACKUP_ERROR_NEWER_VERSION =
  'Perbarui Streakwise untuk membuka cadangan ini.';
export const BACKUP_SUCCESS_RESTORED = 'Data berhasil dipulihkan.';

export type BackupModuleName = 'habits' | 'settings';
const KNOWN_MODULES = new Set<string>(['habits', 'settings']);

const VALID_COLORS = new Set<HabitColorKey>(HABIT_COLORS.map((c) => c.key));
const VALID_FREQ_TYPES = new Set<FrequencyType>([
  'daily',
  'specific_days',
  'times_per_week',
]);
const VALID_PAUSE_TYPES = new Set<PauseType>(['snooze', 'archive']);
const VALID_CHECK_MODES = new Set<CheckMode>(['add_one', 'total']);
const VALID_HABIT_TYPES = new Set<HabitType>(['yes_no', 'count']);
const VALID_TIME_REGEX = /^([01]\d|2[0-3]):[0-5]\d$/;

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

export interface BackupManifest {
  app: 'streakwise';
  formatVersion: number;
  appVersion: string;
  schemaVersion: number;
  createdAt: string;
  modules: string[];
}

export interface HabitsModuleData {
  habits: HabitBackupRow[];
  habit_times: HabitTimeBackupRow[];
  goal_history: GoalHistoryBackupRow[];
  frequency_history: FrequencyHistoryBackupRow[];
  check_ins: CheckInBackupRow[];
  pauses: PauseBackupRow[];
  badge_celebrations: BadgeCelebrationBackupRow[];
}

export interface SettingsModuleData {
  settings: SettingBackupRow[];
}

export interface StreakwiseBackupPayload {
  app: 'streakwise';
  source: 'archive' | 'legacy_json';
  formatVersion: number;
  schemaVersion: number;
  appVersion: string;
  exportedAt: string;
  modules: BackupModuleName[];
  data: BackupDatabaseTables;
}

export interface BackupValidationSummary {
  habitsCount: number;
  checkInsCount: number;
  pausesCount: number;
  frequencyHistoryCount: number;
  settingsCount: number;
  badgeCelebrationsCount: number;
  habitTimesCount: number;
  goalHistoryCount: number;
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

/**
 * Mengembalikan timestamp lokal dengan offset zona waktu (contoh: 2027-01-02T14:05:00+07:00).
 */
export function getLocalIsoWithOffset(date: Date = new Date()): string {
  const base = format(date, "yyyy-MM-dd'T'HH:mm:ss");
  const tzOffsetMin = -date.getTimezoneOffset();
  const sign = tzOffsetMin >= 0 ? '+' : '-';
  const abs = Math.abs(tzOffsetMin);
  const hh = String(Math.floor(abs / 60)).padStart(2, '0');
  const mm = String(abs % 60).padStart(2, '0');
  return `${base}${sign}${hh}:${mm}`;
}

export function getBackupFileName(date: Date | string = new Date()): string {
  if (typeof date === 'string') {
    return `streakwise-${date.replace(/-/g, '')}-0000.streakwise`;
  }
  return `streakwise-${format(date, 'yyyyMMdd-HHmm')}.streakwise`;
}

export function buildBackupJson(
  data: BackupDatabaseTables,
  appVersion: string,
  now: Date = new Date(),
): string {
  const payload = {
    app: 'streakwise' as const,
    schemaVersion: CURRENT_SCHEMA_VERSION,
    appVersion,
    exportedAt: getLocalDateTimeString(now),
    data,
  };
  return JSON.stringify(payload, null, 2);
}

/**
 * Membangun arsip ZIP `.streakwise` (manifest.json + folder modul) menggunakan fflate.
 * Struktur siap ditambah modul baru (mis. `app_block/`) di versi mendatang tanpa mengubah format.
 */
export function buildBackupArchive(
  data: BackupDatabaseTables,
  appVersion: string,
  now: Date = new Date(),
): Uint8Array {
  const modules: BackupModuleName[] = ['habits', 'settings'];

  const manifest: BackupManifest = {
    app: 'streakwise',
    formatVersion: CURRENT_BACKUP_FORMAT_VERSION,
    appVersion,
    schemaVersion: CURRENT_SCHEMA_VERSION,
    createdAt: getLocalIsoWithOffset(now),
    modules,
  };

  const habitsModule: HabitsModuleData = {
    habits: data.habits,
    habit_times: data.habit_times ?? [],
    goal_history: data.goal_history ?? [],
    frequency_history: data.frequency_history,
    check_ins: data.check_ins,
    pauses: data.pauses,
    badge_celebrations: data.badge_celebrations ?? [],
  };

  const settingsModule: SettingsModuleData = {
    settings: data.settings,
  };

  return zipSync(
    {
      'manifest.json': strToU8(JSON.stringify(manifest, null, 2)),
      'habits/data.json': strToU8(JSON.stringify(habitsModule, null, 2)),
      'settings/data.json': strToU8(JSON.stringify(settingsModule, null, 2)),
    },
    { level: 6 },
  );
}

function validateHabitsModuleRows(raw: unknown):
  | {
      ok: true;
      data: HabitsModuleData;
      habitIds: Set<string>;
    }
  | { ok: false; error: string } {
  if (!isObject(raw)) {
    return { ok: false, error: BACKUP_ERROR_CORRUPTED };
  }

  const {
    habits,
    check_ins,
    pauses,
    frequency_history,
    badge_celebrations,
    habit_times,
    goal_history,
  } = raw;

  if (
    !Array.isArray(habits) ||
    !Array.isArray(check_ins) ||
    !Array.isArray(pauses) ||
    !Array.isArray(frequency_history) ||
    (badge_celebrations !== undefined && !Array.isArray(badge_celebrations)) ||
    (habit_times !== undefined && !Array.isArray(habit_times)) ||
    (goal_history !== undefined && !Array.isArray(goal_history))
  ) {
    return { ok: false, error: BACKUP_ERROR_CORRUPTED };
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
      return { ok: false, error: BACKUP_ERROR_CORRUPTED };
    }
    if (
      row.check_mode !== undefined &&
      row.check_mode !== null &&
      (!isString(row.check_mode) ||
        !VALID_CHECK_MODES.has(row.check_mode as CheckMode))
    ) {
      return { ok: false, error: BACKUP_ERROR_CORRUPTED };
    }
    if (
      row.reminder_enabled !== undefined &&
      row.reminder_enabled !== null &&
      typeof row.reminder_enabled !== 'number' &&
      typeof row.reminder_enabled !== 'boolean'
    ) {
      return { ok: false, error: BACKUP_ERROR_CORRUPTED };
    }
    if (
      row.reminder_offset_min !== undefined &&
      row.reminder_offset_min !== null &&
      (typeof row.reminder_offset_min !== 'number' ||
        !Number.isFinite(row.reminder_offset_min) ||
        row.reminder_offset_min < 0)
    ) {
      return { ok: false, error: BACKUP_ERROR_CORRUPTED };
    }
    if (habitIds.has(row.id)) {
      return { ok: false, error: BACKUP_ERROR_CORRUPTED };
    }
    habitIds.add(row.id);
    const habitRow: HabitBackupRow = {
      id: row.id,
      name: row.name,
      icon: row.icon,
      color: row.color as HabitColorKey,
      description: row.description ?? null,
      start_date: row.start_date,
      reminder_time: row.reminder_time ?? null,
      created_at: row.created_at,
      archived_at: row.archived_at ?? null,
    };
    if (row.check_mode !== undefined && row.check_mode !== null) {
      habitRow.check_mode = row.check_mode as CheckMode;
    }
    if (row.reminder_enabled !== undefined && row.reminder_enabled !== null) {
      habitRow.reminder_enabled = Number(Boolean(row.reminder_enabled));
    }
    if (
      row.reminder_offset_min !== undefined &&
      row.reminder_offset_min !== null
    ) {
      habitRow.reminder_offset_min = Math.max(
        0,
        Math.round(row.reminder_offset_min),
      );
    }
    validHabits.push(habitRow);
  }

  const validCheckIns: CheckInBackupRow[] = [];
  const checkInKeys = new Set<string>();
  for (const row of check_ins) {
    if (
      !isObject(row) ||
      !isString(row.id) ||
      !row.id ||
      !isString(row.habit_id) ||
      !habitIds.has(row.habit_id) ||
      !isString(row.date) ||
      !isValidDateString(row.date)
    ) {
      return { ok: false, error: BACKUP_ERROR_CORRUPTED };
    }
    if (
      row.value !== undefined &&
      row.value !== null &&
      (typeof row.value !== 'number' ||
        !Number.isFinite(row.value) ||
        row.value <= 0)
    ) {
      return { ok: false, error: BACKUP_ERROR_CORRUPTED };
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
      return { ok: false, error: BACKUP_ERROR_CORRUPTED };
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
      return { ok: false, error: BACKUP_ERROR_CORRUPTED };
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

  const validHabitTimes: HabitTimeBackupRow[] = [];
  const timeKeys = new Set<string>();
  if (Array.isArray(habit_times)) {
    for (const row of habit_times) {
      if (
        !isObject(row) ||
        !isString(row.id) ||
        !row.id ||
        !isString(row.habit_id) ||
        !habitIds.has(row.habit_id) ||
        !isString(row.time) ||
        !VALID_TIME_REGEX.test(row.time.trim())
      ) {
        return { ok: false, error: BACKUP_ERROR_CORRUPTED };
      }
      const trimmedTime = row.time.trim();
      const pairKey = `${row.habit_id}:${trimmedTime}`;
      if (timeKeys.has(pairKey)) continue;
      timeKeys.add(pairKey);
      validHabitTimes.push({
        id: row.id,
        habit_id: row.habit_id,
        time: trimmedTime,
      });
    }
  }

  const validGoalHistory: GoalHistoryBackupRow[] = [];
  const goalKeys = new Set<string>();
  if (Array.isArray(goal_history)) {
    for (const row of goal_history) {
      if (
        !isObject(row) ||
        !isString(row.id) ||
        !row.id ||
        !isString(row.habit_id) ||
        !habitIds.has(row.habit_id) ||
        !isString(row.effective_from) ||
        !isValidDateString(row.effective_from) ||
        !isString(row.habit_type) ||
        !VALID_HABIT_TYPES.has(row.habit_type as HabitType) ||
        typeof row.target !== 'number' ||
        !Number.isFinite(row.target) ||
        row.target <= 0 ||
        !isNullableString(row.unit)
      ) {
        return { ok: false, error: BACKUP_ERROR_CORRUPTED };
      }
      const pairKey = `${row.habit_id}:${row.effective_from}`;
      if (goalKeys.has(pairKey)) continue;
      goalKeys.add(pairKey);
      validGoalHistory.push({
        id: row.id,
        habit_id: row.habit_id,
        effective_from: row.effective_from,
        habit_type: row.habit_type as HabitType,
        target: roundToTwoDecimals(row.target),
        unit: row.unit ?? null,
      });
    }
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
        return { ok: false, error: BACKUP_ERROR_CORRUPTED };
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
    data: {
      habits: validHabits,
      check_ins: validCheckIns,
      pauses: validPauses,
      frequency_history: validFreqs,
      badge_celebrations: validBadgeCelebrations,
      habit_times: validHabitTimes,
      goal_history: validGoalHistory,
    },
    habitIds,
  };
}

function validateSettingsArray(
  raw: unknown,
): { ok: true; settings: SettingBackupRow[] } | { ok: false; error: string } {
  if (!Array.isArray(raw)) {
    return { ok: false, error: BACKUP_ERROR_CORRUPTED };
  }
  const validSettings: SettingBackupRow[] = [];
  for (const row of raw) {
    if (!isObject(row) || !isString(row.key) || !isString(row.value)) {
      return { ok: false, error: BACKUP_ERROR_CORRUPTED };
    }
    validSettings.push({ key: row.key, value: row.value });
  }
  return { ok: true, settings: validSettings };
}

function makeSummary(data: BackupDatabaseTables): BackupValidationSummary {
  return {
    habitsCount: data.habits.length,
    checkInsCount: data.check_ins.length,
    pausesCount: data.pauses.length,
    frequencyHistoryCount: data.frequency_history.length,
    settingsCount: data.settings.length,
    badgeCelebrationsCount: (data.badge_celebrations ?? []).length,
    habitTimesCount: (data.habit_times ?? []).length,
    goalHistoryCount: (data.goal_history ?? []).length,
  };
}

/**
 * Validasi payload JSON cadangan lama (v1.0.0 / v1.1.0).
 */
export function validateBackupPayload(
  rawJson: string,
  lang: Lang = 'id',
): BackupValidationResult {
  const msg = t(lang).backup;
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawJson);
  } catch {
    return { ok: false, error: msg.errNotStreakwise };
  }

  if (!isObject(parsed) || parsed.app !== 'streakwise') {
    return { ok: false, error: msg.errNotStreakwise };
  }

  if (
    typeof parsed.schemaVersion !== 'number' ||
    !Number.isInteger(parsed.schemaVersion) ||
    parsed.schemaVersion < 1
  ) {
    return { ok: false, error: msg.errCorrupted };
  }

  if (parsed.schemaVersion > CURRENT_SCHEMA_VERSION) {
    return { ok: false, error: msg.errNewerVersion };
  }

  if (!isObject(parsed.data)) {
    return { ok: false, error: msg.errCorrupted };
  }

  const habitsResult = validateHabitsModuleRows(parsed.data);
  if (!habitsResult.ok) return { ok: false, error: msg.errCorrupted };

  const settingsResult = validateSettingsArray(parsed.data.settings);
  if (!settingsResult.ok) return { ok: false, error: msg.errCorrupted };

  const data: BackupDatabaseTables = {
    ...habitsResult.data,
    settings: settingsResult.settings,
  };

  return {
    ok: true,
    payload: {
      app: 'streakwise',
      source: 'legacy_json',
      schemaVersion: parsed.schemaVersion,
      formatVersion: 0,
      appVersion: isString(parsed.appVersion) ? parsed.appVersion : '1.0.0',
      exportedAt: isString(parsed.exportedAt)
        ? parsed.exportedAt
        : getLocalDateTimeString(),
      modules: ['habits', 'settings'],
      data,
    },
    summary: makeSummary(data),
  };
}

function isZipMagic(bytes: Uint8Array): boolean {
  return (
    bytes.length >= 4 &&
    bytes[0] === 0x50 &&
    bytes[1] === 0x4b &&
    ((bytes[2] === 0x03 && bytes[3] === 0x04) ||
      (bytes[2] === 0x05 && bytes[3] === 0x06) ||
      (bytes[2] === 0x07 && bytes[3] === 0x08))
  );
}

/**
 * Validasi arsip ZIP `.streakwise` (PRD 11.1 & 11.3).
 */
export function validateBackupArchive(
  bytes: Uint8Array,
  lang: Lang = 'id',
): BackupValidationResult {
  const msg = t(lang).backup;
  if (bytes.byteLength === 0) {
    return { ok: false, error: msg.errNotStreakwise };
  }
  if (bytes.byteLength > MAX_BACKUP_UNCOMPRESSED_BYTES) {
    return { ok: false, error: msg.errSizeLimit };
  }

  let totalUncompressed = 0;
  let files: Record<string, Uint8Array>;
  try {
    files = unzipSync(bytes, {
      filter: (entry) => {
        totalUncompressed += entry.originalSize || 0;
        if (totalUncompressed > MAX_BACKUP_UNCOMPRESSED_BYTES) {
          throw new Error('SIZE_LIMIT');
        }
        return true;
      },
    });
  } catch (err) {
    if (err instanceof Error && err.message === 'SIZE_LIMIT') {
      return { ok: false, error: msg.errContentSizeLimit };
    }
    return { ok: false, error: msg.errCorrupted };
  }

  let actualBytes = 0;
  for (const data of Object.values(files)) {
    actualBytes += data.byteLength;
    if (actualBytes > MAX_BACKUP_UNCOMPRESSED_BYTES) {
      return { ok: false, error: msg.errContentSizeLimit };
    }
  }

  const manifestBytes = files['manifest.json'];
  if (!manifestBytes) {
    return { ok: false, error: msg.errNotStreakwise };
  }

  let manifest: unknown;
  try {
    manifest = JSON.parse(strFromU8(manifestBytes));
  } catch {
    return { ok: false, error: msg.errCorrupted };
  }

  if (!isObject(manifest) || manifest.app !== 'streakwise') {
    return { ok: false, error: msg.errNotStreakwise };
  }

  if (
    typeof manifest.formatVersion !== 'number' ||
    !Number.isInteger(manifest.formatVersion) ||
    manifest.formatVersion < 1 ||
    typeof manifest.schemaVersion !== 'number' ||
    !Number.isInteger(manifest.schemaVersion) ||
    manifest.schemaVersion < 1 ||
    !Array.isArray(manifest.modules)
  ) {
    return { ok: false, error: msg.errCorrupted };
  }

  if (
    manifest.formatVersion > CURRENT_BACKUP_FORMAT_VERSION ||
    manifest.schemaVersion > CURRENT_SCHEMA_VERSION
  ) {
    return { ok: false, error: msg.errNewerVersion };
  }

  // Modul tak dikenal diabaikan; hanya modul yang ada di file yang akan ditimpa (PRD 11.1)
  const declaredKnownModules = manifest.modules
    .filter((m): m is string => isString(m) && KNOWN_MODULES.has(m)) as BackupModuleName[];
  const uniqueModules = Array.from(new Set<BackupModuleName>(declaredKnownModules));

  if (uniqueModules.length === 0) {
    return { ok: false, error: msg.errCorrupted };
  }

  const data: BackupDatabaseTables = {
    habits: [],
    habit_times: [],
    goal_history: [],
    frequency_history: [],
    check_ins: [],
    pauses: [],
    badge_celebrations: [],
    settings: [],
  };

  for (const mod of uniqueModules) {
    const modBytes = files[`${mod}/data.json`];
    if (!modBytes) {
      return { ok: false, error: msg.errCorrupted };
    }

    let parsedMod: unknown;
    try {
      parsedMod = JSON.parse(strFromU8(modBytes));
    } catch {
      return { ok: false, error: msg.errCorrupted };
    }

    if (mod === 'habits') {
      const result = validateHabitsModuleRows(parsedMod);
      if (!result.ok) return { ok: false, error: msg.errCorrupted };
      data.habits = result.data.habits;
      data.habit_times = result.data.habit_times;
      data.goal_history = result.data.goal_history;
      data.frequency_history = result.data.frequency_history;
      data.check_ins = result.data.check_ins;
      data.pauses = result.data.pauses;
      data.badge_celebrations = result.data.badge_celebrations;
    } else if (mod === 'settings') {
      if (!isObject(parsedMod)) {
        return { ok: false, error: msg.errCorrupted };
      }
      const result = validateSettingsArray(parsedMod.settings);
      if (!result.ok) return { ok: false, error: msg.errCorrupted };
      data.settings = result.settings;
    }
  }

  return {
    ok: true,
    payload: {
      app: 'streakwise',
      source: 'archive',
      formatVersion: manifest.formatVersion,
      schemaVersion: manifest.schemaVersion,
      appVersion: isString(manifest.appVersion) ? manifest.appVersion : '1.2.0',
      exportedAt: isString(manifest.createdAt)
        ? manifest.createdAt
        : getLocalDateTimeString(),
      modules: uniqueModules,
      data,
    },
    summary: makeSummary(data),
  };
}

/**
 * Mengenali dan memvalidasi file cadangan dari isinya (ZIP `.streakwise` atau JSON lama).
 */
export function validateBackupBytes(
  bytes: Uint8Array,
  lang: Lang = 'id',
): BackupValidationResult {
  const msg = t(lang).backup;
  if (bytes.byteLength === 0) {
    return { ok: false, error: msg.errNotStreakwise };
  }
  if (bytes.byteLength > MAX_BACKUP_UNCOMPRESSED_BYTES) {
    return { ok: false, error: msg.errSizeLimit };
  }
  if (isZipMagic(bytes)) {
    return validateBackupArchive(bytes, lang);
  }
  return validateBackupPayload(strFromU8(bytes), lang);
}

function uint8ToBase64(bytes: Uint8Array): string {
  const CHUNK_SIZE = 0x8000;
  let binary = '';
  for (let i = 0; i < bytes.length; i += CHUNK_SIZE) {
    const chunk = bytes.subarray(i, Math.min(i + CHUNK_SIZE, bytes.length));
    binary += String.fromCharCode(...chunk);
  }
  return btoa(binary);
}

export function preserveLanguageSetting(
  settings: readonly SettingBackupRow[],
  fallbackLang: Lang,
): SettingBackupRow[] {
  const existing = settings.find((s) => s.key === LANGUAGE_STORAGE_KEY);
  if (existing && parseLang(existing.value) !== null) {
    return [...settings];
  }
  const filtered = settings.filter((s) => s.key !== LANGUAGE_STORAGE_KEY);
  return [...filtered, { key: LANGUAGE_STORAGE_KEY, value: fallbackLang }];
}

export function isShareCanceledError(err: unknown): boolean {
  if (!err) return false;
  const msg = (
    err instanceof Error
      ? `${err.name} ${err.message}`
      : String(err)
  ).toLowerCase();
  return (
    msg.includes('cancel') ||
    msg.includes('dismiss') ||
    msg.includes('abort')
  );
}

/**
 * Mengekspor arsip `.streakwise`:
 * - Di Android/native: tulis base64 ke Directory.Cache via Filesystem lalu bagikan via Share.
 * - Di browser: unduh langsung sebagai file `.streakwise`.
 * Mengembalikan `{ fileName, canceled }`.
 */
export async function exportBackupFile(
  archiveBytes: Uint8Array,
  now: Date = new Date(),
  lang: Lang = 'id',
): Promise<{ fileName: string; canceled: boolean }> {
  const fileName = getBackupFileName(now);
  const msg = t(lang).backup;

  if (Capacitor.isNativePlatform()) {
    await Filesystem.writeFile({
      path: fileName,
      data: uint8ToBase64(archiveBytes),
      directory: Directory.Cache,
    });
    const { uri } = await Filesystem.getUri({
      directory: Directory.Cache,
      path: fileName,
    });
    try {
      await Share.share({
        title: msg.shareTitle,
        text: msg.shareText(fileName),
        url: uri,
        dialogTitle: msg.shareDialogTitle,
      });
      return { fileName, canceled: false };
    } catch (err) {
      if (isShareCanceledError(err)) {
        return { fileName, canceled: true };
      }
      throw err;
    }
  }

  const copied = new Uint8Array(archiveBytes);
  const blob = new Blob([copied], { type: 'application/zip' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
  return { fileName, canceled: false };
}
