import { describe, expect, it } from 'vitest';
import type { Pause } from '../types/habit';
import {
  buildClosePausePlan,
  calculateSnoozeEndDate,
  getActiveSnooze,
} from './pauses';

describe('pauses (pure logic)', () => {
  it('calculates inclusive snooze end dates starting today', () => {
    expect(calculateSnoozeEndDate('2026-12-28', 1)).toBe('2026-12-28');
    expect(calculateSnoozeEndDate('2026-12-28', 3)).toBe('2026-12-30');
    expect(calculateSnoozeEndDate('2026-12-28', 7)).toBe('2027-01-03');
  });

  it('finds active snooze covering today', () => {
    const pauses: Pause[] = [
      {
        id: 'p1',
        habitId: 'h1',
        type: 'snooze',
        startDate: '2026-12-20',
        endDate: '2026-12-22',
      },
      {
        id: 'p2',
        habitId: 'h1',
        type: 'snooze',
        startDate: '2026-12-27',
        endDate: '2026-12-29',
      },
    ];
    expect(getActiveSnooze(pauses, '2026-12-28')?.id).toBe('p2');
    expect(getActiveSnooze(pauses, '2026-12-25')).toBeNull();
    expect(getActiveSnooze(pauses, '2026-12-30')).toBeNull();
  });

  it('plans deleting same-day pause and truncating multi-day pause on early end or restore', () => {
    expect(
      buildClosePausePlan({ id: 'p1', startDate: '2026-12-28' }, '2026-12-28'),
    ).toEqual({ action: 'delete', pauseId: 'p1' });

    expect(
      buildClosePausePlan({ id: 'p2', startDate: '2026-12-25' }, '2026-12-28'),
    ).toEqual({ action: 'truncate', pauseId: 'p2', endDate: '2026-12-27' });
  });
});
