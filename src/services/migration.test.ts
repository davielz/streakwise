import { describe, expect, it } from 'vitest';
import initSqlJs from 'sql.js';
import { SCHEMA_MIGRATIONS, type MigrationDbAdapter } from '../db/schema';
import type { HabitWithMeta } from '../types/habit';
import { getAchievedBadgesForHabit } from './celebrations';
import { getCompletedDates } from './goals';
import { fillV3DefaultsForTables } from './migrationDefaults';
import { calculateHabitStats } from './stats';

async function createSqlJsAdapter(db: initSqlJs.Database): Promise<MigrationDbAdapter> {
  return {
    query: async (sql, values) => {
      const stmt = db.prepare(sql);
      try {
        if (values && values.length > 0) {
          stmt.bind(values as initSqlJs.BindParams);
        }
        const rows: Record<string, unknown>[] = [];
        while (stmt.step()) {
          rows.push(stmt.getAsObject() as Record<string, unknown>);
        }
        return rows;
      } finally {
        stmt.free();
      }
    },
    run: async (sql, values) => {
      if (values && values.length > 0) {
        db.run(sql, values as initSqlJs.BindParams);
      } else {
        db.run(sql);
      }
    },
  };
}

describe('schema v3 migration & default filler (PRD 14)', () => {
  it('migrates v2 database to v3 without losing data or changing stats/badges', async () => {
    const SQL = await initSqlJs();
    const db = new SQL.Database();
    const adapter = await createSqlJsAdapter(db);

    // Jalankan skema v1 dan v2
    const m1 = SCHEMA_MIGRATIONS.find((m) => m.version === 1)!;
    const m2 = SCHEMA_MIGRATIONS.find((m) => m.version === 2)!;
    const m3 = SCHEMA_MIGRATIONS.find((m) => m.version === 3)!;
    db.exec(m1.statements);
    db.exec(m2.statements);
    db.exec('PRAGMA user_version = 2;');

    // Seed data v1.1.0: 1 habit dengan pengingat, 1 tanpa pengingat
    db.run(
      `INSERT INTO habits (id, name, icon, color, description, start_date, reminder_time, created_at, archived_at)
       VALUES
         ('h1', 'Baca buku', 'book', 'orange', 'Malam', '2026-12-20', '21:15', '2026-12-20T08:00:00', NULL),
         ('h2', 'Jalan pagi', 'walk', 'green', NULL, '2026-12-20', NULL, '2026-12-20T08:00:00', NULL)`,
    );
    db.run(
      `INSERT INTO frequency_history (id, habit_id, effective_from, frequency_type, days_of_week, times_per_week)
       VALUES
         ('f1', 'h1', '2026-12-20', 'daily', NULL, NULL),
         ('f2', 'h2', '2026-12-20', 'daily', NULL, NULL)`,
    );
    db.run(
      `INSERT INTO check_ins (id, habit_id, date)
       VALUES
         ('c1', 'h1', '2026-12-20'),
         ('c2', 'h1', '2026-12-21'),
         ('c3', 'h1', '2026-12-22'),
         ('c4', 'h2', '2026-12-21')`,
    );

    const today = '2026-12-22';
    const beforeStats = calculateHabitStats({
      startDate: '2026-12-20',
      checkIns: ['2026-12-20', '2026-12-21', '2026-12-22'],
      frequencyHistory: [
        {
          id: 'f1',
          habitId: 'h1',
          effectiveFrom: '2026-12-20',
          frequencyType: 'daily',
          daysOfWeek: [],
          timesPerWeek: 0,
        },
      ],
      pauses: [],
      today,
    });
    const beforeHabitMock: HabitWithMeta = {
      id: 'h1',
      name: 'Baca buku',
      icon: 'book',
      color: 'orange',
      description: 'Malam',
      startDate: '2026-12-20',
      reminderTime: '21:15',
      checkMode: 'add_one',
      reminderEnabled: true,
      reminderOffsetMin: 0,
      createdAt: '2026-12-20T08:00:00',
      archivedAt: null,
      currentGoal: { habitType: 'yes_no', target: 1, unit: null },
      goalHistory: [],
      habitTimes: [],
      currentFrequency: { frequencyType: 'daily', daysOfWeek: [], timesPerWeek: 0 },
      frequencyHistory: [
        {
          id: 'f1',
          habitId: 'h1',
          effectiveFrom: '2026-12-20',
          frequencyType: 'daily',
          daysOfWeek: [],
          timesPerWeek: 0,
        },
      ],
      checkIns: ['2026-12-20', '2026-12-21', '2026-12-22'],
      checkInValues: { '2026-12-20': 1, '2026-12-21': 1, '2026-12-22': 1 },
      pauses: [],
      totalRepetitions: 3,
    };
    const beforeBadges = getAchievedBadgesForHabit(beforeHabitMock, today).map(
      (b) => b.id,
    );

    // Jalankan migrasi v3 dalam transaksi
    let seq = 0;
    const makeId = (prefix: string) => `${prefix}_${++seq}`;
    db.exec('BEGIN TRANSACTION;');
    db.exec(m3.statements);
    await m3.migrateData!(adapter, makeId);
    db.exec('PRAGMA user_version = 3;');
    db.exec('COMMIT;');

    // Idempotensi migrateData bila dipanggil ulang
    await m3.migrateData!(adapter, makeId);

    const habitsAfter = await adapter.query(
      'SELECT id, check_mode, reminder_enabled, reminder_offset_min FROM habits ORDER BY id',
    );
    expect(habitsAfter).toEqual([
      {
        id: 'h1',
        check_mode: 'add_one',
        reminder_enabled: 1,
        reminder_offset_min: 0,
      },
      {
        id: 'h2',
        check_mode: 'add_one',
        reminder_enabled: 0,
        reminder_offset_min: 0,
      },
    ]);

    const timesAfter = await adapter.query(
      'SELECT habit_id, time FROM habit_times ORDER BY habit_id',
    );
    expect(timesAfter).toEqual([
      { habit_id: 'h1', time: '21:15' },
      { habit_id: 'h2', time: '09:00' },
    ]);

    const goalsAfter = await adapter.query(
      'SELECT habit_id, effective_from, habit_type, target, unit FROM goal_history ORDER BY habit_id',
    );
    expect(goalsAfter).toEqual([
      {
        habit_id: 'h1',
        effective_from: '2026-12-20',
        habit_type: 'yes_no',
        target: 1,
        unit: null,
      },
      {
        habit_id: 'h2',
        effective_from: '2026-12-20',
        habit_type: 'yes_no',
        target: 1,
        unit: null,
      },
    ]);

    const checkInsAfter = await adapter.query(
      'SELECT date, value FROM check_ins WHERE habit_id = ? ORDER BY date',
      ['h1'],
    );
    expect(checkInsAfter).toEqual([
      { date: '2026-12-20', value: 1 },
      { date: '2026-12-21', value: 1 },
      { date: '2026-12-22', value: 1 },
    ]);

    // Verifikasi statistik dan badge sama persis sebelum & sesudah migrasi
    const valuesMap: Record<string, number> = {};
    for (const row of checkInsAfter) {
      valuesMap[String(row.date)] = Number(row.value);
    }
    const goalHistoryH1 = [
      {
        id: 'g1',
        habitId: 'h1',
        effectiveFrom: '2026-12-20',
        habitType: 'yes_no' as const,
        target: 1,
        unit: null,
      },
    ];
    const completed = getCompletedDates(goalHistoryH1, valuesMap);
    const afterStats = calculateHabitStats({
      startDate: '2026-12-20',
      checkIns: completed,
      checkInValues: valuesMap,
      goalHistory: goalHistoryH1,
      frequencyHistory: beforeHabitMock.frequencyHistory,
      pauses: [],
      today,
    });
    expect(afterStats).toEqual(beforeStats);

    const afterBadges = getAchievedBadgesForHabit(
      {
        ...beforeHabitMock,
        goalHistory: goalHistoryH1,
        checkIns: completed,
        checkInValues: valuesMap,
      },
      today,
    ).map((b) => b.id);
    expect(afterBadges).toEqual(beforeBadges);

    db.close();
  });

  it('fills v3 defaults cleanly for legacy JSON backup tables', () => {
    let seq = 0;
    const result = fillV3DefaultsForTables(
      {
        habits: [
          {
            id: 'h1',
            start_date: '2026-12-01',
            reminder_time: '07:30',
          },
          {
            id: 'h2',
            start_date: '2026-12-02',
            reminder_time: null,
          },
        ],
        check_ins: [{ id: 'c1', habit_id: 'h1', date: '2026-12-01' }],
      },
      (p) => `${p}_${++seq}`,
    );

    expect(result.habits[0].check_mode).toBe('add_one');
    expect(result.habits[0].reminder_enabled).toBe(1);
    expect(result.habits[0].reminder_offset_min).toBe(0);
    expect(result.habits[1].reminder_enabled).toBe(0);
    expect(result.check_ins[0].value).toBe(1);
    expect(result.goal_history).toHaveLength(2);
    expect(result.habit_times).toEqual([
      { id: expect.any(String), habit_id: 'h1', time: '07:30' },
      { id: expect.any(String), habit_id: 'h2', time: '09:00' },
    ]);
  });
});
