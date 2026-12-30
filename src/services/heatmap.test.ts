import { describe, expect, it } from 'vitest';
import { getWeekdayNumber } from '../utils/date';
import {
  buildHeatmapGrid,
  getCardHeatmapWindow,
  getDetailHeatmapWindow,
  getHeatmapLevel,
  getHeatmapLevelFill,
  getRollingHeatmapRange,
} from './heatmap';

describe('heatmap (pure logic)', () => {
  it('computes 6-month rolling range starting Monday and ending Sunday of current week', () => {
    const win = getRollingHeatmapRange('2026-12-29', 6); // Selasa
    // 2026-06-29 sudah Senin; Minggu minggu berjalan 2027-01-03
    expect(win).toEqual({
      rangeStart: '2026-06-29',
      rangeEnd: '2027-01-03',
    });
    expect(getWeekdayNumber(win.rangeStart)).toBe(1);
    expect(getWeekdayNumber(win.rangeEnd)).toBe(7);

    const grid = buildHeatmapGrid({
      ...win,
      habitStartDate: '2026-10-01',
      today: '2026-12-29',
      checkIns: ['2026-12-29'],
    });
    expect(grid.columns).toBeGreaterThanOrEqual(26);
    expect(grid.columns).toBeLessThanOrEqual(28);
    expect(grid.cells).toHaveLength(grid.columns * 7);
    expect(grid.cells.find((c) => c.date === '2026-12-29')?.state).toBe('checked');
    expect(grid.cells.find((c) => c.date === '2027-01-03')?.state).toBe('future');
    expect(grid.cells.find((c) => c.date === '2026-09-30')?.state).toBe('pre-start');
  });

  it('computes 12-month rolling range across year boundary', () => {
    const win = getRollingHeatmapRange('2025-01-02', 12); // Kamis
    // 2024-01-02 = Selasa -> Senin 2024-01-01; Minggu 2025-01-05
    expect(win).toEqual({
      rangeStart: '2024-01-01',
      rangeEnd: '2025-01-05',
    });
    expect(getWeekdayNumber(win.rangeStart)).toBe(1);
    expect(getWeekdayNumber(win.rangeEnd)).toBe(7);

    const grid = buildHeatmapGrid({
      ...win,
      habitStartDate: '2024-01-01',
      today: '2025-01-02',
      checkIns: [],
    });
    expect(grid.columns).toBeGreaterThanOrEqual(52);
    expect(grid.columns).toBeLessThanOrEqual(54);
    expect(grid.cells).toHaveLength(grid.columns * 7);
  });

  it('handles leap year dates cleanly for 6 and 12 months', () => {
    const leap12 = getRollingHeatmapRange('2024-02-29', 12);
    // subMonths(2024-02-29, 12) = 2023-02-28 (Sel) -> Sen 2023-02-27; Min 2024-03-03
    expect(leap12).toEqual({
      rangeStart: '2023-02-27',
      rangeEnd: '2024-03-03',
    });
    expect(getWeekdayNumber(leap12.rangeStart)).toBe(1);
    expect(getWeekdayNumber(leap12.rangeEnd)).toBe(7);

    const leap6 = getRollingHeatmapRange('2024-08-31', 6);
    // subMonths(2024-08-31, 6) = 2024-02-29 (Kam) -> Sen 2024-02-26; Min 2024-09-01
    expect(leap6).toEqual({
      rangeStart: '2024-02-26',
      rangeEnd: '2024-09-01',
    });
    expect(getWeekdayNumber(leap6.rangeStart)).toBe(1);
    expect(getWeekdayNumber(leap6.rangeEnd)).toBe(7);
  });

  it('returns 6-month card window matching getRollingHeatmapRange', () => {
    expect(getCardHeatmapWindow('2026-12-28')).toEqual(
      getRollingHeatmapRange('2026-12-28', 6),
    );
  });

  it('always uses 6-month rolling range for detail heatmap without future weeks', () => {
    const expected = getRollingHeatmapRange('2026-12-29', 6);
    // Habit lama (> 6 bulan) dipotong ke 6 bulan terakhir
    expect(getDetailHeatmapWindow('2024-01-15', '2026-12-29')).toEqual(expected);

    // Habit baru (minggu ini) tetap 6 bulan penuh dengan hari sebelum mulai berstatus pre-start
    expect(getDetailHeatmapWindow('2026-12-29', '2026-12-29')).toEqual(expected);
    const grid = buildHeatmapGrid({
      ...expected,
      habitStartDate: '2026-12-29',
      today: '2026-12-29',
      checkIns: ['2026-12-29'],
    });
    expect(grid.columns).toBeGreaterThanOrEqual(26);
    expect(grid.columns).toBeLessThanOrEqual(28);
    expect(grid.cells.find((c) => c.date === '2026-12-28')?.state).toBe('pre-start');
    expect(grid.cells.find((c) => c.date === '2026-12-29')?.state).toBe('checked');
    expect(grid.cells.find((c) => c.date === '2026-12-29')?.level).toBe(4);
    expect(grid.cells.find((c) => c.date === '2026-12-30')?.state).toBe('future');
  });

  it('computes heatmap brightness levels 0-4 for target 1, 3, 8, and decimal targets (PRD 4.7)', () => {
    // Target 1: hanya level 0 dan 4
    expect(getHeatmapLevel(0, 1)).toBe(0);
    expect(getHeatmapLevel(1, 1)).toBe(4);
    expect(getHeatmapLevel(3, 1)).toBe(4);

    // Target 3: level 0, 1, 2, 4
    expect(getHeatmapLevel(0, 3)).toBe(0);
    expect(getHeatmapLevel(1, 3)).toBe(1);
    expect(getHeatmapLevel(2, 3)).toBe(2);
    expect(getHeatmapLevel(3, 3)).toBe(4);
    expect(getHeatmapLevel(4, 3)).toBe(4);

    // Target 8: semua level 0..4
    expect(getHeatmapLevel(0, 8)).toBe(0);
    expect(getHeatmapLevel(1, 8)).toBe(1);
    expect(getHeatmapLevel(2, 8)).toBe(1);
    expect(getHeatmapLevel(3, 8)).toBe(2);
    expect(getHeatmapLevel(5, 8)).toBe(2);
    expect(getHeatmapLevel(6, 8)).toBe(3);
    expect(getHeatmapLevel(7, 8)).toBe(3);
    expect(getHeatmapLevel(8, 8)).toBe(4);
    expect(getHeatmapLevel(12, 8)).toBe(4);

    // Target desimal 2.5
    expect(getHeatmapLevel(0, 2.5)).toBe(0);
    expect(getHeatmapLevel(0.5, 2.5)).toBe(1);
    expect(getHeatmapLevel(1.25, 2.5)).toBe(2);
    expect(getHeatmapLevel(2, 2.5)).toBe(3);
    expect(getHeatmapLevel(2.5, 2.5)).toBe(4);

    // Warna level
    expect(getHeatmapLevelFill(0, 'var(--sw-habit-blue)')).toBe('var(--sw-heatmap-empty)');
    expect(getHeatmapLevelFill(1, 'var(--sw-habit-blue)')).toContain('30%');
    expect(getHeatmapLevelFill(2, 'var(--sw-habit-blue)')).toContain('50%');
    expect(getHeatmapLevelFill(3, 'var(--sw-habit-blue)')).toContain('72%');
    expect(getHeatmapLevelFill(4, 'var(--sw-habit-blue)')).toBe('var(--sw-habit-blue)');
  });

  it('assigns levels per date using goal_history in buildHeatmapGrid', () => {
    const grid = buildHeatmapGrid({
      rangeStart: '2026-12-21',
      rangeEnd: '2026-12-27',
      habitStartDate: '2026-12-21',
      today: '2026-12-27',
      checkIns: [],
      checkInValues: {
        '2026-12-21': 1, // yes_no -> level 4
        '2026-12-22': 2, // target 8 -> level 1
        '2026-12-23': 4, // target 8 -> level 2
        '2026-12-24': 6, // target 8 -> level 3
        '2026-12-25': 8, // target 8 -> level 4
      },
      goalHistory: [
        { id: 'g1', habitId: 'h1', effectiveFrom: '2026-12-21', habitType: 'yes_no', target: 1, unit: null },
        { id: 'g2', habitId: 'h1', effectiveFrom: '2026-12-22', habitType: 'count', target: 8, unit: 'gelas' },
      ],
    });
    const byDate = new Map(grid.cells.map((c) => [c.date, c]));
    expect(byDate.get('2026-12-21')?.level).toBe(4);
    expect(byDate.get('2026-12-22')?.level).toBe(1);
    expect(byDate.get('2026-12-23')?.level).toBe(2);
    expect(byDate.get('2026-12-24')?.level).toBe(3);
    expect(byDate.get('2026-12-25')?.level).toBe(4);
    expect(byDate.get('2026-12-25')?.unit).toBe('gelas');
    expect(byDate.get('2026-12-26')?.level).toBe(0);
  });
});
