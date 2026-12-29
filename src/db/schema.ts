export const DATABASE_NAME = 'streakwise';
export const CURRENT_SCHEMA_VERSION = 2;

export interface SchemaMigration {
  version: number;
  statements: string;
}

/**
 * Daftar migrasi skema berurutan berdasarkan nomor versi.
 * Acuan: PRD bagian 13 & 13.1 (Model Data & Migrasi).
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
];
