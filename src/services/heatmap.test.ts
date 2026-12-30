import { describe, expect, it } from 'vitest';
import { getWeekdayNumber } from '../utils/date';
import {
  buildHeatmapGrid,
  getCardHeatmapWindow,
  getDetailHeatmapWindow,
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

  it('caps detail heatmap at 12 months and pads new habits to fill width without future weeks', () => {
    // Habit lama (> 12 bulan) dipotong ke 12 bulan terakhir, berakhir di Minggu minggu berjalan
    const oldWin = getDetailHeatmapWindow('2024-01-15', '2026-12-29');
    expect(oldWin).toEqual(getRollingHeatmapRange('2026-12-29', 12));

    // Habit baru (minggu ini) ditambah minggu sebelumnya hingga 12 minggu, tanpa minggu depan
    const newWin = getDetailHeatmapWindow('2026-12-29', '2026-12-29');
    expect(newWin).toEqual({
      rangeStart: '2026-10-12',
      rangeEnd: '2027-01-03',
    });
    const grid = buildHeatmapGrid({
      ...newWin,
      habitStartDate: '2026-12-29',
      today: '2026-12-29',
      checkIns: ['2026-12-29'],
    });
    expect(grid.columns).toBe(12);
    expect(grid.cells.find((c) => c.date === '2026-12-28')?.state).toBe('pre-start');
    expect(grid.cells.find((c) => c.date === '2026-12-29')?.state).toBe('checked');
    expect(grid.cells.find((c) => c.date === '2026-12-30')?.state).toBe('future');
  });
});
