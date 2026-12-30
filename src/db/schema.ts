import { buildDefaultV3PlanForHabit } from '../services/migrationDefaults';

export const DATABASE_NAME = 'streakwise';
export const CURRENT_SCHEMA_VERSION = 3;

export interface MigrationDbAdapter {
  query: (
    sql: string,
    values?: unknown[],
  ) => Promise<Record<string, unknown>[]>;
  run: (sql: string, values?: unknown[]) => Promise<void>;
}

export interface SchemaMigration {
  version: number;
  statements: string;
  migrateData?: (
    db: MigrationDbAdapter,
    makeId: (prefix: string) => string,
  ) => Promise<void>;
}

/**
 * Daftar migrasi skema berurutan berdasarkan nomor versi.
 * Acuan: PRD v1.2.0 bagian 14 (Model Data & Migrasi).
 */
export const SCHEMA_MIGRATIONS: readonly SchemaMigration[] = [
  {
    version: 1,
    statements: `
      CREATE TABLE IF NOT EXISTS habits (
        id TEXT PRIMARY KEY NOT NULL,
        name TEXT NOT NULL,
        icon TEXT NOT NULL,
        color TEXT NOT NULL,
        description TEXT,
        start_date TEXT NOT NULL,
        reminder_time TEXT,
        created_at TEXT NOT NULL,
        archived_at TEXT
      );

      CREATE TABLE IF NOT EXISTS check_ins (
        id TEXT PRIMARY KEY NOT NULL,
        habit_id TEXT NOT NULL,
        date TEXT NOT NULL,
        UNIQUE(habit_id, date),
        FOREIGN KEY (habit_id) REFERENCES habits(id) ON DELETE CASCADE
      );

      CREATE TABLE IF NOT EXISTS pauses (
        id TEXT PRIMARY KEY NOT NULL,
        habit_id TEXT NOT NULL,
        type TEXT NOT NULL CHECK (type IN ('snooze', 'archive')),
        start_date TEXT NOT NULL,
        end_date TEXT,
        FOREIGN KEY (habit_id) REFERENCES habits(id) ON DELETE CASCADE
      );

      CREATE TABLE IF NOT EXISTS frequency_history (
        id TEXT PRIMARY KEY NOT NULL,
        habit_id TEXT NOT NULL,
        effective_from TEXT NOT NULL,
        frequency_type TEXT NOT NULL CHECK (frequency_type IN ('daily', 'specific_days', 'times_per_week')),
        days_of_week TEXT,
        times_per_week INTEGER,
        FOREIGN KEY (habit_id) REFERENCES habits(id) ON DELETE CASCADE
      );

      CREATE TABLE IF NOT EXISTS settings (
        key TEXT PRIMARY KEY NOT NULL,
        value TEXT NOT NULL
      );

      CREATE INDEX IF NOT EXISTS idx_check_ins_habit_date
        ON check_ins(habit_id, date);
      CREATE INDEX IF NOT EXISTS idx_pauses_habit_id
        ON pauses(habit_id);
      CREATE INDEX IF NOT EXISTS idx_frequency_history_habit_effective
        ON frequency_history(habit_id, effective_from);
    `,
  },
  {
    version: 2,
    statements: `
      CREATE TABLE IF NOT EXISTS badge_celebrations (
        habit_id TEXT NOT NULL,
        badge_key TEXT NOT NULL,
        celebrated_at TEXT NOT NULL,
        PRIMARY KEY (habit_id, badge_key),
        FOREIGN KEY (habit_id) REFERENCES habits(id) ON DELETE CASCADE
      );
    `,
  },
  {
    version: 3,
    statements: `
      ALTER TABLE habits ADD COLUMN check_mode TEXT NOT NULL DEFAULT 'add_one' CHECK (check_mode IN ('add_one', 'total'));
      ALTER TABLE habits ADD COLUMN reminder_enabled INTEGER NOT NULL DEFAULT 0;
      ALTER TABLE habits ADD COLUMN reminder_offset_min INTEGER NOT NULL DEFAULT 0;

      ALTER TABLE check_ins ADD COLUMN value REAL NOT NULL DEFAULT 1;

      CREATE TABLE IF NOT EXISTS habit_times (
        id TEXT PRIMARY KEY NOT NULL,
        habit_id TEXT NOT NULL,
        time TEXT NOT NULL,
        UNIQUE(habit_id, time),
        FOREIGN KEY (habit_id) REFERENCES habits(id) ON DELETE CASCADE
      );

      CREATE TABLE IF NOT EXISTS goal_history (
        id TEXT PRIMARY KEY NOT NULL,
        habit_id TEXT NOT NULL,
        effective_from TEXT NOT NULL,
        habit_type TEXT NOT NULL CHECK (habit_type IN ('yes_no', 'count')),
        target REAL NOT NULL,
        unit TEXT,
        UNIQUE(habit_id, effective_from),
        FOREIGN KEY (habit_id) REFERENCES habits(id) ON DELETE CASCADE
      );

      CREATE INDEX IF NOT EXISTS idx_habit_times_habit
        ON habit_times(habit_id);
      CREATE INDEX IF NOT EXISTS idx_goal_history_habit_effective
        ON goal_history(habit_id, effective_from);
    `,
    migrateData: async (db, makeId) => {
      const habits = await db.query(
        'SELECT id, start_date, reminder_time FROM habits',
      );
      const existingGoals = await db.query(
        'SELECT DISTINCT habit_id FROM goal_history',
      );
      const existingTimes = await db.query(
        'SELECT DISTINCT habit_id FROM habit_times',
      );

      const habitIdsWithGoal = new Set(
        existingGoals.map((row) => String(row.habit_id)),
      );
      const habitIdsWithTime = new Set(
        existingTimes.map((row) => String(row.habit_id)),
      );

      for (const row of habits) {
        const habitId = String(row.id);
        const startDate = String(row.start_date);
        const reminderTime =
          typeof row.reminder_time === 'string' ? row.reminder_time : null;

        const plan = buildDefaultV3PlanForHabit(
          {
            id: habitId,
            start_date: startDate,
            reminder_time: reminderTime,
          },
          {
            hasGoalHistory: habitIdsWithGoal.has(habitId),
            hasHabitTime: habitIdsWithTime.has(habitId),
            makeId,
          },
        );

        await db.run(
          `UPDATE habits
           SET check_mode = ?, reminder_enabled = ?, reminder_offset_min = ?
           WHERE id = ?`,
          [
            plan.habitFields.check_mode,
            plan.habitFields.reminder_enabled,
            plan.habitFields.reminder_offset_min,
            habitId,
          ],
        );

        if (plan.goalHistoryRow) {
          await db.run(
            `INSERT INTO goal_history (id, habit_id, effective_from, habit_type, target, unit)
             VALUES (?, ?, ?, ?, ?, ?)`,
            [
              plan.goalHistoryRow.id,
              plan.goalHistoryRow.habit_id,
              plan.goalHistoryRow.effective_from,
              plan.goalHistoryRow.habit_type,
              plan.goalHistoryRow.target,
              plan.goalHistoryRow.unit,
            ],
          );
          habitIdsWithGoal.add(habitId);
        }

        if (plan.habitTimeRow) {
          await db.run(
            `INSERT INTO habit_times (id, habit_id, time)
             VALUES (?, ?, ?)`,
            [
              plan.habitTimeRow.id,
              plan.habitTimeRow.habit_id,
              plan.habitTimeRow.time,
            ],
          );
          habitIdsWithTime.add(habitId);
        }
      }

      // Pastikan seluruh check-in lama bernilai 1 bila ada nilai null/0.
      await db.run(
        'UPDATE check_ins SET value = 1 WHERE value IS NULL OR value <= 0',
      );
    },
  },
];
