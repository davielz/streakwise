import { describe, expect, it } from 'vitest';
import {
  createEmptyHabitForm,
  formatFrequencySummary,
  getAvailableUnitOptions,
  habitToFormInput,
  isHabitFormDirty,
  isHabitFormValid,
  parseDaysOfWeek,
  parseTargetInput,
  resolveCustomUnitInput,
  resolveFrequencyUpdateAction,
  serializeDaysOfWeek,
  toGoalConfig,
  validateHabitForm,
} from './habitForm';
import { CUSTOM_UNIT_OPTION, PRESET_UNITS } from '../constants/habitOptions';
import { classifyGoalChange } from './goals';
import type { FrequencyHistoryEntry, HabitWithMeta } from '../types/habit';

describe('habitForm (pure logic)', () => {
  const today = '2026-12-28';

  it('validates required fields and date constraints', () => {
    const empty = createEmptyHabitForm(today);
    expect(isHabitFormValid(empty, today)).toBe(false);
    expect(validateHabitForm(empty, today).name).toBeTruthy();

    const valid = { ...empty, name: 'Baca buku' };
    expect(isHabitFormValid(valid, today)).toBe(true);

    const futureDate = { ...valid, startDate: '2026-12-29' };
    expect(isHabitFormValid(futureDate, today)).toBe(false);
    expect(validateHabitForm(futureDate, today).startDate).toBeTruthy();

    const noDays = {
      ...valid,
      frequencyType: 'specific_days' as const,
      daysOfWeek: [],
    };
    expect(isHabitFormValid(noDays, today)).toBe(false);
    expect(validateHabitForm(noDays, today).frequency).toBeTruthy();

    const badTimes = {
      ...valid,
      frequencyType: 'times_per_week' as const,
      timesPerWeek: 7,
    };
    expect(isHabitFormValid(badTimes, today)).toBe(false);
    expect(validateHabitForm(badTimes, today).frequency).toBeTruthy();
  });

  it('detects dirty form state accurately', () => {
    const initial = createEmptyHabitForm(today);
    expect(isHabitFormDirty(initial, { ...initial })).toBe(false);
    expect(isHabitFormDirty(initial, { ...initial, name: 'Olahraga' })).toBe(true);
    expect(
      isHabitFormDirty(
        { ...initial, frequencyType: 'specific_days', daysOfWeek: [1, 3, 5] },
        { ...initial, frequencyType: 'specific_days', daysOfWeek: [5, 1, 3] },
      ),
    ).toBe(false);
    expect(
      isHabitFormDirty(
        { ...initial, frequencyType: 'specific_days', daysOfWeek: [1, 3, 5] },
        { ...initial, frequencyType: 'specific_days', daysOfWeek: [1, 3] },
      ),
    ).toBe(true);
  });

  it('serializes and parses days of week sorted and unique', () => {
    const serialized = serializeDaysOfWeek([5, 1, 3, 1]);
    expect(serialized).toBe('[1,3,5]');
    expect(parseDaysOfWeek(serialized)).toEqual([1, 3, 5]);
    expect(parseDaysOfWeek('2,4,6')).toEqual([2, 4, 6]);
    expect(parseDaysOfWeek(null)).toEqual([]);
  });

  it('formats frequency summaries in Indonesian', () => {
    expect(
      formatFrequencySummary({
        frequencyType: 'daily',
        daysOfWeek: [],
        timesPerWeek: 0,
      }),
    ).toBe('Setiap hari');
    expect(
      formatFrequencySummary({
        frequencyType: 'specific_days',
        daysOfWeek: [1, 3, 5],
        timesPerWeek: 0,
      }),
    ).toBe('Sen, Rab, Jum');
    expect(
      formatFrequencySummary({
        frequencyType: 'times_per_week',
        daysOfWeek: [],
        timesPerWeek: 4,
      }),
    ).toBe('4 kali seminggu');
  });

  it('resolves frequency history update action without rewriting past history', () => {
    const history: FrequencyHistoryEntry[] = [
      {
        id: 'f1',
        habitId: 'h1',
        effectiveFrom: '2026-12-01',
        frequencyType: 'daily',
        daysOfWeek: [],
        timesPerWeek: 0,
      },
    ];

    expect(
      resolveFrequencyUpdateAction(
        history,
        { frequencyType: 'daily', daysOfWeek: [], timesPerWeek: 0 },
        today,
      ),
    ).toEqual({ type: 'none' });

    expect(
      resolveFrequencyUpdateAction(
        history,
        { frequencyType: 'times_per_week', daysOfWeek: [], timesPerWeek: 3 },
        today,
      ),
    ).toEqual({ type: 'insert', effectiveFrom: today });

    const historyToday: FrequencyHistoryEntry[] = [
      ...history,
      {
        id: 'f2',
        habitId: 'h1',
        effectiveFrom: today,
        frequencyType: 'times_per_week',
        daysOfWeek: [],
        timesPerWeek: 3,
      },
    ];

    expect(
      resolveFrequencyUpdateAction(
        historyToday,
        { frequencyType: 'times_per_week', daysOfWeek: [], timesPerWeek: 5 },
        today,
      ),
    ).toEqual({ type: 'update', entryId: 'f2', effectiveFrom: today });
  });

  it('validates count habit target and custom unit rules (PRD 6.2)', () => {
    expect(parseTargetInput('8')).toBe(8);
    expect(parseTargetInput('2,5')).toBe(2.5);
    expect(parseTargetInput('1.25')).toBe(1.25);
    expect(parseTargetInput('0')).toBeNull();
    expect(parseTargetInput('-3')).toBeNull();
    expect(parseTargetInput('1.234')).toBeNull();
    expect(parseTargetInput('abc')).toBeNull();

    const base = {
      ...createEmptyHabitForm(today),
      name: 'Minum air',
      habitType: 'count' as const,
      targetInput: '8',
      unitOption: 'gelas',
    };
    expect(isHabitFormValid(base, today)).toBe(true);
    expect(toGoalConfig(base)).toEqual({
      habitType: 'count',
      target: 8,
      unit: 'gelas',
    });

    const badTarget = { ...base, targetInput: '0' };
    expect(validateHabitForm(badTarget, today).target).toBeTruthy();

    const emptyCustom = {
      ...base,
      unitOption: CUSTOM_UNIT_OPTION,
      customUnit: '   ',
    };
    expect(validateHabitForm(emptyCustom, today).unit).toBeTruthy();

    const tooLongCustom = {
      ...base,
      unitOption: CUSTOM_UNIT_OPTION,
      customUnit: '1234567890123',
    };
    expect(validateHabitForm(tooLongCustom, today).unit).toBeTruthy();

    const validCustom = {
      ...base,
      unitOption: CUSTOM_UNIT_OPTION,
      customUnit: 'push-up',
      targetInput: '2,5',
    };
    expect(isHabitFormValid(validCustom, today)).toBe(true);
    expect(toGoalConfig(validCustom)).toEqual({
      habitType: 'count',
      target: 2.5,
      unit: 'push-up',
    });
  });

  it('detects dirty count fields and merges previously used custom units', () => {
    const initial = createEmptyHabitForm(today);
    expect(isHabitFormDirty(initial, { ...initial, habitType: 'count' })).toBe(true);
    expect(isHabitFormDirty(initial, { ...initial, checkMode: 'total' })).toBe(true);

    const units = getAvailableUnitOptions([
      {
        currentGoal: { habitType: 'count', target: 10, unit: 'push-up' },
        goalHistory: [
          {
            id: 'g1',
            habitId: 'h1',
            effectiveFrom: today,
            habitType: 'count',
            target: 5,
            unit: 'set',
          },
        ],
      },
    ]);
    expect(units).toContain('push-up');
    expect(units).toContain('set');
    expect(units).not.toContain('gelas');
    expect(units).not.toContain('halaman');
  });

  it('treats legacy units gelas and halaman as custom without triggering unit change (PRD v1.3.0 3.6)', () => {
    expect(PRESET_UNITS).toEqual(['kali', 'menit', 'jam', 'langkah', 'meter', 'km']);
    expect(PRESET_UNITS).not.toContain('gelas');
    expect(PRESET_UNITS).not.toContain('halaman');

    for (const legacyUnit of ['gelas', 'halaman'] as const) {
      const legacyHabit: HabitWithMeta = {
        id: `h-${legacyUnit}`,
        name: `Habit ${legacyUnit}`,
        icon: 'water',
        color: 'blue',
        startDate: today,
        checkMode: 'add_one',
        reminderEnabled: false,
        reminderTime: null,
        reminderOffsetMin: 0,
        habitTimes: [{ id: 't1', habitId: `h-${legacyUnit}`, time: '09:00' }],
        description: null,
        archivedAt: null,
        createdAt: today,
        currentGoal: { habitType: 'count', target: 8, unit: legacyUnit },
        goalHistory: [],
        currentFrequency: {
          frequencyType: 'daily',
          daysOfWeek: [],
          timesPerWeek: 0,
        },
        frequencyHistory: [],
        checkIns: [],
        checkInValues: {},
        pauses: [],
        totalRepetitions: 0,
      };

      const formDefault = habitToFormInput(legacyHabit);
      expect(formDefault.unitOption).toBe(CUSTOM_UNIT_OPTION);
      expect(formDefault.customUnit).toBe(legacyUnit);
      expect(toGoalConfig(formDefault).unit).toBe(legacyUnit);
      expect(classifyGoalChange(legacyHabit.currentGoal, toGoalConfig(formDefault))).toBe('none');

      const mergedUnits = getAvailableUnitOptions([legacyHabit]);
      expect(mergedUnits.slice(0, PRESET_UNITS.length)).toEqual([...PRESET_UNITS]);
      expect(mergedUnits).toContain(legacyUnit);

      const formWithMerged = habitToFormInput(legacyHabit, mergedUnits);
      expect(formWithMerged.unitOption).toBe(legacyUnit);
      expect(formWithMerged.customUnit).toBe('');
      expect(toGoalConfig(formWithMerged).unit).toBe(legacyUnit);
      expect(classifyGoalChange(legacyHabit.currentGoal, toGoalConfig(formWithMerged))).toBe('none');
    }
  });

  it('validates custom unit input and maps case-insensitive preset names (PRD v1.3.0 3.6)', () => {
    expect(resolveCustomUnitInput('')).toEqual({
      ok: false,
      error: 'Isi nama satuan (1–12 karakter).',
    });
    expect(resolveCustomUnitInput('   ')).toEqual({
      ok: false,
      error: 'Isi nama satuan (1–12 karakter).',
    });
    expect(resolveCustomUnitInput('1234567890123')).toEqual({
      ok: false,
      error: 'Nama satuan maksimal 12 karakter.',
    });
    expect(resolveCustomUnitInput('  KM  ')).toEqual({
      ok: true,
      unitOption: 'km',
      customUnit: '',
      resolvedUnit: 'km',
      isPreset: true,
    });
    expect(resolveCustomUnitInput('Menit')).toEqual({
      ok: true,
      unitOption: 'menit',
      customUnit: '',
      resolvedUnit: 'menit',
      isPreset: true,
    });
    expect(resolveCustomUnitInput('  botol  ')).toEqual({
      ok: true,
      unitOption: CUSTOM_UNIT_OPTION,
      customUnit: 'botol',
      resolvedUnit: 'botol',
      isPreset: false,
    });
    expect(resolveCustomUnitInput('gelas', [...PRESET_UNITS, 'gelas'])).toEqual({
      ok: true,
      unitOption: 'gelas',
      customUnit: '',
      resolvedUnit: 'gelas',
      isPreset: false,
    });
  });

  it('validates habit times (min 1, max 10, unique, HH:mm) and dirty reminder state', () => {
    const base = { ...createEmptyHabitForm(today), name: 'Minum air' };
    expect(base.habitTimes).toEqual(['09:00']);
    expect(base.reminderEnabled).toBe(false);
    expect(isHabitFormValid(base, today)).toBe(true);

    expect(validateHabitForm({ ...base, habitTimes: [] }, today).habitTimes).toBeTruthy();
    expect(
      validateHabitForm({ ...base, habitTimes: ['09:00', '09:00'] }, today).habitTimes,
    ).toBeTruthy();
    expect(
      validateHabitForm({ ...base, habitTimes: ['25:00'] }, today).habitTimes,
    ).toBeTruthy();
    expect(
      validateHabitForm(
        {
          ...base,
          habitTimes: Array.from({ length: 11 }, (_, i) => `${String(i).padStart(2, '0')}:00`),
        },
        today,
      ).habitTimes,
    ).toBeTruthy();

    expect(isHabitFormDirty(base, { ...base, habitTimes: ['07:00', '09:00'] })).toBe(true);
    expect(isHabitFormDirty(base, { ...base, reminderEnabled: true })).toBe(true);
  });
});
