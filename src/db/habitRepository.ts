import type { capSQLiteSet } from '@capacitor-community/sqlite';
import {
  normalizeDaysOfWeek,
  parseDaysOfWeek,
  resolveFrequencyUpdateAction,
  serializeDaysOfWeek,
} from '../services/habitForm';
import { buildClosePausePlan } from '../services/pauses';
import {
  buildSilentCelebrationRows,
  type BadgeCelebrationRow,
} from '../services/celebrations';
import type {
  BackupDatabaseTables,
  BadgeCelebrationBackupRow,
  CheckInBackupRow,
  FrequencyHistoryBackupRow,
  HabitBackupRow,
  PauseBackupRow,
  SettingBackupRow,
} from '../services/backup';
import type {
  FrequencyConfig,
  FrequencyHistoryEntry,
  FrequencyType,
  HabitColorKey,
  HabitFormInput,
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
  created_at: string;
  archived_at: string | null;
  total_repetitions?: number;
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

async function getCheckInsMap(
  habitIds: readonly string[],
): Promise<Map<string, string[]>> {
  const map = new Map<string, string[]>();
  if (habitIds.length === 0) return map;

  const db = await getDatabase();
  const placeholders = habitIds.map(() => '?').join(', ');
  const result = await db.query(
    `SELECT habit_id, date
     FROM check_ins
     WHERE habit_id IN (${placeholders})
     ORDER BY date ASC`,
    [...habitIds],
  );

  for (const raw of (result.values ?? []) as CheckInRow[]) {
    const list = map.get(raw.habit_id) ?? [];
    list.push(raw.date);
    map.set(raw.habit_id, list);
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
  const [freqMap, checkInsMap, pausesMap] = await Promise.all([
    getFrequencyHistoryMap(ids),
    getCheckInsMap(ids),
    getPausesMap(ids),
  ]);

  return rows.map((row) => {
    const history = freqMap.get(row.id) ?? [];
    const checkIns = checkInsMap.get(row.id) ?? [];
    const pauses = pausesMap.get(row.id) ?? [];
    const latest = history[history.length - 1];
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

    return {
      id: row.id,
      name: row.name,
      icon: row.icon,
      color: row.color,
      description: row.description,
      startDate: row.start_date,
      reminderTime: row.reminder_time,
      createdAt: row.created_at,
      archivedAt: row.archived_at,
      currentFrequency,
      frequencyHistory: history,
      checkIns,
      pauses,
      totalRepetitions: checkIns.length,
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
        `INSERT OR IGNORE INTO check_ins (id, habit_id, date)
         VALUES (?, ?, ?)`,
        [generateId('chk'), habitId, date],
      );
      isNowChecked = true;
    }

    await persistWebStore();
    return isNowChecked;
  },

  async createHabit(input: HabitFormInput): Promise<string> {
    const db = await getDatabase();
    const habitId = generateId('habit');
    const freqId = generateId('freq');
    const createdAt = getLocalDateTimeString();
    const description = input.description.trim() || null;
    const reminderTime = input.reminderTime.trim() || null;
    const freq = toFrequencyConfig(input);

    await db.run(
      `INSERT INTO habits (id, name, icon, color, description, start_date, reminder_time, created_at, archived_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, NULL)`,
      [
        habitId,
        input.name.trim(),
        input.icon,
        input.color,
        description,
        input.startDate,
        reminderTime,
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

    await persistWebStore();
    return habitId;
  },

  async updateHabit(id: string, input: HabitFormInput): Promise<void> {
    const db = await getDatabase();
    const today = getTodayLocalDate();
    const description = input.description.trim() || null;
    const reminderTime = input.reminderTime.trim() || null;
    const nextFreq = toFrequencyConfig(input);

    const existingResult = await db.query(
      'SELECT start_date FROM habits WHERE id = ?',
      [id],
    );
    const existingRow = existingResult.values?.[0] as
      | { start_date: string }
      | undefined;
    if (!existingRow) {
      throw new Error('Habit tidak ditemukan.');
    }

    await db.run(
      `UPDATE habits
       SET name = ?, icon = ?, color = ?, description = ?, start_date = ?, reminder_time = ?
       WHERE id = ?`,
      [
        input.name.trim(),
        input.icon,
        input.color,
        description,
        input.startDate,
        reminderTime,
        id,
      ],
    );

    const freqMap = await getFrequencyHistoryMap([id]);
    const history = freqMap.get(id) ?? [];

    // Jika start_date diubah, sesuaikan effective_from pada entri frekuensi pertama.
    if (history.length > 0 && existingRow.start_date !== input.startDate) {
      const earliest = history[0];
      await db.run(
        'UPDATE frequency_history SET effective_from = ? WHERE id = ?',
        [input.startDate, earliest.id],
      );
      earliest.effectiveFrom = input.startDate;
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
    ]);

    return {
      habits: (habitsRes.values ?? []) as HabitBackupRow[],
      check_ins: (checkInsRes.values ?? []) as CheckInBackupRow[],
      pauses: (pausesRes.values ?? []) as PauseBackupRow[],
      frequency_history: (freqsRes.values ?? []) as FrequencyHistoryBackupRow[],
      settings: (settingsRes.values ?? []) as SettingBackupRow[],
      badge_celebrations: (celebrationsRes.values ??
        []) as BadgeCelebrationBackupRow[],
    };
  },

  /**
   * Mengganti seluruh isi database dalam satu transaksi atomik (rollback bila gagal).
   */
  async replaceAllData(data: BackupDatabaseTables): Promise<void> {
    const db = await getDatabase();
    const statements: capSQLiteSet[] = [
      { statement: 'DELETE FROM badge_celebrations', values: [] },
      { statement: 'DELETE FROM check_ins', values: [] },
      { statement: 'DELETE FROM pauses', values: [] },
      { statement: 'DELETE FROM frequency_history', values: [] },
      { statement: 'DELETE FROM habits', values: [] },
      { statement: 'DELETE FROM settings', values: [] },
    ];

    for (const h of data.habits) {
      statements.push({
        statement: `INSERT INTO habits (id, name, icon, color, description, start_date, reminder_time, created_at, archived_at)
                    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        values: [
          h.id,
          h.name,
          h.icon,
          h.color,
          h.description,
          h.start_date,
          h.reminder_time,
          h.created_at,
          h.archived_at,
        ],
      });
    }

    for (const c of data.check_ins) {
      statements.push({
        statement: `INSERT INTO check_ins (id, habit_id, date) VALUES (?, ?, ?)`,
        values: [c.id, c.habit_id, c.date],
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

    for (const s of data.settings) {
      statements.push({
        statement: `INSERT INTO settings (key, value) VALUES (?, ?)`,
        values: [s.key, s.value],
      });
    }

    for (const bc of data.badge_celebrations ?? []) {
      statements.push({
        statement: `INSERT OR IGNORE INTO badge_celebrations (habit_id, badge_key, celebrated_at)
                    VALUES (?, ?, ?)`,
        values: [bc.habit_id, bc.badge_key, bc.celebrated_at],
      });
    }

    await db.executeSet(statements, true);
    await persistWebStore();
  },
};
