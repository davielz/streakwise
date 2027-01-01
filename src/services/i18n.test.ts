import { describe, expect, it } from 'vitest';
import {
  detectDeviceLang,
  parseLang,
  t,
} from '../i18n';
import { en } from '../i18n/en';
import { id } from '../i18n/id';
import {
  formatDateRange,
  formatDateWithoutYear,
  formatReadableLocalDate,
  formatTimeDisplay,
  getLast7Days,
  getShortDayLabel,
  getShortMonthLabel,
} from '../utils/date';
import {
  formatReminderOffsetLabel,
  formatUnitDisplay,
  getHabitColorLabel,
  getHabitIconCategoryLabel,
  getHabitIconLabel,
} from '../constants/habitOptions';
import {
  createEmptyHabitForm,
  formatFrequencySummary,
  resolveCustomUnitInput,
  validateHabitForm,
} from './habitForm';
import {
  formatNotificationBody,
} from './notifications';
import {
  validateBackupBytes,
} from './backup';
import {
  formatCheckModeLabel,
  formatGoalSummary,
  formatGoalValue,
  formatNumber,
  parseTotalSheetInput,
} from './goals';

describe('i18n dictionary and language detection', () => {
  it('parses valid language codes only', () => {
    expect(parseLang('id')).toBe('id');
    expect(parseLang('en')).toBe('en');
    expect(parseLang('fr')).toBeNull();
    expect(parseLang('')).toBeNull();
    expect(parseLang(null)).toBeNull();
    expect(parseLang(undefined)).toBeNull();
  });

  it('detects device language with id/in mapped to id and others to en', () => {
    expect(detectDeviceLang('id')).toBe('id');
    expect(detectDeviceLang('id-ID')).toBe('id');
    expect(detectDeviceLang('in')).toBe('id');
    expect(detectDeviceLang('in-ID')).toBe('id');
    expect(detectDeviceLang('en')).toBe('en');
    expect(detectDeviceLang('en-US')).toBe('en');
    expect(detectDeviceLang('ja-JP')).toBe('en');
    expect(detectDeviceLang('')).toBe('en');
    expect(detectDeviceLang(undefined)).toBe('en');
  });

  it('keeps matching top-level and nested keys between id and en', () => {
    const compareShape = (a: Record<string, unknown>, b: Record<string, unknown>) => {
      expect(Object.keys(b).sort()).toEqual(Object.keys(a).sort());
      for (const key of Object.keys(a)) {
        const av = a[key];
        const bv = b[key];
        expect(typeof bv).toBe(typeof av);
        if (av && typeof av === 'object' && !Array.isArray(av)) {
          compareShape(av as Record<string, unknown>, bv as Record<string, unknown>);
        }
      }
    };
    compareShape(id, en);
  });

  it('handles singular and plural forms properly in en and id', () => {
    expect(t('id').units.days(1)).toBe('1 hari');
    expect(t('id').units.days(5)).toBe('5 hari');
    expect(t('en').units.days(1)).toBe('1 day');
    expect(t('en').units.days(5)).toBe('5 days');

    expect(t('en').units.repetitions(1)).toBe('1 repetition');
    expect(t('en').units.repetitions(3)).toBe('3 repetitions');
    expect(t('en').units.habits(1)).toBe('1 habit');
    expect(t('en').units.habits(2)).toBe('2 habits');
    expect(t('en').units.minutes(1)).toBe('1 minute');
    expect(t('en').units.minutes(5)).toBe('5 minutes');

    expect(t('en').habit.timesPerWeek(1)).toBe('1 time a week');
    expect(t('en').habit.timesPerWeek(3)).toBe('3 times a week');
    expect(t('id').habit.timesPerWeek(3)).toBe('3 kali seminggu');

    expect(t('id').notifications.atTime('09.00')).toBe('Saatnya pukul 09.00');
    expect(t('en').notifications.atTime('09:00')).toBe("It's time: 09:00");
    expect(t('id').notifications.minutesBefore(5, '09.00')).toBe('5 menit lagi, pukul 09.00');
    expect(t('en').notifications.minutesBefore(5, '09:00')).toBe('In 5 minutes, at 09:00');
    expect(t('en').notifications.minutesBefore(1, '09:00')).toBe('In 1 minute, at 09:00');
  });
});

describe('localized formatting (PRD 4.7)', () => {
  it('formats numbers and goal values per language', () => {
    expect(formatNumber(5000)).toBe('5.000');
    expect(formatNumber(2.5)).toBe('2,5');
    expect(formatNumber(5000, 'id')).toBe('5.000');
    expect(formatNumber(2.5, 'id')).toBe('2,5');
    expect(formatNumber(5000, 'en')).toBe('5,000');
    expect(formatNumber(2.5, 'en')).toBe('2.5');

    expect(formatGoalValue(8, 'id')).toBe('8');
    expect(formatGoalValue(2.5, 'id')).toBe('2,5');
    expect(formatGoalValue(8, 'en')).toBe('8');
    expect(formatGoalValue(2.5, 'en')).toBe('2.5');
  });

  it('keeps decimal parsing identical across languages with localized errors', () => {
    expect(parseTotalSheetInput('2,5', 'en')).toEqual({ ok: true, value: 2.5 });
    expect(parseTotalSheetInput('2.5', 'en')).toEqual({ ok: true, value: 2.5 });
    expect(parseTotalSheetInput('2,5', 'id')).toEqual({ ok: true, value: 2.5 });
    expect(parseTotalSheetInput('2.5', 'id')).toEqual({ ok: true, value: 2.5 });

    const errId = parseTotalSheetInput('1000000', 'id');
    const errEn = parseTotalSheetInput('1000000', 'en');
    expect(errId).toEqual({ ok: false, error: 'Nilai maksimal 999.999.' });
    expect(errEn).toEqual({ ok: false, error: 'Maximum value is 999,999.' });
  });

  it('formats check mode and goal summary labels per language', () => {
    expect(formatCheckModeLabel('add_one')).toBe('Tambah 1');
    expect(formatCheckModeLabel('total', 'id')).toBe('Input total');
    expect(formatCheckModeLabel('add_one', 'en')).toBe('Add 1');
    expect(formatCheckModeLabel('total', 'en')).toBe('Enter total');

    expect(formatGoalSummary({ habitType: 'yes_no', target: 1, unit: null })).toBe('Ya/Tidak');
    expect(formatGoalSummary({ habitType: 'yes_no', target: 1, unit: null }, 'en')).toBe('Yes/No');
    expect(formatGoalSummary({ habitType: 'count', target: 2.5, unit: 'L' }, 'id')).toBe('2,5 L / hari');
    expect(formatGoalSummary({ habitType: 'count', target: 2.5, unit: 'L' }, 'en')).toBe('2.5 L / day');
  });

  it('formats weekdays, months, dates, ranges, and times per language', () => {
    // 2026-12-28 is Monday
    expect(getShortDayLabel('2026-12-28')).toBe('Sen');
    expect(getShortDayLabel('2026-12-28', 'en')).toBe('Mon');
    expect(getShortDayLabel('2027-01-03', 'id')).toBe('Min');
    expect(getShortDayLabel('2027-01-03', 'en')).toBe('Sun');

    expect(getShortMonthLabel(4, 'id')).toBe('Mei');
    expect(getShortMonthLabel(4, 'en')).toBe('May');
    expect(getShortMonthLabel(7, 'id')).toBe('Agu');
    expect(getShortMonthLabel(7, 'en')).toBe('Aug');
    expect(getShortMonthLabel(9, 'id')).toBe('Okt');
    expect(getShortMonthLabel(9, 'en')).toBe('Oct');
    expect(getShortMonthLabel(11, 'id')).toBe('Des');
    expect(getShortMonthLabel(11, 'en')).toBe('Dec');

    expect(formatReadableLocalDate('2026-12-28')).toBe('Senin, 28 Des 2026');
    expect(formatReadableLocalDate('2026-12-28', 'en')).toBe('Monday, Dec 28, 2026');

    expect(formatDateWithoutYear('2026-12-28', 'id')).toBe('Senin, 28 Des');
    expect(formatDateWithoutYear('2026-12-28', 'en')).toBe('Monday, Dec 28');

    expect(formatDateRange('2026-10-05', '2026-12-31', 'id')).toBe('5 Okt – 31 Des 2026');
    expect(formatDateRange('2026-10-05', '2026-12-31', 'en')).toBe('Oct 5 – Dec 31, 2026');
    expect(formatDateRange('2025-12-05', '2026-01-02', 'id')).toBe('5 Des 2025 – 2 Jan 2026');
    expect(formatDateRange('2025-12-05', '2026-01-02', 'en')).toBe('Dec 5, 2025 – Jan 2, 2026');

    expect(formatTimeDisplay('09:00')).toBe('09.00');
    expect(formatTimeDisplay('09:00', 'en')).toBe('09:00');
    expect(formatTimeDisplay('09.00', 'en')).toBe('09:00');

    const last7Id = getLast7Days('2026-12-28', 'id');
    const last7En = getLast7Days('2026-12-28', 'en');
    expect(last7Id[6].fullLabel).toBe('Hari ini, Senin, 28 Des 2026');
    expect(last7En[6].fullLabel).toBe('Today, Monday, Dec 28, 2026');
    expect(last7Id[6].dayShort).toBe('Sen');
    expect(last7En[6].dayShort).toBe('Mon');
  });

  it('localizes preset unit display, icon labels, colors, categories, reminder offsets, and form messages', () => {
    // Preset unit display (singular when target === 1 in EN)
    expect(formatUnitDisplay('kali', 1, 'id')).toBe('kali');
    expect(formatUnitDisplay('kali', 1, 'en')).toBe('time');
    expect(formatUnitDisplay('kali', 3, 'en')).toBe('times');
    expect(formatUnitDisplay('menit', 1, 'en')).toBe('minute');
    expect(formatUnitDisplay('menit', 15, 'en')).toBe('minutes');
    expect(formatUnitDisplay('jam', 1, 'en')).toBe('hour');
    expect(formatUnitDisplay('langkah', 5000, 'en')).toBe('steps');
    expect(formatUnitDisplay('meter', 100, 'en')).toBe('meters');
    expect(formatUnitDisplay('km', 5, 'en')).toBe('km');
    // Custom units stay unchanged
    expect(formatUnitDisplay('gelas', 8, 'en')).toBe('gelas');
    expect(formatUnitDisplay('halaman', 10, 'en')).toBe('halaman');

    // Icon aria-label in EN uses first English keyword capitalized
    expect(getHabitIconLabel('water', 'id')).toBe('Minum air');
    expect(getHabitIconLabel('water', 'en')).toBe('Water');
    expect(getHabitIconLabel('code', 'en')).toBe('Coding');

    // Categories, colors, reminder offsets
    expect(getHabitIconCategoryLabel('Kesehatan', 'en')).toBe('Health');
    expect(getHabitColorLabel('orange', 'en')).toBe('Orange');
    expect(formatReminderOffsetLabel(0, 'en')).toBe('On time');
    expect(formatReminderOffsetLabel(5, 'en')).toBe('5 minutes before');
    expect(formatReminderOffsetLabel(60, 'en')).toBe('1 hour before');

    // Frequency summary
    expect(
      formatFrequencySummary(
        { frequencyType: 'specific_days', daysOfWeek: [1, 3], timesPerWeek: 0 },
        'en',
      ),
    ).toBe('Mon, Wed');
    expect(
      formatFrequencySummary(
        { frequencyType: 'times_per_week', daysOfWeek: [], timesPerWeek: 1 },
        'en',
      ),
    ).toBe('1 time a week');

    // Form validation & custom unit error messages
    const emptyForm = createEmptyHabitForm('2026-12-28');
    expect(validateHabitForm(emptyForm, '2026-12-28', 'en').name).toBe(
      'Habit name is required.',
    );
    expect(resolveCustomUnitInput('   ', undefined, 'en')).toEqual({
      ok: false,
      error: 'Enter a unit name (1–12 characters).',
    });
  });

  it('localizes notification body and backup validation errors', () => {
    expect(formatNotificationBody('09:00', 0, 'id')).toBe('Saatnya pukul 09.00');
    expect(formatNotificationBody('09:00', 0, 'en')).toBe("It's time: 09:00");
    expect(formatNotificationBody('09:00', 5, 'id')).toBe('5 menit lagi, pukul 09.00');
    expect(formatNotificationBody('09:00', 5, 'en')).toBe('In 5 minutes, at 09:00');
    expect(formatNotificationBody('09:00', 60, 'id')).toBe('1 jam lagi, pukul 09.00');
    expect(formatNotificationBody('09:00', 60, 'en')).toBe('In 1 hour, at 09:00');

    const bad = new TextEncoder().encode('not a backup');
    expect(validateBackupBytes(bad, 'id')).toEqual({
      ok: false,
      error: 'File ini bukan cadangan Streakwise.',
    });
    expect(validateBackupBytes(bad, 'en')).toEqual({
      ok: false,
      error: 'This file is not a Streakwise backup.',
    });
  });
});
