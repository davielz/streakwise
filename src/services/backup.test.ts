import { describe, expect, it } from 'vitest';
import { strToU8, unzipSync, zipSync } from 'fflate';
import {
  BACKUP_ERROR_CORRUPTED,
  BACKUP_ERROR_NEWER_VERSION,
  BACKUP_ERROR_NOT_STREAKWISE,
  buildBackupArchive,
  buildBackupJson,
  getBackupFileName,
  isShareCanceledError,
  preserveLanguageSetting,
  validateBackupArchive,
  validateBackupBytes,
  validateBackupPayload,
  type BackupDatabaseTables,
} from './backup';
import { CURRENT_SCHEMA_VERSION } from '../db/schema';

const sampleTables: BackupDatabaseTables = {
  habits: [
    {
      id: 'h1',
      name: 'Minum air',
      icon: 'water',
      color: 'cyan',
      description: 'Pagi dan siang',
      start_date: '2026-12-20',
      reminder_time: null,
      check_mode: 'add_one',
      reminder_enabled: 1,
      reminder_offset_min: 15,
      created_at: '2026-12-20T08:00:00',
      archived_at: null,
    },
  ],
  habit_times: [
    { id: 't1', habit_id: 'h1', time: '09:00' },
    { id: 't2', habit_id: 'h1', time: '14:00' },
  ],
  goal_history: [
    {
      id: 'g1',
      habit_id: 'h1',
      effective_from: '2026-12-20',
      habit_type: 'count',
      target: 8,
      unit: 'gelas',
    },
  ],
  check_ins: [{ id: 'c1', habit_id: 'h1', date: '2026-12-21', value: 6.5 }],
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

describe('backup service (.streakwise ZIP & legacy JSON)', () => {
  it('round-trips .streakwise archive with manifest and modules', () => {
    const now = new Date(2027, 0, 2, 14, 5, 0);
    const archive = buildBackupArchive(sampleTables, '1.2.0', now);

    // Pastikan isi ZIP memiliki manifest.json + folder modul
    const entries = unzipSync(archive);
    expect(Object.keys(entries).sort()).toEqual([
      'habits/data.json',
      'manifest.json',
      'settings/data.json',
    ]);

    const result = validateBackupBytes(archive);
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.payload.source).toBe('archive');
      expect(result.payload.formatVersion).toBe(1);
      expect(result.payload.schemaVersion).toBe(CURRENT_SCHEMA_VERSION);
      expect(result.payload.modules).toEqual(['habits', 'settings']);
      expect(result.summary).toEqual({
        habitsCount: 1,
        checkInsCount: 1,
        pausesCount: 1,
        frequencyHistoryCount: 1,
        settingsCount: 1,
        badgeCelebrationsCount: 1,
        habitTimesCount: 2,
        goalHistoryCount: 1,
      });
      expect(result.payload.data.habits[0].color).toBe('cyan');
      expect(result.payload.data.check_ins[0].value).toBe(6.5);
      expect(result.payload.data.goal_history?.[0].unit).toBe('gelas');
      expect(result.payload.data.habit_times).toHaveLength(2);
    }
  });

  it('ignores unknown future modules (e.g., app_block) in archive', () => {
    const archive = zipSync({
      'manifest.json': strToU8(
        JSON.stringify({
          app: 'streakwise',
          formatVersion: 1,
          appVersion: '1.2.0',
          schemaVersion: CURRENT_SCHEMA_VERSION,
          createdAt: '2027-01-02T14:05:00+07:00',
          modules: ['habits', 'app_block'],
        }),
      ),
      'habits/data.json': strToU8(
        JSON.stringify({
          habits: sampleTables.habits,
          habit_times: sampleTables.habit_times,
          goal_history: sampleTables.goal_history,
          frequency_history: sampleTables.frequency_history,
          check_ins: sampleTables.check_ins,
          pauses: sampleTables.pauses,
          badge_celebrations: sampleTables.badge_celebrations,
        }),
      ),
      'app_block/data.json': strToU8(JSON.stringify({ rules: [] })),
    });

    const result = validateBackupArchive(archive);
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.payload.modules).toEqual(['habits']);
      expect(result.summary.habitsCount).toBe(1);
    }
  });

  it('imports legacy v1.0.0 / v1.1.0 JSON backups via content detection', () => {
    const legacy = {
      app: 'streakwise',
      schemaVersion: 1,
      appVersion: '1.0.0',
      exportedAt: '2026-12-28T12:00:00',
      data: {
        habits: [
          {
            id: 'h1',
            name: 'Baca',
            icon: 'book',
            color: 'orange',
            description: null,
            start_date: '2026-12-20',
            reminder_time: '21:00',
            created_at: '2026-12-20T08:00:00',
            archived_at: null,
          },
        ],
        check_ins: [{ id: 'c1', habit_id: 'h1', date: '2026-12-21' }],
        pauses: [],
        frequency_history: sampleTables.frequency_history,
        settings: sampleTables.settings,
      },
    };
    const bytes = strToU8(JSON.stringify(legacy));
    const result = validateBackupBytes(bytes);
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.payload.source).toBe('legacy_json');
      expect(result.payload.data.check_ins[0].value).toBe(1);
      expect(result.summary.badgeCelebrationsCount).toBe(0);
    }
  });

  it('rejects foreign files and non-Streakwise archives with exact PRD message', () => {
    expect(validateBackupBytes(strToU8('bukan cadangan'))).toEqual({
      ok: false,
      error: BACKUP_ERROR_NOT_STREAKWISE,
    });
    expect(validateBackupPayload(JSON.stringify({ app: 'other' }))).toEqual({
      ok: false,
      error: BACKUP_ERROR_NOT_STREAKWISE,
    });

    const zipWithoutManifest = zipSync({
      'hello.txt': strToU8('world'),
    });
    expect(validateBackupBytes(zipWithoutManifest)).toEqual({
      ok: false,
      error: BACKUP_ERROR_NOT_STREAKWISE,
    });

    const foreignManifest = zipSync({
      'manifest.json': strToU8(JSON.stringify({ app: 'other', formatVersion: 1 })),
    });
    expect(validateBackupBytes(foreignManifest)).toEqual({
      ok: false,
      error: BACKUP_ERROR_NOT_STREAKWISE,
    });
  });

  it('rejects corrupted archives and invalid table data', () => {
    // Magic bytes ZIP tetapi isi rusak
    const fakeZip = new Uint8Array([0x50, 0x4b, 0x03, 0x04, 0xff, 0xfe, 0x00]);
    expect(validateBackupBytes(fakeZip)).toEqual({
      ok: false,
      error: BACKUP_ERROR_CORRUPTED,
    });

    // Modul habits hilang padahal tercantum di manifest
    const missingModule = zipSync({
      'manifest.json': strToU8(
        JSON.stringify({
          app: 'streakwise',
          formatVersion: 1,
          appVersion: '1.2.0',
          schemaVersion: CURRENT_SCHEMA_VERSION,
          createdAt: '2027-01-02T14:05:00+07:00',
          modules: ['habits', 'settings'],
        }),
      ),
      'settings/data.json': strToU8(JSON.stringify({ settings: [] })),
    });
    expect(validateBackupBytes(missingModule)).toEqual({
      ok: false,
      error: BACKUP_ERROR_CORRUPTED,
    });

    // Foreign key yatim, tanggal invalid, warna invalid
    const badFk = {
      ...sampleTables,
      check_ins: [{ id: 'c2', habit_id: 'missing', date: '2026-12-21', value: 1 }],
    };
    expect(validateBackupPayload(buildBackupJson(badFk, '1.2.0'))).toEqual({
      ok: false,
      error: BACKUP_ERROR_CORRUPTED,
    });

    const badDate = {
      ...sampleTables,
      habits: [{ ...sampleTables.habits[0], start_date: '2026-13-40' }],
    };
    expect(validateBackupPayload(buildBackupJson(badDate, '1.2.0'))).toEqual({
      ok: false,
      error: BACKUP_ERROR_CORRUPTED,
    });

    const badColor = {
      ...sampleTables,
      habits: [{ ...sampleTables.habits[0], color: 'neon' as 'orange' }],
    };
    expect(validateBackupPayload(buildBackupJson(badColor, '1.2.0'))).toEqual({
      ok: false,
      error: BACKUP_ERROR_CORRUPTED,
    });
  });

  it('rejects newer formatVersion or schemaVersion with exact PRD message', () => {
    const newerFormat = zipSync({
      'manifest.json': strToU8(
        JSON.stringify({
          app: 'streakwise',
          formatVersion: 99,
          appVersion: '9.0.0',
          schemaVersion: CURRENT_SCHEMA_VERSION,
          createdAt: '2028-01-01T00:00:00+07:00',
          modules: ['habits'],
        }),
      ),
    });
    expect(validateBackupBytes(newerFormat)).toEqual({
      ok: false,
      error: BACKUP_ERROR_NEWER_VERSION,
    });

    const newerSchema = zipSync({
      'manifest.json': strToU8(
        JSON.stringify({
          app: 'streakwise',
          formatVersion: 1,
          appVersion: '2.0.0',
          schemaVersion: CURRENT_SCHEMA_VERSION + 1,
          createdAt: '2028-01-01T00:00:00+07:00',
          modules: ['habits'],
        }),
      ),
    });
    expect(validateBackupBytes(newerSchema)).toEqual({
      ok: false,
      error: BACKUP_ERROR_NEWER_VERSION,
    });

    const newerLegacy = JSON.stringify({
      app: 'streakwise',
      schemaVersion: CURRENT_SCHEMA_VERSION + 1,
      data: {},
    });
    expect(validateBackupBytes(strToU8(newerLegacy))).toEqual({
      ok: false,
      error: BACKUP_ERROR_NEWER_VERSION,
    });
  });

  it('formats .streakwise filename and detects canceled share errors', () => {
    expect(getBackupFileName(new Date(2027, 0, 2, 14, 5, 0))).toBe(
      'streakwise-20270102-1405.streakwise',
    );
    expect(isShareCanceledError(new Error('Share canceled'))).toBe(true);
    expect(isShareCanceledError(new Error('AbortError'))).toBe(true);
    expect(isShareCanceledError(new Error('Disk full'))).toBe(false);
  });

  it('preserves current language on import when backup omits or has invalid language', () => {
    const baseSettings = [{ key: 'show_card_heatmap', value: '1' }];

    // Tanpa 'language': bahasa saat ini dipertahankan dan ditambahkan
    const preserved = preserveLanguageSetting(baseSettings, 'en');
    expect(preserved).toEqual([
      { key: 'show_card_heatmap', value: '1' },
      { key: 'language', value: 'en' },
    ]);
    expect(baseSettings).toHaveLength(1);

    // Ada 'language' valid: mengikuti cadangan
    const fromBackup = preserveLanguageSetting(
      [...baseSettings, { key: 'language', value: 'id' }],
      'en',
    );
    expect(fromBackup).toEqual([
      { key: 'show_card_heatmap', value: '1' },
      { key: 'language', value: 'id' },
    ]);

    // Nilai 'language' tidak valid: fallback ke bahasa saat ini
    const invalidLang = preserveLanguageSetting(
      [...baseSettings, { key: 'language', value: 'xx' }],
      'en',
    );
    expect(invalidLang).toEqual([
      { key: 'show_card_heatmap', value: '1' },
      { key: 'language', value: 'en' },
    ]);
  });
});
