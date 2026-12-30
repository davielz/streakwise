import { describe, expect, it } from 'vitest';
import {
  buildBackupJson,
  getBackupFileName,
  validateBackupPayload,
  type BackupDatabaseTables,
} from './backup';

const sampleTables: BackupDatabaseTables = {
  habits: [
    {
      id: 'h1',
      name: 'Baca 10 halaman',
      icon: 'book',
      color: 'orange',
      description: 'Sebelum tidur',
      start_date: '2026-12-20',
      reminder_time: '21:00',
      created_at: '2026-12-20T08:00:00',
      archived_at: null,
    },
  ],
  check_ins: [{ id: 'c1', habit_id: 'h1', date: '2026-12-21' }],
  pauses: [
    {
      id: 'p1',
      habit_id: 'h1',
      type: 'snooze',
      start_date: '2026-12-25',
      end_date: '2026-12-26',
    },
  ],
  frequency_history: [
    {
      id: 'f1',
      habit_id: 'h1',
      effective_from: '2026-12-20',
      frequency_type: 'daily',
      days_of_week: null,
      times_per_week: null,
    },
  ],
  settings: [{ key: 'show_card_heatmap', value: '1' }],
  badge_celebrations: [
    { habit_id: 'h1', badge_key: 'rep_1', celebrated_at: '2026-12-21T08:00:00' },
  ],
};

describe('backup service (pure logic)', () => {
  it('builds valid JSON and validates round-trip payload', () => {
    const json = buildBackupJson(sampleTables, '1.1.0', new Date(2026, 11, 28, 12, 0, 0));
    const result = validateBackupPayload(json);
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.summary).toEqual({
        habitsCount: 1,
        checkInsCount: 1,
        pausesCount: 1,
        frequencyHistoryCount: 1,
        settingsCount: 1,
        badgeCelebrationsCount: 1,
      });
      expect(result.payload.data.habits[0].name).toBe('Baca 10 halaman');
      expect(result.payload.data.badge_celebrations).toEqual([
        { habit_id: 'h1', badge_key: 'rep_1', celebrated_at: '2026-12-21T08:00:00' },
      ]);
    }
  });

  it('imports v1.0.0 backups without badge_celebrations seamlessly', () => {
    const v1Payload = {
      app: 'streakwise',
      schemaVersion: 1,
      appVersion: '1.0.0',
      exportedAt: '2026-12-28T12:00:00',
      data: {
        habits: sampleTables.habits,
        check_ins: sampleTables.check_ins,
        pauses: sampleTables.pauses,
        frequency_history: sampleTables.frequency_history,
        settings: sampleTables.settings,
      },
    };
    const result = validateBackupPayload(JSON.stringify(v1Payload));
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.summary.badgeCelebrationsCount).toBe(0);
      expect(result.payload.data.badge_celebrations).toEqual([]);
    }
  });

  it('rejects malformed JSON and non-Streakwise files', () => {
    expect(validateBackupPayload('{invalid').ok).toBe(false);
    expect(validateBackupPayload('[]').ok).toBe(false);
    expect(
      validateBackupPayload(JSON.stringify({ app: 'other', schemaVersion: 1, data: {} })).ok,
    ).toBe(false);
  });

  it('rejects orphaned foreign keys and invalid dates or colors', () => {
    const badFk = {
      ...sampleTables,
      check_ins: [{ id: 'c2', habit_id: 'missing', date: '2026-12-21' }],
    };
    expect(validateBackupPayload(buildBackupJson(badFk, '1.0.0')).ok).toBe(false);

    const badDate = {
      ...sampleTables,
      habits: [{ ...sampleTables.habits[0], start_date: '2026-13-40' }],
    };
    expect(validateBackupPayload(buildBackupJson(badDate, '1.0.0')).ok).toBe(false);

    const badColor = {
      ...sampleTables,
      habits: [{ ...sampleTables.habits[0], color: 'neon' as 'orange' }],
    };
    expect(validateBackupPayload(buildBackupJson(badColor, '1.0.0')).ok).toBe(false);
  });

  it('generates dated backup filename', () => {
    expect(getBackupFileName('2026-12-28')).toBe('streakwise-backup-2026-12-28.json');
  });
});
