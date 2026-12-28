import { describe, expect, it } from 'vitest';
import {
  createEmptyHabitForm,
  formatFrequencySummary,
  isHabitFormDirty,
  isHabitFormValid,
  parseDaysOfWeek,
  resolveFrequencyUpdateAction,
  serializeDaysOfWeek,
  validateHabitForm,
} from './habitForm';
import type { FrequencyHistoryEntry } from '../types/habit';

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
});
