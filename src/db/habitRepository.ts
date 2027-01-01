import type { capSQLiteSet } from '@capacitor-community/sqlite';
import { readStoredLang, t } from '../i18n';
import {
  normalizeDaysOfWeek,
  normalizeHabitTimes,
  parseDaysOfWeek,
  resolveFrequencyUpdateAction,
  serializeDaysOfWeek,
  toGoalConfig,
} from '../services/habitForm';
import { buildClosePausePlan } from '../services/pauses';
import {
  buildSilentCelebrationRows,
  type BadgeCelebrationRow,
} from '../services/celebrations';
import {
  DEFAULT_GOAL_CONFIG,
  MAX_CHECK_IN_VALUE,
  getCompletedDates,
  getEffectiveGoalOnDate,
  resolveCheckInValueAfterGoalChange,
  resolveGoalUpdateAction,
  roundToTwoDecimals,
} from '../services/goals';
import { fillV3DefaultsForTables } from '../services/migrationDefaults';
import type {
  BackupDatabaseTables,
  BadgeCelebrationBackupRow,
  CheckInBackupRow,
  FrequencyHistoryBackupRow,
  GoalHistoryBackupRow,
  HabitBackupRow,
  HabitTimeBackupRow,
  PauseBackupRow,
  SettingBackupRow,
} from '../services/backup';
import type {
  CheckMode,
  FrequencyConfig,
  FrequencyHistoryEntry,
  FrequencyType,
  GoalConfig,
  GoalHistoryEntry,
  HabitColorKey,
  HabitFormInput,
  HabitTime,
  HabitType,
  HabitWithMeta,
  Pause,
  PauseType,
} from '../types/habit';
import { getLocalDateTimeString, getTodayLocalDate } from '../utils/date';
import { generateId, getDatabase, persistWebStore } from './sqlite';

interface HabitRow {
  id: string;
  name: string;
  icon: string;
  color: HabitColorKey;
  description: string | null;
  start_date: string;
  reminder_time: string | null;
  check_mode?: CheckMode | null;
  reminder_enabled?: number | null;
  reminder_offset_min?: number | null;
  created_at: string;
  archived_at: string | null;
  total_repetitions?: number;
}

interface GoalHistoryRow {
  id: string;
  habit_id: string;
  effective_from: string;
  habit_type: HabitType;
  target: number;
  unit: string | null;
}

interface HabitTimeRow {
  id: string;
  habit_id: string;
  time: string;
}

interface FrequencyHistoryRow {
  id: string;
  habit_id: string;
  effective_from: string;
  frequency_type: FrequencyType;
  days_of_week: string | null;
  times_per_week: number | null;
}

interface CheckInRow {
  habit_id: string;
  date: string;
  value?: number | null;
}

interface PauseRow {
  id: string;
  habit_id: string;
  type: PauseType;
  start_date: string;
  end_date: string | null;
}

function mapFrequencyRow(row: FrequencyHistoryRow): FrequencyHistoryEntry {
  return {
    id: row.id,
    habitId: row.habit_id,
    effectiveFrom: row.effective_from,
    frequencyType: row.frequency_type,
    daysOfWeek: parseDaysOfWeek(row.days_of_week),
    timesPerWeek: row.times_per_week ?? 0,
  };
}

function toFrequencyConfig(input: HabitFormInput): FrequencyConfig {
  return {
    frequencyType: input.frequencyType,
    daysOfWeek:
      input.frequencyType === 'specific_days'
        ? normalizeDaysOfWeek(input.daysOfWeek)
        : [],
    timesPerWeek:
      input.frequencyType === 'times_per_week' ? input.timesPerWeek : 0,
  };
}

async function getFrequencyHistoryMap(
  habitIds: readonly string[],
): Promise<Map<string, FrequencyHistoryEntry[]>> {
  const map = new Map<string, FrequencyHistoryEntry[]>();
  if (habitIds.length === 0) return map;

  const db = await getDatabase();
  const placeholders = habitIds.map(() => '?').join(', ');
  const result = await db.query(
    `SELECT id, habit_id, effective_from, frequency_type, days_of_week, times_per_week
     FROM frequency_history
     WHERE habit_id IN (${placeholders})
     ORDER BY effective_from ASC, id ASC`,
    [...habitIds],
  );

  for (const raw of (result.values ?? []) as FrequencyHistoryRow[]) {
    const entry = mapFrequencyRow(raw);
    const list = map.get(entry.habitId) ?? [];
    list.push(entry);
    map.set(entry.habitId, list);
  }

  return map;
}

async function getGoalHistoryMap(
  habitIds: readonly string[],
): Promise<Map<string, GoalHistoryEntry[]>> {
  const map = new Map<string, GoalHistoryEntry[]>();
  if (habitIds.length === 0) return map;

  const db = await getDatabase();
  const placeholders = habitIds.map(() => '?').join(', ');
  const result = await db.query(
    `SELECT id, habit_id, effective_from, habit_type, target, unit
     FROM goal_history
     WHERE habit_id IN (${placeholders})
     ORDER BY effective_from ASC, id ASC`,
    [...habitIds],
  );

  for (const raw of (result.values ?? []) as GoalHistoryRow[]) {
    const entry: GoalHistoryEntry = {
      id: raw.id,
      habitId: raw.habit_id,
      effectiveFrom: raw.effective_from,
      habitType: raw.habit_type,
      target: roundToTwoDecimals(Number(raw.target ?? 1)),
      unit: raw.unit ?? null,
    };
    const list = map.get(entry.habitId) ?? [];
    list.push(entry);
    map.set(entry.habitId, list);
  }

  return map;
}

async function getHabitTimesMap(
  habitIds: readonly string[],
): Promise<Map<string, HabitTime[]>> {
  const map = new Map<string, HabitTime[]>();
  if (habitIds.length === 0) return map;

  const db = await getDatabase();
  const placeholders = habitIds.map(() => '?').join(', ');
  const result = await db.query(
    `SELECT id, habit_id, time
     FROM habit_times
     WHERE habit_id IN (${placeholders})
     ORDER BY time ASC, id ASC`,
    [...habitIds],
  );

  for (const raw of (result.values ?? []) as HabitTimeRow[]) {
    const entry: HabitTime = {
      id: raw.id,
      habitId: raw.habit_id,
      time: raw.time,
    };
    const list = map.get(entry.habitId) ?? [];
    list.push(entry);
    map.set(entry.habitId, list);
  }

  return map;
}

async function getCheckInValuesMap(
  habitIds: readonly string[],
): Promise<Map<string, Record<string, number>>> {
  const map = new Map<string, Record<string, number>>();
  if (habitIds.length === 0) return map;

  const db = await getDatabase();
  const placeholders = habitIds.map(() => '?').join(', ');
  const result = await db.query(
    `SELECT habit_id, date, value
     FROM check_ins
     WHERE habit_id IN (${placeholders})
     ORDER BY date ASC`,
    [...habitIds],
  );

  for (const raw of (result.values ?? []) as CheckInRow[]) {
    const val =
      typeof raw.value === 'number' && Number.isFinite(raw.value)
        ? roundToTwoDecimals(raw.value)
        : 1;
    if (val <= 0) continue;
    const record = map.get(raw.habit_id) ?? {};
    record[raw.date] = val;
    map.set(raw.habit_id, record);
  }

  return map;
}

async function getPausesMap(
  habitIds: readonly string[],
): Promise<Map<string, Pause[]>> {
  const map = new Map<string, Pause[]>();
  if (habitIds.length === 0) return map;

  const db = await getDatabase();
  const placeholders = habitIds.map(() => '?').join(', ');
  const result = await db.query(
    `SELECT id, habit_id, type, start_date, end_date
     FROM pauses
     WHERE habit_id IN (${placeholders})
     ORDER BY start_date ASC, id ASC`,
    [...habitIds],
  );

  for (const raw of (result.values ?? []) as PauseRow[]) {
    const pause: Pause = {
      id: raw.id,
      habitId: raw.habit_id,
      type: raw.type,
      startDate: raw.start_date,
      endDate: raw.end_date,
    };
    const list = map.get(pause.habitId) ?? [];
    list.push(pause);
    map.set(pause.habitId, list);
  }

  return map;
}

async function hydrateHabits(rows: HabitRow[]): Promise<HabitWithMeta[]> {
  const ids = rows.map((r) => r.id);
  const [freqMap, goalMap, timesMap, checkInValuesMap, pausesMap] =
    await Promise.all([
      getFrequencyHistoryMap(ids),
      getGoalHistoryMap(ids),
      getHabitTimesMap(ids),
      getCheckInValuesMap(ids),
      getPausesMap(ids),
    ]);

  return rows.map((row) => {
    const history = freqMap.get(row.id) ?? [];
    const goalHistory = goalMap.get(row.id) ?? [];
    const habitTimes = timesMap.get(row.id) ?? [];
    const checkInValues = checkInValuesMap.get(row.id) ?? {};
    const completedDates = getCompletedDates(goalHistory, checkInValues);
    const pauses = pausesMap.get(row.id) ?? [];
    const latest = history[history.length - 1];
    const latestGoal = goalHistory[goalHistory.length - 1];
    const currentFrequency: FrequencyConfig = latest
      ? {
          frequencyType: latest.frequencyType,
          daysOfWeek: latest.daysOfWeek,
          timesPerWeek: latest.timesPerWeek,
        }
      : {
          frequencyType: 'daily',
          daysOfWeek: [],
          timesPerWeek: 0,
        };
    const currentGoal: GoalConfig = latestGoal
      ? {
          habitType: latestGoal.habitType,
          target: latestGoal.target,
          unit: latestGoal.unit,
        }
      : DEFAULT_GOAL_CONFIG;

    return {
      id: row.id,
      name: row.name,
      icon: row.icon,
      color: row.color,
      description: row.description,
      startDate: row.start_date,
      reminderTime: row.reminder_time,
      checkMode: row.check_mode === 'total' ? 'total' : 'add_one',
      reminderEnabled: Boolean(row.reminder_enabled),
      reminderOffsetMin: Number(row.reminder_offset_min ?? 0),
      createdAt: row.created_at,
      archivedAt: row.archived_at,
      currentGoal,
      goalHistory,
      habitTimes,
      currentFrequency,
      frequencyHistory: history,
      checkIns: completedDates,
      checkInValues,
      pauses,
      totalRepetitions: completedDates.length,
    };
  });
}

export const habitRepository = {
  async getActiveHabits(): Promise<HabitWithMeta[]> {
    const db = await getDatabase();
    const result = await db.query(
      `SELECT h.*
       FROM habits h
       WHERE h.archived_at IS NULL
       ORDER BY h.created_at ASC, h.id ASC`,
    );

    return hydrateHabits((result.values ?? []) as HabitRow[]);
  },

  async getArchivedHabits(): Promise<HabitWithMeta[]> {
    const db = await getDatabase();
    const result = await db.query(
      `SELECT h.*
       FROM habits h
       WHERE h.archived_at IS NOT NULL
       ORDER BY h.archived_at DESC, h.id ASC`,
    );

    return hydrateHabits((result.values ?? []) as HabitRow[]);
  },

  async snoozeHabit(
    habitId: string,
    startDate: string,
    endDate: string,
  ): Promise<void> {
    const db = await getDatabase();
    const existing = await db.query(
      `SELECT id, start_date
       FROM pauses
       WHERE habit_id = ? AND type = 'snooze' AND start_date <= ? AND (end_date IS NULL OR end_date >= ?)`,
      [habitId, endDate, startDate],
    );

    const rows = (existing.values ?? []) as { id: string; start_date: string }[];
    for (const row of rows) {
      const plan = buildClosePausePlan(
        { id: row.id, startDate: row.start_date },
        startDate,
      );
      if (plan.action === 'delete') {
        await db.run('DELETE FROM pauses WHERE id = ?', [plan.pauseId]);
      } else {
        await db.run('UPDATE pauses SET end_date = ? WHERE id = ?', [
          plan.endDate,
          plan.pauseId,
        ]);
      }
    }

    await db.run(
      `INSERT INTO pauses (id, habit_id, type, start_date, end_date)
       VALUES (?, ?, 'snooze', ?, ?)`,
      [generateId('pause'), habitId, startDate, endDate],
    );
    await persistWebStore();
  },

  async endSnooze(habitId: string, today: string): Promise<void> {
    const db = await getDatabase();
    const result = await db.query(
      `SELECT id, start_date
       FROM pauses
       WHERE habit_id = ? AND type = 'snooze' AND start_date <= ? AND (end_date IS NULL OR end_date >= ?)`,
      [habitId, today, today],
    );

    for (const row of (result.values ?? []) as { id: string; start_date: string }[]) {
      const plan = buildClosePausePlan(
        { id: row.id, startDate: row.start_date },
        today,
      );
      if (plan.action === 'delete') {
        await db.run('DELETE FROM pauses WHERE id = ?', [plan.pauseId]);
      } else {
        await db.run('UPDATE pauses SET end_date = ? WHERE id = ?', [
          plan.endDate,
          plan.pauseId,
        ]);
      }
    }

    await persistWebStore();
  },

  async archiveHabit(habitId: string, today: string): Promise<void> {
    const db = await getDatabase();
    const archivedAt = getLocalDateTimeString();

    await db.run('UPDATE habits SET archived_at = ? WHERE id = ?', [
      archivedAt,
      habitId,
    ]);

    const openArchive = await db.query(
      `SELECT id FROM pauses WHERE habit_id = ? AND type = 'archive' AND end_date IS NULL`,
      [habitId],
    );
    if ((openArchive.values ?? []).length === 0) {
      await db.run(
        `INSERT INTO pauses (id, habit_id, type, start_date, end_date)
         VALUES (?, ?, 'archive', ?, NULL)`,
        [generateId('pause'), habitId, today],
      );
    }

    await persistWebStore();
  },

  async restoreHabit(habitId: string, today: string): Promise<void> {
    const db = await getDatabase();

    await db.run('UPDATE habits SET archived_at = NULL WHERE id = ?', [habitId]);

    const openArchives = await db.query(
      `SELECT id, start_date FROM pauses WHERE habit_id = ? AND type = 'archive' AND end_date IS NULL`,
      [habitId],
    );
    for (const row of (openArchives.values ?? []) as {
      id: string;
      start_date: string;
    }[]) {
      const plan = buildClosePausePlan(
        { id: row.id, startDate: row.start_date },
        today,
      );
      if (plan.action === 'delete') {
        await db.run('DELETE FROM pauses WHERE id = ?', [plan.pauseId]);
      } else {
        await db.run('UPDATE pauses SET end_date = ? WHERE id = ?', [
          plan.endDate,
          plan.pauseId,
        ]);
      }
    }

    await persistWebStore();
  },

  async deleteHabit(habitId: string): Promise<void> {
    const db = await getDatabase();
    await db.run('DELETE FROM badge_celebrations WHERE habit_id = ?', [habitId]);
    await db.run('DELETE FROM check_ins WHERE habit_id = ?', [habitId]);
    await db.run('DELETE FROM pauses WHERE habit_id = ?', [habitId]);
    await db.run('DELETE FROM frequency_history WHERE habit_id = ?', [habitId]);
    await db.run('DELETE FROM goal_history WHERE habit_id = ?', [habitId]);
    await db.run('DELETE FROM habit_times WHERE habit_id = ?', [habitId]);
    await db.run('DELETE FROM habits WHERE id = ?', [habitId]);
    await persistWebStore();
  },

  async getCelebratedBadgeKeys(habitId: string): Promise<Set<string>> {
    const db = await getDatabase();
    const result = await db.query(
      'SELECT badge_key FROM badge_celebrations WHERE habit_id = ?',
      [habitId],
    );
    const keys = new Set<string>();
    for (const row of (result.values ?? []) as { badge_key: string }[]) {
      keys.add(row.badge_key);
    }
    return keys;
  },

  async recordBadgeCelebrations(rows: readonly BadgeCelebrationRow[]): Promise<void> {
    if (rows.length === 0) return;
    const db = await getDatabase();
    const statements: capSQLiteSet[] = rows.map((row) => ({
      statement: `INSERT OR IGNORE INTO badge_celebrations (habit_id, badge_key, celebrated_at)
                  VALUES (?, ?, ?)`,
      values: [row.habit_id, row.badge_key, row.celebrated_at],
    }));
    await db.executeSet(statements, true);
    await persistWebStore();
  },

  async recordAllAchievedBadgesSilently(today: string): Promise<void> {
    const db = await getDatabase();
    const result = await db.query('SELECT * FROM habits');
    const allHabits = await hydrateHabits((result.values ?? []) as HabitRow[]);
    const rows = buildSilentCelebrationRows(
      allHabits,
      today,
      getLocalDateTimeString(),
    );
    if (rows.length > 0) {
      await habitRepository.recordBadgeCelebrations(rows);
    }
  },

  /**
   * Backfill satu kali selama loading screen setelah migrasi ke skema v2 (PRD 13.1).
   * Mencatat semua badge lama yang sudah diraih tanpa perayaan dalam satu transaksi.
   */
  async ensureBadgeCelebrationsSeeded(today: string): Promise<void> {
    const seeded = await habitRepository.getSetting('badge_celebrations_seeded_v2');
    if (seeded === '1') return;

    const db = await getDatabase();
    const result = await db.query('SELECT * FROM habits');
    const allHabits = await hydrateHabits((result.values ?? []) as HabitRow[]);
    const rows = buildSilentCelebrationRows(
      allHabits,
      today,
      getLocalDateTimeString(),
    );

    const statements: capSQLiteSet[] = rows.map((row) => ({
      statement: `INSERT OR IGNORE INTO badge_celebrations (habit_id, badge_key, celebrated_at)
                  VALUES (?, ?, ?)`,
      values: [row.habit_id, row.badge_key, row.celebrated_at],
    }));
    statements.push({
      statement: `INSERT INTO settings (key, value) VALUES (?, ?)
                  ON CONFLICT(key) DO UPDATE SET value = excluded.value`,
      values: ['badge_celebrations_seeded_v2', '1'],
    });

    await db.executeSet(statements, true);
    await persistWebStore();
  },

  /**
   * Toggle check-in untuk (habitId, date). Maksimal 1 check per hari (UNIQUE constraint).
   * Mengembalikan true jika sekarang tercentang, false jika dibatalkan.
   */
  async toggleCheckIn(habitId: string, date: string): Promise<boolean> {
    const db = await getDatabase();
    const existing = await db.query(
      'SELECT id FROM check_ins WHERE habit_id = ? AND date = ?',
      [habitId, date],
    );

    let isNowChecked: boolean;
    if ((existing.values ?? []).length > 0) {
      await db.run('DELETE FROM check_ins WHERE habit_id = ? AND date = ?', [
        habitId,
        date,
      ]);
      isNowChecked = false;
    } else {
      await db.run(
        `INSERT OR IGNORE INTO check_ins (id, habit_id, date, value)
         VALUES (?, ?, ?, ?)`,
        [generateId('chk'), habitId, date, 1],
      );
      isNowChecked = true;
    }

    await persistWebStore();
    return isNowChecked;
  },

  /**
   * Mengganti nilai check-in pada (habitId, date). Nilai <= 0 menghapus baris check_ins.
   */
  async setCheckInValue(
    habitId: string,
    date: string,
    rawValue: number,
  ): Promise<number> {
    const db = await getDatabase();
    const clamped = roundToTwoDecimals(
      Math.min(MAX_CHECK_IN_VALUE, Math.max(0, rawValue)),
    );

    if (clamped <= 0) {
      await db.run('DELETE FROM check_ins WHERE habit_id = ? AND date = ?', [
        habitId,
        date,
      ]);
    } else {
      await db.run(
        `INSERT INTO check_ins (id, habit_id, date, value)
         VALUES (?, ?, ?, ?)
         ON CONFLICT(habit_id, date) DO UPDATE SET value = excluded.value`,
        [generateId('chk'), habitId, date, clamped],
      );
    }

    await persistWebStore();
    return clamped;
  },

  /**
   * Menambah/mengurangi nilai check-in secara atomik untuk ketukan cepat (PRD 4.6a).
   * Nilai selalu dibatasi [0, MAX_CHECK_IN_VALUE] dan dihapus saat <= 0.
   */
  async adjustCheckInValue(
    habitId: string,
    date: string,
    delta: number,
  ): Promise<number> {
    const db = await getDatabase();
    const safeDelta = roundToTwoDecimals(delta);
    let nextValue = 0;

    if (safeDelta > 0) {
      const insertVal = Math.min(MAX_CHECK_IN_VALUE, safeDelta);
      await db.run(
        `INSERT INTO check_ins (id, habit_id, date, value)
         VALUES (?, ?, ?, ?)
         ON CONFLICT(habit_id, date)
         DO UPDATE SET value = ROUND(MIN(?, value + ?), 2)`,
        [
          generateId('chk'),
          habitId,
          date,
          insertVal,
          MAX_CHECK_IN_VALUE,
          safeDelta,
        ],
      );
      const res = await db.query(
        'SELECT value FROM check_ins WHERE habit_id = ? AND date = ?',
        [habitId, date],
      );
      const row = res.values?.[0] as { value?: number } | undefined;
      nextValue = row ? roundToTwoDecimals(Number(row.value ?? 0)) : 0;
    } else if (safeDelta < 0) {
      const res = await db.query(
        'SELECT value FROM check_ins WHERE habit_id = ? AND date = ?',
        [habitId, date],
      );
      const row = res.values?.[0] as { value?: number } | undefined;
      const current = row ? roundToTwoDecimals(Number(row.value ?? 0)) : 0;
      nextValue = roundToTwoDecimals(Math.max(0, current + safeDelta));
      if (nextValue <= 0) {
        await db.run('DELETE FROM check_ins WHERE habit_id = ? AND date = ?', [
          habitId,
          date,
        ]);
        nextValue = 0;
      } else {
        await db.run(
          'UPDATE check_ins SET value = ? WHERE habit_id = ? AND date = ?',
          [nextValue, habitId, date],
        );
      }
    } else {
      const res = await db.query(
        'SELECT value FROM check_ins WHERE habit_id = ? AND date = ?',
        [habitId, date],
      );
      const row = res.values?.[0] as { value?: number } | undefined;
      nextValue = row ? roundToTwoDecimals(Number(row.value ?? 0)) : 0;
    }

    await persistWebStore();
    return nextValue;
  },

  async createHabit(input: HabitFormInput): Promise<string> {
    const db = await getDatabase();
    const habitId = generateId('habit');
    const freqId = generateId('freq');
    const createdAt = getLocalDateTimeString();
    const description = input.description.trim() || null;
    const reminderTime = null;
    const freq = toFrequencyConfig(input);
    const goal = toGoalConfig(input);
    const habitTimes = normalizeHabitTimes(input.habitTimes);
    const timesToSave = habitTimes.length > 0 ? habitTimes : ['09:00'];
    const reminderEnabledInt = input.reminderEnabled ? 1 : 0;
    const reminderOffsetMin = Math.max(0, Math.round(input.reminderOffsetMin || 0));

    await db.run(
      `INSERT INTO habits (id, name, icon, color, description, start_date, reminder_time, check_mode, reminder_enabled, reminder_offset_min, created_at, archived_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NULL)`,
      [
        habitId,
        input.name.trim(),
        input.icon,
        input.color,
        description,
        input.startDate,
        reminderTime,
        input.checkMode,
        reminderEnabledInt,
        reminderOffsetMin,
        createdAt,
      ],
    );

    await db.run(
      `INSERT INTO frequency_history (id, habit_id, effective_from, frequency_type, days_of_week, times_per_week)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [
        freqId,
        habitId,
        input.startDate,
        freq.frequencyType,
        freq.frequencyType === 'specific_days'
          ? serializeDaysOfWeek(freq.daysOfWeek)
          : null,
        freq.frequencyType === 'times_per_week' ? freq.timesPerWeek : null,
      ],
    );

    await db.run(
      `INSERT INTO goal_history (id, habit_id, effective_from, habit_type, target, unit)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [
        generateId('goal'),
        habitId,
        input.startDate,
        goal.habitType,
        goal.target,
        goal.unit,
      ],
    );

    for (const time of timesToSave) {
      await db.run(
        `INSERT OR IGNORE INTO habit_times (id, habit_id, time)
         VALUES (?, ?, ?)`,
        [generateId('time'), habitId, time],
      );
    }

    await persistWebStore();
    return habitId;
  },

  async updateHabit(id: string, input: HabitFormInput): Promise<void> {
    const db = await getDatabase();
    const today = getTodayLocalDate();
    const description = input.description.trim() || null;
    const nextFreq = toFrequencyConfig(input);
    const nextGoal = toGoalConfig(input);

    const existingResult = await db.query(
      'SELECT start_date FROM habits WHERE id = ?',
      [id],
    );
    const existingRow = existingResult.values?.[0] as
      | { start_date: string }
      | undefined;
    if (!existingRow) {
      throw new Error(t(readStoredLang() ?? 'id').errors.habitNotFound);
    }

    const [freqMap, goalMap, todayCheckRes] = await Promise.all([
      getFrequencyHistoryMap([id]),
      getGoalHistoryMap([id]),
      db.query('SELECT value FROM check_ins WHERE habit_id = ? AND date = ?', [
        id,
        today,
      ]),
    ]);
    const history = freqMap.get(id) ?? [];
    const goalHistory = goalMap.get(id) ?? [];
    const prevGoal = getEffectiveGoalOnDate(goalHistory, today);
    const todayCheckRow = todayCheckRes.values?.[0] as
      | { value?: number | null }
      | undefined;
    const currentTodayValue = todayCheckRow
      ? roundToTwoDecimals(Number(todayCheckRow.value ?? 1))
      : 0;

    const reminderEnabledInt = input.reminderEnabled ? 1 : 0;
    const reminderOffsetMin = Math.max(0, Math.round(input.reminderOffsetMin || 0));
    const normalizedTimes = normalizeHabitTimes(input.habitTimes);
    const timesToSave = normalizedTimes.length > 0 ? normalizedTimes : ['09:00'];

    await db.run(
      `UPDATE habits
       SET name = ?, icon = ?, color = ?, description = ?, start_date = ?, check_mode = ?, reminder_enabled = ?, reminder_offset_min = ?
       WHERE id = ?`,
      [
        input.name.trim(),
        input.icon,
        input.color,
        description,
        input.startDate,
        input.checkMode,
        reminderEnabledInt,
        reminderOffsetMin,
        id,
      ],
    );

    await db.run('DELETE FROM habit_times WHERE habit_id = ?', [id]);
    for (const time of timesToSave) {
      await db.run(
        `INSERT OR IGNORE INTO habit_times (id, habit_id, time)
         VALUES (?, ?, ?)`,
        [generateId('time'), id, time],
      );
    }

    // Jika start_date diubah, sesuaikan effective_from pada entri frekuensi dan target pertama.
    if (existingRow.start_date !== input.startDate) {
      if (history.length > 0) {
        const earliest = history[0];
        await db.run(
          'UPDATE frequency_history SET effective_from = ? WHERE id = ?',
          [input.startDate, earliest.id],
        );
        earliest.effectiveFrom = input.startDate;
      }
      if (goalHistory.length > 0) {
        const earliestGoal = goalHistory[0];
        await db.run(
          'UPDATE goal_history SET effective_from = ? WHERE id = ?',
          [input.startDate, earliestGoal.id],
        );
        earliestGoal.effectiveFrom = input.startDate;
      }
    }

    const goalAction = resolveGoalUpdateAction(goalHistory, nextGoal, today);
    if (goalAction.type === 'update') {
      await db.run(
        `UPDATE goal_history
         SET habit_type = ?, target = ?, unit = ?
         WHERE id = ?`,
        [nextGoal.habitType, nextGoal.target, nextGoal.unit, goalAction.entryId],
      );
    } else if (goalAction.type === 'insert') {
      await db.run(
        `INSERT INTO goal_history (id, habit_id, effective_from, habit_type, target, unit)
         VALUES (?, ?, ?, ?, ?, ?)`,
        [
          generateId('goal'),
          id,
          goalAction.effectiveFrom,
          nextGoal.habitType,
          nextGoal.target,
          nextGoal.unit,
        ],
      );
    }

    // Sesuaikan nilai check-in HARI INI sesuai tabel PRD 6.3 (hari lampau tidak berubah).
    const todayResolution = resolveCheckInValueAfterGoalChange({
      prevGoal,
      nextGoal,
      currentValue: currentTodayValue,
    });
    if (
      todayResolution.changeKind !== 'none' &&
      todayResolution.changeKind !== 'target_only'
    ) {
      if (todayResolution.nextValue === null) {
        await db.run('DELETE FROM check_ins WHERE habit_id = ? AND date = ?', [
          id,
          today,
        ]);
      } else {
        await db.run(
          `INSERT INTO check_ins (id, habit_id, date, value)
           VALUES (?, ?, ?, ?)
           ON CONFLICT(habit_id, date) DO UPDATE SET value = excluded.value`,
          [generateId('chk'), id, today, todayResolution.nextValue],
        );
      }
    }

    const action = resolveFrequencyUpdateAction(history, nextFreq, today);
    const daysSerialized =
      nextFreq.frequencyType === 'specific_days'
        ? serializeDaysOfWeek(nextFreq.daysOfWeek)
        : null;
    const timesValue =
      nextFreq.frequencyType === 'times_per_week'
        ? nextFreq.timesPerWeek
        : null;

    if (action.type === 'update') {
      await db.run(
        `UPDATE frequency_history
         SET frequency_type = ?, days_of_week = ?, times_per_week = ?
         WHERE id = ?`,
        [nextFreq.frequencyType, daysSerialized, timesValue, action.entryId],
      );
    } else if (action.type === 'insert') {
      await db.run(
        `INSERT INTO frequency_history (id, habit_id, effective_from, frequency_type, days_of_week, times_per_week)
         VALUES (?, ?, ?, ?, ?, ?)`,
        [
          generateId('freq'),
          id,
          action.effectiveFrom,
          nextFreq.frequencyType,
          daysSerialized,
          timesValue,
        ],
      );
    }

    await persistWebStore();
  },

  async getSetting(key: string): Promise<string | null> {
    const db = await getDatabase();
    const result = await db.query('SELECT value FROM settings WHERE key = ?', [
      key,
    ]);
    const row = result.values?.[0] as { value?: string } | undefined;
    return row?.value ?? null;
  },

  async setSetting(key: string, value: string): Promise<void> {
    const db = await getDatabase();
    await db.run(
      `INSERT INTO settings (key, value) VALUES (?, ?)
       ON CONFLICT(key) DO UPDATE SET value = excluded.value`,
      [key, value],
    );
    await persistWebStore();
  },

  async exportAllData(): Promise<BackupDatabaseTables> {
    const db = await getDatabase();
    const [
      habitsRes,
      checkInsRes,
      pausesRes,
      freqsRes,
      settingsRes,
      celebrationsRes,
      habitTimesRes,
      goalHistoryRes,
    ] = await Promise.all([
      db.query('SELECT * FROM habits ORDER BY created_at ASC, id ASC'),
      db.query('SELECT * FROM check_ins ORDER BY date ASC, id ASC'),
      db.query('SELECT * FROM pauses ORDER BY start_date ASC, id ASC'),
      db.query(
        'SELECT * FROM frequency_history ORDER BY effective_from ASC, id ASC',
      ),
      db.query('SELECT * FROM settings ORDER BY key ASC'),
      db.query(
        'SELECT * FROM badge_celebrations ORDER BY celebrated_at ASC, habit_id ASC, badge_key ASC',
      ),
      db.query('SELECT * FROM habit_times ORDER BY time ASC, id ASC'),
      db.query('SELECT * FROM goal_history ORDER BY effective_from ASC, id ASC'),
    ]);

    return {
      habits: (habitsRes.values ?? []) as HabitBackupRow[],
      check_ins: (checkInsRes.values ?? []) as CheckInBackupRow[],
      pauses: (pausesRes.values ?? []) as PauseBackupRow[],
      frequency_history: (freqsRes.values ?? []) as FrequencyHistoryBackupRow[],
      settings: (settingsRes.values ?? []) as SettingBackupRow[],
      badge_celebrations: (celebrationsRes.values ??
        []) as BadgeCelebrationBackupRow[],
      habit_times: (habitTimesRes.values ?? []) as HabitTimeBackupRow[],
      goal_history: (goalHistoryRes.values ?? []) as GoalHistoryBackupRow[],
    };
  },

  /**
   * Mengganti isi database untuk modul yang ada dalam satu transaksi atomik (rollback bila gagal).
   * Jika `modules` tidak diisi, seluruh modul (`habits` dan `settings`) diganti.
   */
  async replaceAllData(
    data: BackupDatabaseTables,
    modules: readonly ('habits' | 'settings')[] = ['habits', 'settings'],
  ): Promise<void> {
    const db = await getDatabase();
    const includeHabits = modules.includes('habits');
    const includeSettings = modules.includes('settings');
    const statements: capSQLiteSet[] = [];

    if (includeHabits) {
      const normalized = fillV3DefaultsForTables(
        {
          habits: data.habits,
          check_ins: data.check_ins,
          goal_history: data.goal_history,
          habit_times: data.habit_times,
        },
        generateId,
      );

      statements.push(
        { statement: 'DELETE FROM badge_celebrations', values: [] },
        { statement: 'DELETE FROM check_ins', values: [] },
        { statement: 'DELETE FROM pauses', values: [] },
        { statement: 'DELETE FROM frequency_history', values: [] },
        { statement: 'DELETE FROM goal_history', values: [] },
        { statement: 'DELETE FROM habit_times', values: [] },
        { statement: 'DELETE FROM habits', values: [] },
      );

      for (const h of normalized.habits) {
        statements.push({
          statement: `INSERT INTO habits (id, name, icon, color, description, start_date, reminder_time, check_mode, reminder_enabled, reminder_offset_min, created_at, archived_at)
                      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          values: [
            h.id,
            h.name,
            h.icon,
            h.color,
            h.description,
            h.start_date,
            h.reminder_time,
            h.check_mode,
            h.reminder_enabled,
            h.reminder_offset_min,
            h.created_at,
            h.archived_at,
          ],
        });
      }

      for (const c of normalized.check_ins) {
        statements.push({
          statement: `INSERT INTO check_ins (id, habit_id, date, value) VALUES (?, ?, ?, ?)`,
          values: [c.id, c.habit_id, c.date, c.value],
        });
      }

      for (const g of normalized.goal_history) {
        statements.push({
          statement: `INSERT INTO goal_history (id, habit_id, effective_from, habit_type, target, unit)
                      VALUES (?, ?, ?, ?, ?, ?)`,
          values: [
            g.id,
            g.habit_id,
            g.effective_from,
            g.habit_type,
            g.target,
            g.unit,
          ],
        });
      }

      for (const t of normalized.habit_times) {
        statements.push({
          statement: `INSERT INTO habit_times (id, habit_id, time) VALUES (?, ?, ?)`,
          values: [t.id, t.habit_id, t.time],
        });
      }

      for (const p of data.pauses) {
        statements.push({
          statement: `INSERT INTO pauses (id, habit_id, type, start_date, end_date) VALUES (?, ?, ?, ?, ?)`,
          values: [p.id, p.habit_id, p.type, p.start_date, p.end_date],
        });
      }

      for (const f of data.frequency_history) {
        statements.push({
          statement: `INSERT INTO frequency_history (id, habit_id, effective_from, frequency_type, days_of_week, times_per_week)
                      VALUES (?, ?, ?, ?, ?, ?)`,
          values: [
            f.id,
            f.habit_id,
            f.effective_from,
            f.frequency_type,
            f.days_of_week,
            f.times_per_week,
          ],
        });
      }

      for (const bc of data.badge_celebrations ?? []) {
        statements.push({
          statement: `INSERT OR IGNORE INTO badge_celebrations (habit_id, badge_key, celebrated_at)
                      VALUES (?, ?, ?)`,
          values: [bc.habit_id, bc.badge_key, bc.celebrated_at],
        });
      }
    }

    if (includeSettings) {
      statements.push({ statement: 'DELETE FROM settings', values: [] });
      for (const s of data.settings) {
        statements.push({
          statement: `INSERT INTO settings (key, value) VALUES (?, ?)`,
          values: [s.key, s.value],
        });
      }
    }

    if (statements.length === 0) return;

    await db.executeSet(statements, true);
    await persistWebStore();
  },
};
